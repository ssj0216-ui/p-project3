const KitchenJournal = (() => {
  const residents = [
    ['계곡 길잡이 카이','길 잃은 멸치 떼를 만났어. 냄비 쪽은 모른 척했지.','수통에 국물을 담았더니 돌아오는 길이 짧게 느껴졌어.','물길 열두 개를 외웠지만 이 육수는 한 숟갈이면 기억나.'],
    ['숲 약초사 실바','오늘은 바질을 조금만 땄어요. 나비들도 아침을 먹어야죠.','새싹이 접시 위에서도 봄 냄새를 내네요.','숲의 정령들이 드레싱 비법을 캐 오라네요. 전 한 접시 더 먹을래요.'],
    ['항구 경매사 로웬','한 입에 세 닢! 잠깐, 제 접시는 경매에 안 부쳤습니다.','이 탄력 보십시오! 닻줄 장인도 한 수 배우러 오겠습니다.','마지막 한 포크, 최고가에 낙찰! 낙찰자는… 접니다!'],
    ['레시피 사서 루네','소스 자국이 책갈피처럼 남았네요. 다음 장도 주세요.','바삭, 한입 베어 무니 열람실 모두가 고개를 들었답니다.','이 레시피는 희귀본 서가에 두겠어요. 제 접시는 대출 불가예요.'],
    ['용인 대장장이 이그란','내 입김으로 데워 달랬다가 옆자리 빵까지 구웠지.','칼날은 내가 세웠는데 고기가 먼저 양보하더군.','이 단면을 봐라. 백 년 묵은 내 화덕도 한 수 접겠어.'],
    ['왕실 파티시에 로제','크림 묻은 장갑은 궁정 예법서 몇 쪽에 나올까요?','결을 세다가 한입 먹었더니 처음부터 다시 세야겠어요.','폐하 몫은 챙겼어요. 접시 위 마지막 부스러기는 제 몫이에요.']
  ];
  const $ = id => document.getElementById(id);
  const art = key => 'assets/img/world-kitchen/' + key + '.webp';
  const portrait = i => '<img class="resident-face" src="'+art('resident-'+i)+'" alt="">';
  const residentImages = new Map();
  function preloadResident(region) {
    if (!residentImages.has(region)) {
      const image = new Image(42, 42);
      image.className = 'resident-face';
      image.alt = '';
      image.src = art('resident-' + region);
      residentImages.set(region, image);
    }
    return residentImages.get(region);
  }
  function residentPortrait(region) {
    const frame = document.createElement('span');
    frame.className = 'resident-portrait';
    frame.setAttribute('aria-hidden', 'true');
    frame.textContent = residents[region][0].split(' ').pop().slice(0, 1);
    const image = preloadResident(region);
    const show = () => { if (image.naturalWidth) frame.replaceChildren(image.cloneNode()); };
    if (image.complete) show();
    else image.addEventListener('load', show, { once: true });
    return frame;
  }
  function day(date = new Date()) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  function studyDay() {
    const key = day();
    const days = state.studyDays ||= {};
    days[key] = (days[key] || 0) + 1;
    Object.keys(days).sort().slice(0,-90).forEach(old => delete days[old]);
  }
  function learning() {
    const week = Array.from({length:7}, (_, i) => {
      const date = new Date(); date.setDate(date.getDate()-6+i);
      const count = state.studyDays?.[day(date)] || 0;
      return '<span data-count="'+Math.min(count,3)+'" title="'+day(date)+' · '+count+'문항">'+['일','월','화','수','목','금','토'][date.getDay()]+'<b>'+count+'</b></span>';
    });
    const weak = KANJI_DATA.filter(k => state.learning[k.id]?.wrong > 0).sort((a,b)=>state.learning[b.id].wrong-state.learning[a.id].wrong).slice(0,5);
    $('study-record').innerHTML = '<div class="study-week">'+week.join('')+'</div><div class="study-weak">'+(weak.length ? weak.map(k=>'<button type="button" class="btn-ghost" data-weak="'+k.id+'">'+k.k+' · '+state.learning[k.id].wrong+'회</button>').join('') : '아직 틀린 한자가 없어요.')+'</div>';
    $('study-record').querySelectorAll('[data-weak]').forEach(b=>b.onclick=()=>openQuickReview([Number(b.dataset.weak)]));
  }
  function claimButton() {
    const count = getUnclaimedAchCount();
    return '<button type="button" class="btn-gold claim-all" data-claim-all '+(count?'':'disabled')+'>보상 모두 받기 · '+count+'개</button>';
  }
  function claimAll() {
    const awards=ACHIEVEMENTS.filter(a=>state.achievements.includes(a.id)&&!state.claimedAch.includes(a.id));
    if (!awards.length) return;
    const gold=awards.reduce((sum,a)=>sum+a.reward,0);
    state.claimedAch.push(...awards.map(a=>a.id));state.gold+=gold;
    saveState();updateHUD();renderSpiritsAndShop();AudioSFX.win();showToast('업적 '+awards.length+'개 · +'+gold+' G');
  }
  function daily() {
    const today=day();
    if (state.dailyOrder?.day === today) return state.dailyOrder;
    const unlocked=REGIONS.filter(r=>!r.id || state.clearedStages.includes((r.id-1)+'-3'));
    const hash=[...today].reduce((value,c)=>Math.imul(value,31)+c.charCodeAt(0)>>>0,7);
    state.dailyOrder={day:today,region:unlocked[hash%unlocked.length].id, resident:hash%6,done:false};
    saveState();return state.dailyOrder;
  }
  function dailyReward(region, combo, gold) {
    const order=daily();
    if (order.done || order.region!==region || !(combo>=5)) return 0;
    order.done=true;return gold;
  }
  function light() {
    const hour=new Date().getHours();
    $('map-art').dataset.daylight=hour<6||hour>=20?'night':hour<10?'morning':hour>=16?'sunset':'day';
  }
  function map() {
    light();
    const order = daily();
    const region = REGIONS[order.region];
    const pin = $('daily-pin');
    pin.style.left = `calc(${region.pinX}% + 30px)`;
    pin.style.top = `calc(${region.pinY}% - 30px)`;
    pin.setAttribute('aria-label', region.name + ' 일일 특별 의뢰' + (order.done ? ' 완료' : ''));
    pin.dataset.done = String(order.done);
    pin.onclick = event => {
      event.stopPropagation();
      if (!$('map-stage-panel').hidden) closeMapRegion();
      openDaily();
    };
  }

  function openDaily() {
    const order = daily();
    const region = REGIONS[order.region];
    const request = [
      '물길은 내가 봐 줄게. 넌 앞장서서 길을 좀 터 줘.',
      '어린 싹들이 다치기 전에 길가의 몬스터를 쫓아 주실래요?',
      '자, 오늘의 특별 의뢰! 실력 좋은 셰프 한 분 모십니다!',
      '연속 공격에 관한 기록을 보충하고 싶어요. 시범을 부탁드려도 될까요?',
      '내가 벼린 칼이다. 자, 솜씨 한번 보여 봐라.',
      '궁으로 보낼 과자가 기다리고 있어요. 길을 열어 주시겠어요?'
    ][order.resident];
    $('daily-content').innerHTML = portrait(order.resident) + '<strong>' + residents[order.resident][0] + '</strong><p>'
      + '“' + request + '”</p><p>' + region.name + ' · 5콤보 달성 후 전투 승리</p><p>오늘 한 번, 클리어 골드 2배</p><b>'
      + (order.done ? '오늘 의뢰 완료' : '오늘의 의뢰 · 진행 가능') + '</b>';
    $('daily-depart').hidden = order.done;
    $('daily-depart').onclick = () => {
      $('daily-dialog').close();
      Lobby.depart(order.region);
    };
    $('daily-dialog').showModal();
  }
  function result(recipe,region,bonus) {
    let strip=$('dish-strip');
    if (!strip){strip=document.createElement('div');strip.id='dish-strip';$('result-plating').before(strip);}
    strip.hidden=!recipe;
    if(recipe) {
      const key=recipe.ingredients[0] || COURSE_INGREDIENTS[region][0][0];
      strip.innerHTML=[[ingredientArt(key),INGREDIENTS[key].name],[detailArt(SIGNATURE_ACTIONS[region]),['육수 거르기','향신료 빻기','반죽 밀기','껍질 굽기','화덕 굽기','겹 접기'][region]],[Michelin.plateArt(region,recipe.garnishes),'완성 접시']].map(([url,label])=>'<figure><img src="'+url+'" alt=""><figcaption>'+label+'</figcaption></figure>').join('');
    }
    if(bonus) $('result-subtitle').textContent+=' · 일일 의뢰 보너스 +'+bonus+' G';
  }
  function settings() {
    $('pref-time').checked=!!state.relaxedTimer;$('pref-kana').checked=!!state.showKana;
    $('save-code').value='';$('transfer-status').textContent='';
  }
  function finish(tgt) {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const point=SideScroller.showLoot(tgt.slot);
    if(!point)return;
    battle.finishSlowUntil=GameClock.now()+250;
    const tray=$('battle-loot-tray');
    const dest=(!tray.classList.contains('hidden')?tray:$('btn-battle-supplies')).getBoundingClientRect();
    const image=new Image();image.className='prep-finish';image.src=art('finish');
    image.style.left=point.x+'px';image.style.top=point.y+'px';document.body.append(image);
    const session=battle;
    GameClock.delay(()=>{
      if(battle!==session || currentTab!=='battle'){image.remove();return;}
      image.src=INGREDIENTS[tgt.spriteKey]?ingredientArt(tgt.spriteKey):art('finish-2');
      image.animate([{transform:'translate(-50%,-50%) scale(1.1)'},{transform:'translate(calc(-50% + '+(dest.left+dest.width/2-point.x)+'px),calc(-50% + '+(dest.top+dest.height/2-point.y)+'px)) scale(.3)',opacity:0}],{duration:400,easing:'ease-in',fill:'forwards'}).onfinish=()=>image.remove();
    },230);
    showEncounterBanner('약점 3연타 · 재료 손질!',850);
  }
  function heat(panel, adjust) {
    panel.querySelector('.broth-actions').innerHTML='<label class="heat-control">화력 조절 <input type="range" aria-label="화력" min="0" max="100" value="30"></label>';
    const input=panel.querySelector('input');
    input.oninput=()=>adjust(Number(input.value));
    panel.querySelector('h3+p').textContent='화력을 밀어 초록 구간에 맞추세요. 7초 중 2.4초를 유지하면 성공이에요.';
    $('cook-technique-readout').textContent='화력 조절 막대를 밀면 시작';
  }
  function stir(panel,pot,onTurn) {
    panel.querySelector('h3+p').textContent='냄비 위에서 손가락으로 원을 그려 세 번 저어 주세요. 아래 버튼으로도 저을 수 있어요.';
    const controller=new AbortController(), opt={signal:controller.signal};
    const marker=$('cook-technique-action');
    let previous=null,turn=0;
    const angle=e=>{const r=pot.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.55;return Math.hypot(x,y)<8?null:Math.atan2(y,x);};
    pot.dataset.stirring='';
    const observer=new MutationObserver(()=>{if(!marker.isConnected||currentTab!=='cooking'){controller.abort();observer.disconnect();delete pot.dataset.stirring;}});
    observer.observe(panel,{childList:true,subtree:true});observer.observe($('view-cooking'),{attributes:true,attributeFilter:['class']});
    pot.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;previous=angle(e);turn=0;pot.setPointerCapture(e.pointerId);},opt);
    pot.addEventListener('pointermove',e=>{if(!pot.hasPointerCapture(e.pointerId))return;const a=angle(e);if(a!==null && previous!==null){turn+=Math.atan2(Math.sin(a-previous),Math.cos(a-previous));if(Math.abs(turn)>Math.PI*1.55){turn=0;onTurn();}} previous=a;},opt);
  }
  function dragGarnish(button,plate,drop) {
    let start,ghost,skip=false;
    const clear=()=>{ghost?.remove();ghost=null;start=null;};
    button.addEventListener('click',e=>{if(skip){skip=false;e.preventDefault();e.stopImmediatePropagation();}},true);
    button.onpointerdown=e=>{if(!e.isPrimary)return;skip=false;start=[e.clientX,e.clientY];button.setPointerCapture(e.pointerId);};
    button.onpointermove=e=>{if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])<7&&!ghost)return;
      if(!ghost){ghost=button.querySelector('img').cloneNode();ghost.className='garnish-drag';button.closest('dialog').append(ghost);}
      ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';};
    button.onpointerup=e=>{if(ghost){skip=true;const r=plate.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)drop();}clear();};
    button.onpointercancel=clear;
  }
  function bind() {
    document.body.insertAdjacentHTML('beforeend', '<dialog id="daily-dialog" class="lux-panel michelin-dialog lobby-menu" aria-labelledby="daily-title"><h2 id="daily-title">오늘의 특별 의뢰</h2><div id="daily-content"></div><button id="daily-depart" type="button" class="btn-gold">의뢰 지역으로</button><form method="dialog"><button class="btn-ghost">닫기</button></form></dialog>');
    $('pref-time').onchange=e=>{state.relaxedTimer=e.target.checked;saveState();};
    $('pref-kana').onchange=e=>{state.showKana=e.target.checked;saveState();if(currentTab==="dex")renderDex();};
    bindTransfer();
    setInterval(() => {
      if (document.hidden) return;
      if (currentTab === 'map') {
        if (state.dailyOrder?.day !== day()) map();
        else light();
      }
      if (currentTab === 'lobby') Lobby.refresh();
    }, 60000);
  }
  return { residents,portrait,residentPortrait,studyDay,learning,claimButton,claimAll,daily,openDaily,map,dailyReward,result,settings,finish,heat,stir,dragGarnish,bind };
})();

