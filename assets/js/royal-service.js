const RoyalService = (() => {
  const $ = id => document.getElementById(id);
  const faces = 'assets/img/npc/';
  const rewards = [
    { id: 'knife', name: '호박빛 명인 식칼', stars: 6, icon: 'assets/img/equipment/eq_ink.webp', text: '치명타 확률 +8% · 호박빛 참격' },
    { id: 'pot', name: '장인의 구리 냄비', stars: 12, icon: 'assets/img/world-kitchen/pot.webp', text: '조리 성공 구간 확대' },
    { id: 'skin', name: '수셰프 왕실 예복', stars: 18, icon: '', text: '전투 중 정령을 왕실 금빛으로 물들입니다' }
  ];
  const rumors = [
    '내가 물길은 짚어 줄게. 사골 골렘을 만나면 물과 풀 부수를 찾아봐.',
    '거미줄에 걸리면 잠깐 숨을 고르세요. 나무와 실 부수가 보일 거예요.',
    '오늘의 특급 매물, 황금 슬라임! 달아나기 전에 잡으셔야 합니다!',
    '마도서의 봉인을 푸는 열쇠는 두 가지랍니다. 말씀 언, 그리고 입 구.',
    '놈이 불을 뿜거든 게이지를 봐. 초록 구간을 놓치지 마라.',
    '크림은 차갑게, 결은 가볍게. 왕실의 마지막 한 접시를 부탁드려요.'
  ];
  function pairing(region,a,b) {
    return [
      () => `내가 물길을 따라 찾아냈어. ${a}, ${b}. 둘을 같이 끓여 봐.`,
      () => `${a}, ${b}. 둘을 살짝 버무려 보세요. 향이 한결 깊어져요.`,
      () => `${a}, 그리고 ${b}! 이 두 가지는 한 묶음으로 낙찰입니다!`,
      () => `고서 여백에 이런 메모가 있네요. ‘${a}, ${b}. 함께 조리할 것.’`,
      () => `${a}, ${b}. 둘 다 한 팬에 올려. 불은 내가 보마.`,
      () => `${a}, 그리고 ${b}도 조금. 마지막 한 겹에 어울리는 조합이랍니다.`
    ][region]();
  }
  const bossLines = [
    '내 뼛속까지 우려내겠다고? 어림없다!',
    '한 올만 더 건드려 봐. 네 발부터 묶일 테니.',
    '낙찰! 네 냄비는 이 경매왕이 가져가마!',
    '금서 제1장. 허락 없이 펼친 자는 책 속에 가둔다.',
    '그 작은 불씨로 내 화덕에 도전하느냐!',
    '연회에 오신 걸 환영합니다. 오늘의 주 요리는… 바로 당신!'
  ];
  // In region order: broth, herbs, pasta, records, fire, pastry.
  const cues = {
    ready: ['국자 데워 뒀어요. 시작할까요?', '새잎이 싱싱할 때 시작해요.', '소매 걷어! 반죽부터 가자.', '조리 순서 확인했습니다.', '화덕 준비 끝! 고기 올려!', '반죽이 차가울 때 시작해요.'],
    radical: ['물길을 찾듯 부수부터 봐요.', '잎맥처럼 부수도 따라가 봐요.', '첫 박자는 부수야. 보이지?', '먼저 부수를 확인하세요.', '부수부터 딱 짚고 가자!', '부수부터 한 겹씩 살펴봐요.'],
    high: ['넘치겠어요. 불을 낮춰요.', '잎이 타요. 불을 줄여요.', '불 낮춰! 면이 퍼져!', '과열입니다. 불을 줄이세요.', '불이 세다! 낮춰!', '버터가 타요. 약불로요!'],
    low: ['불을 조금만 올려 주세요.', '불을 살짝 키워 볼까요?', '불 좀 더! 팔팔 끓여!', '온도가 낮습니다. 불을 올리세요.', '불길이 약해. 더 세게!', '열을 조금 더 주세요.'],
    steady: ['이대로 보글보글, 좋아요.', '이 온도면 향이 살아요.', '바로 이 온도야. 그대로!', '적정 온도입니다. 유지하세요.', '좋아! 불 그대로!', '딱 좋아요. 그대로예요.'],
    good: ['맑게 잘 우러났어요.', '향이 활짝 피었어요!', '착착! 이 박자야!', '정확합니다. 기록해 둘게요.', '좋았어! 한 번 더!', '결이 참 곱네요, 셰프님.'],
    retry: ['천천히, 다음 기회를 봐요.', '숨 고르고 다시 해 봐요.', '다음 박자에 맞추자!', '다음 순서에 다시 맞춰 보세요.', '아직 안 끝났어. 다시!', '다음엔 한 박자 쉬어 봐요.'],
    escape: ['앗, 빠져나갔어요!', '풀숲에 숨었어요!', '앗, 놓쳤다!', '재료가 달아났습니다.', '거기 서!', '어머, 도망갔네요!'],
    gold: ['황금빛이 맑아요!', '황금빛 열매 같아요!', '황금 재료, 낚았다!', '황금 재료 확보!', '황금이다! 해냈어!', '금박처럼 반짝여요!'],
    fever: ['펄펄 끓어요!', '활짝 피었어요!', '박자 올려!', '최고 화력입니다!', '전력으로 타올라!', '지금이 절정이에요!'],
    follow: ['제가 이을게요!', '제가 도울게요.', '다음은 내 차례!', '연계하겠습니다.', '같이 간다!', '마무리는 제게!'],
    block: ['막아 냈어요!', '가시를 꺾었어요!', '딱 끊었어!', '공격 차단 성공!', '뚫었다!', '깔끔하게 막았어요!']
  };
  const voice = (cue, id = state.activeSpirit ?? 0) => cues[cue][id];
  function guide(region, cue) { coach(region, voice(cue, region)); }
  const regions = [
    { color:'#b8e8f3', shape:'reed' }, { color:'#bcdc85', shape:'leaf' },
    { color:'#ffc679', shape:'lamp' }, { color:'#d5c0fa', shape:'lamp' },
    { color:'#ff8655', shape:'ember' }, { color:'#f8d585', shape:'lamp' }
  ];
  const points = () => Object.entries(state.stageStars).reduce((sum,[id,n]) =>
    /^[0-5]-[0-3]$/.test(id) && Number.isInteger(n) ? sum + Math.max(0, Math.min(3,n)) : sum, 0);
  const equipment = () => state.royalGear ||= { owned:[], active:[] };
  const equipped = id => Array.isArray(state.royalGear?.active) && state.royalGear.active.includes(id)
    && Array.isArray(state.royalGear?.owned) && state.royalGear.owned.includes(id);
  const fever = 3;
  const matchesRadical = (entry, radical) => entry?.h?.startsWith('부수 ' + radical + ' ');

  function gear(container) {
    const gear = equipment();
    if (!Array.isArray(gear.owned)) gear.owned = [];
    if (!Array.isArray(gear.active)) gear.active = [];
    const score = points();
    container.querySelector('[data-royal-gear]')?.remove();
    const group = document.createElement('section');
    group.className = 'tool-shop-group';
    group.dataset.royalGear = '';
    group.innerHTML = '<h3>왕실 공방 · 누적 별 ' + score + '</h3>' + rewards.map(item => {
      const owned = gear.owned.includes(item.id), active = equipped(item.id);
      const icon = item.icon || spiritArt(state.activeSpirit);
      return `<article class="tool-entry lux-card royal-gear-card">
        <img class="tool-entry-art" src="${icon}" alt="">
        <div class="tool-entry-copy"><strong>${item.name}</strong><p>${item.text}</p><small>누적 별 ${item.stars}개</small></div>
        <button type="button" class="btn-ghost" data-royal-gear-id="${item.id}" ${!owned && score < item.stars ? 'disabled' : ''} aria-pressed="${active}">${active?'장착 중':owned?'장착':'해금'}</button></article>`;
    }).join('');
    container.prepend(group);
    group.onclick = event => {
      const button = event.target.closest('button[data-royal-gear-id]');
      const item = rewards.find(entry => entry.id === button?.dataset.royalGearId);
      if (!item || saveAccess === 'blocked' || unreadableSave) return;
      if (!gear.owned.includes(item.id)) {
        if (points() < item.stars) return;
        gear.owned.push(item.id);
      }
      gear.active = equipped(item.id) ? gear.active.filter(id => id !== item.id) : [...gear.active,item.id];
      saveState();
      renderSpiritsAndShop();
      container.querySelector(`[data-royal-gear-id="${item.id}"]`)?.focus({preventScroll:true});
    };
  }

  function resident(region, node = $('region-rumor')) {
    node.innerHTML = `<span><strong>${KitchenJournal.residents[region][0]}</strong><br>${rumors[region]}<small class="region-ingredient-tip">${pairing(region,...HIDDEN_SYNERGIES.find(h=>h.r===region).pair.map(id=>INGREDIENTS[id].name))}</small></span>`;
    node.prepend(KitchenJournal.residentPortrait(region));
  }

  function judge(stars, region, guest = false) {
    if (guest) {
      const elf = region % 2 === 0;
      const line = elf ? ['첫 향은 좋군요. 다만 끝에 탄맛이 남는군요.', '이 한 접시에 계절이 담겼네요.', '은잎 식탁에 이 접시를 추천하겠어요.']
        : ['와작! 다음 건 더 바삭하게 구워 줘!', '냄새만 맡고 올 수는 없었어!', '한 접시 더 줘! 이번엔 왕이랑 반씩 먹을게!'];
      return `<img src="assets/img/world-kitchen/${elf?'elf':'dragon'}.webp" alt=""><span><strong>${elf?'은잎 엘프 평론가':'배고픈 꼬마 드래곤'}</strong><br>“${line[Math.max(0, Math.min(2, stars-1))]}”</span>`;
    }
    const mood = stars >= 3 ? 'happy' : stars >= 2 ? 'neutral' : 'skeptical';
    const note = stars >= 3 ? '간이 절묘하군. 정식 만찬에 올리게.' :
      stars >= 2 ? '맛의 균형이 좋군. 다음엔 마무리도 다듬어 보게.' : '재료가 좋군. 불과 시간을 한 번 더 살펴보게.';
    return `<img src="${faces}king_${mood}.webp" alt=""><span><strong>미식 왕국의 왕</strong><br>“${note}”</span>`;
  }

  function serve(session, plate) {
    const stage = $('royal-service-scene');
    const question = $('royal-question');
    const button = $('royal-serve');
    const dish = $('royal-offering');
    const finish = () => {
      stage.classList.remove('is-offering');
      session.presenting = false;
      session.offeredCourse = session.index;
      button.hidden = true;
      question.classList.remove('hidden');
      saveRoyalCheckpoint();
      $('royal-dish').focus({preventScroll:true});
    };
    stage.classList.remove('is-offering');
    stage.hidden = false;
    dish.src = plate.art;
    dish.alt = plate.name;
    const pending = !session.answered && session.offeredCourse !== session.index;
    session.presenting = pending;
    question.classList.toggle('hidden',pending);
    button.hidden = !pending;
    button.disabled = false;
    button.onclick = () => {
      if (royalTasting !== session || currentTab !== 'royal' || !session.presenting || button.disabled) return;
      const course = session.index;
      button.disabled = true;
      stage.classList.add('is-offering');
      AudioSFX.sizzle();
      GameClock.delay(() => {
        if (royalTasting === session && currentTab === 'royal' && session.index === course) finish();
      }, Michelin.reduce.matches ? 0 : 900);
    };
  }

  function coach(region, line) {
    const node = $('cook-spirit-coach');
    const image = node.querySelector('img');
    if (image.getAttribute('src') !== spiritArt(region)) image.src = spiritArt(region);
    node.querySelector('span').textContent = `${REGIONS[region].spirit.name} · ${line}`;
  }

  function hint(entry) {
    if (!entry) return;
    const radical = entry.h?.match(/^부수 (\S+)/)?.[1];
    const clue = radical && RADICAL_MEANINGS[radical];
    const id = currentTab === 'cooking' ? activeStage.regionId : state.activeSpirit ?? 0;
    const key = radical ? radical + (clue ? ' ‘' + clue + '’' : '') : entry.k;
    const text = [`${key}에서 떠올려 봐요. ‘${entry.m}’!`, `${key}가 힌트예요. ${entry.m}!`,
      `${key}, 딱 봐! ${entry.m}!`, `${key} 확인. 정답은 ‘${entry.m}’입니다.`,
      `${key}에 집중! ${entry.m}!`, `힌트는 ${key}, 정답은 ‘${entry.m}’!`][id];
    if (currentTab === 'cooking') coach(activeStage.regionId,text);
    else SideScroller.saySpirit(text);
  }

  function meal(session) {
    const node = $('battle-meal');
    const boss = session.enemies.find(enemy => enemy.isBoss && enemy.hp > 0);
    const pending = session.mealState === 'ready' && !!boss;
    node.hidden = !pending;
    const slot = $(session.bossDecision ? 'meal-decision-slot' : 'meal-action-slot');
    if (node.parentNode !== slot) slot.append(node);
    slot.hidden = !pending;
    $(session.bossDecision ? 'meal-action-slot' : 'meal-decision-slot').hidden = true;
    if (!pending) return;
    const dish = session.preparedMeal;
    const url = Michelin.plateArt(activeStage.regionId, dish.garnishes);
    if (node.querySelector('img').getAttribute('src') !== url) node.querySelector('img').src = url;
    node.title = `${dish.name} · ${recipeEffects(dish)} · 다음 피격 40% 경감`;
    node.setAttribute('aria-label',node.title);
    node.disabled = session.traveling || session.locked && !session.bossDecision;
    node.onclick = () => {
      if (battle !== session || session.mealState !== 'ready' || currentTab !== 'battle' ||
          session.traveling || (session.locked && !session.bossDecision) || !boss.hp) return;
      const bonuses = { ...session.mealBonuses };
      for (const [stat,value] of Object.entries(session.pendingMealBonuses)) bonuses[stat] = (bonuses[stat] || 0) + value;
      const {hp,sp,time} = session.pendingMealBonuses;
      session.mealBonuses = bonuses;
      session.playerMaxHp += hp || 0;
      session.playerHp += hp || 0;
      session.sp = Math.min(100,session.sp + (sp || 0));
      session.timeLimit += time || 0;
      session.timeLeft += time || 0;
      session.curTimeLimit = (session.curTimeLimit || session.timeLimit - (time || 0)) + (time || 0);
      session.mealSynergy = findHiddenSynergy(activeStage.regionId,dish.ingredients);
      session.royalGuardReady = session.mealSynergy?.effect === 'royalGuard';
      session.mealGuard = (session.nextHitReduction || 0) <= .4;
      session.nextHitReduction = Math.max(.4,session.nextHitReduction || 0);
      session.mealState = 'served';
      showToast(`${dish.name} 발동 · 다음 피격 40% 경감`);
      AudioSFX.heal();
      if (session.bossDecision) { showBossDecision(boss); $('btn-boss-attack')?.focus({preventScroll:true}); }
      else {
        saveBattleCheckpoint('question');
        updateBattleUI();
        $('battle-choices').querySelector('button:not(:disabled)')?.focus({preventScroll:true});
      }
    };
  }

  function atmosphere(ctx, scroll, age, region, w, h) {
    const { color,shape } = regions[region];
    ctx.save();
    for (let i=0;i<12;i++) {
      const phase=(age*.24+i*.37)%1;
      const x=((i*91-scroll*.32-age*(8+i%5))%(w+24)+w+24)%(w+24);
      const y=h-34-phase*(region===0?48:132);
      ctx.globalAlpha=Math.sin(phase*Math.PI)*(region===0?.085:.32);
      ctx.fillStyle=color;
      if (region===0) { ctx.beginPath();ctx.ellipse(x,y,26+i%5*5,3+i%3,0,0,Math.PI*2);ctx.fill(); }
      else ctx.fillRect(Math.round(x),Math.round(y),1+i%3,1+i%2);
    }
    if (scroll > 0) for (let i=0;i<5;i++) {
      const x=((i*143-scroll*1.4)%(w+120)+w+120)%(w+120)-45;
      const y=h-5;
      ctx.globalAlpha=.29;ctx.fillStyle='#130f18';ctx.strokeStyle='#130f18';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+7,y-21,x+2,y-41-(i%3)*5);ctx.stroke();
      ctx.globalAlpha=.36;ctx.fillStyle=shape==='reed'?'#364c47':shape==='leaf'?'#203720':color;
      ctx.beginPath();ctx.ellipse(x+3,y-37-(i%3)*5,shape==='lamp'?6:9,shape==='ember'?4:8,-.55,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  function bossFinish() {
    const scene = $('battle-arena');
    scene.classList.remove('royal-boss-finish');
    void scene.offsetWidth;
    scene.classList.add('royal-boss-finish');
    GameClock.delay(() => scene.classList.remove('royal-boss-finish'),360);
  }
  return { voice, guide, pairing, points, equipped, gear, resident, judge, serve, coach, hint, meal, atmosphere, bossFinish, bossLines, fever, matchesRadical };
})();