// The portable record contains permanent progress. Active encounters belong to the device that started them.
function bindTransfer() {
  const code=document.getElementById('save-code'), notice=document.getElementById('transfer-status');
  const excluded=new Set(['checkpoint','royalCheckpoint','rushCheckpoint','devMode','debugUnlockAll','debugPreparedRecipes']);
  const allowed=new Set([...Object.keys(DEFAULT_STATE),'nextGarnish','evolvedSpirits','dailyOrder','showKana','relaxedTimer','studyDays']);
  function persistent(data) {
    return Object.fromEntries(Object.entries(data).filter(([k])=>allowed.has(k)&&!excluded.has(k)));
  }
  async function digest(bytes) {
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
  }
  document.getElementById('save-copy').onclick=async()=>{
    try {
      const bytes=new TextEncoder().encode(JSON.stringify(persistent(state)));
      let binary='';for(const b of bytes)binary+=String.fromCharCode(b);
      code.value='IM1.'+await digest(bytes)+'.'+btoa(binary);
      code.select();
      try { await navigator.clipboard.writeText(code.value);notice.textContent='저장 코드를 복사했어요.'; }
      catch {notice.textContent='코드를 선택했어요. 길게 눌러 복사하세요.';}
    }catch{notice.textContent='저장 코드를 만들지 못했어요.';}
  };
  document.getElementById('save-import').onclick=async()=>{
    try {
      if(saveAccess!=='ready'||localStorage.getItem(STORAGE_KEY)!==saveSnapshot)throw Error();
      const value=code.value.trim();
      if(value.length>2000000)throw Error();
      const [tag,checksum,body,...extra]=value.split('.');
      if(tag!=='IM1'||extra.length)throw Error();
      const bytes=Uint8Array.from(atob(body),c=>c.charCodeAt(0));
      if(await digest(bytes)!==checksum)throw Error();
      const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes),(key,v)=>{
        if(['__proto__','constructor','prototype'].includes(key))throw Error();
        return v;
      });
      if(!parsed || !Number.isSafeInteger(parsed.gold)||parsed.gold<0 || !Number.isSafeInteger(parsed.level)||parsed.level<1||
          !Number.isInteger(parsed.selectedRegion)||!REGIONS[parsed.selectedRegion]||!REGIONS[parsed.activeSpirit])throw Error();
      for (const [key,base] of Object.entries(DEFAULT_STATE)) {
        if(excluded.has(key)||base===null)continue;
        if(!Object.hasOwn(parsed,key)||typeof base!==typeof parsed[key] || parsed[key]===null || Array.isArray(base)!==Array.isArray(parsed[key]))throw Error();
      }
      if(parsed.dailyOrder && (!REGIONS[parsed.dailyOrder.region]||!REGIONS[parsed.dailyOrder.resident]))throw Error();
      const clean=persistent(parsed);
      const notes=clean.kanjiNotes; delete clean.kanjiNotes;
      // Only user notes accept free-form markup characters. Game strings in permanent progress are IDs and labels.
      function checkTree(obj,depth=0){
        if(depth>15)throw Error();
        for(const [k,v] of Object.entries(obj)){
          if(/[<>"'&]/.test(k)||typeof v==='string'&&/[<>"'&]/.test(v))throw Error();
          if(v && typeof v==='object')checkTree(v,depth+1);
        }
      }
      checkTree(clean);clean.kanjiNotes=Object.fromEntries(KANJI_DATA.filter(k=>typeof notes[k.k]==='string').map(k=>[k.k,notes[k.k].slice(0,80)]));
      // Run the same hydration path as an ordinary reload before replacing the current save.
      const normalized=loadState(false,JSON.stringify(clean));
      if(!normalized)throw Error();
      if(!window.confirm('현재 기록을 Lv.'+normalized.level+' · '+normalized.gold+' G 기록으로 교체할까요?'))return;
      if(saveAccess!=='ready'||localStorage.getItem(STORAGE_KEY)!==saveSnapshot)throw Error();
      const serialized=JSON.stringify(normalized);
      localStorage.setItem(STORAGE_KEY,serialized);saveSnapshot=serialized;state=normalized;window.location.reload();
    }catch{notice.textContent='복원하지 못했어요. 저장 코드 전체와 다른 탭에서 게임이 열려 있는지 확인하세요.';}
  };
}
