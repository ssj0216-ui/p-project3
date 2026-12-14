const Lobby = (() => {
  const $ = id => document.getElementById(id);
  const art = 'assets/img/';
  const background = art + 'lecours/hearth-v78.webp';
  const chefArt = art + 'lecours/chef.webp?v=71';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const residentArt = id => art + 'world-kitchen/resident-' + id + '.webp';
  const kingArt = art + 'npc/king_neutral.webp';
  const guestArt = id => art + 'world-kitchen/' + id + '.webp';
  const trophies = ['구리 냄비', '허브 화분', '파스타 선반', '마도서 책장', '화덕 장식', '왕궁 샹들리에'];
  const spiritLines = [
    ['셰프님, 국물 좀 보세요. 냄비 바닥까지 훤히 보여요.', '쉿, 보글보글 소리가 잦아들었어요. 이제 한술 떠 보실래요?', '오늘은 제가 거품을 걷을게요. 잠깐 쉬세요.'],
    ['손을 펴 보세요. 방금 딴 바질이에요.', '작은 잎이 향은 더 진해요. 한번 맡아 보실래요?', '창가 화분에 새순이 났어요. 내일은 세 잎이겠죠?'],
    ['하나, 둘, 쭉! 이 면발, 어디까지 늘어나는지 볼래?', '잠깐! 반죽도 가끔은 쉬어야 쫄깃해져.', '내가 면을 뽑을게. 넌 물이 끓으면 신호 줘!'],
    ['셰프님, 지난번 소스는 세 번째 줄에 적어 뒀습니다.', '‘소금 적당히’라니요. 정확히 몇 꼬집이었습니까?', '오늘의 기록입니다. 빈 접시 여섯, 남긴 음식 하나도 없음.'],
    ['화덕은 내게 맡겨! 장작 하나면 아침까지 거뜬해!', '치익! 들었어? 고기 올릴 때 내가 제일 좋아하는 소리야!', '앞머리 끝이 좀 탔어? 하하, 불꽃이 반가웠나 봐!'],
    ['셰프님, 딱 한 겹만 더요. 바삭한 소리가 달라진답니다.', '크림에 찍힌 발자국이요? 어머, 누가 다녀갔을까요?', '모래시계가 다 비면 첫 조각은 셰프님께 드릴게요.']
  ];
  const spiritTurns = spiritLines.map(() => 0);
  const stageTips = [
    '원하는 재료가 있다면 그 몬스터를 무리에서 먼저 쓰러뜨려 봐요.',
    '칼질도 한자도 리듬이죠. 첫 전투에서 본 부수부터 찾아봐요.',
    '서로 어울리는 재료 두 가지를 고르고, 칼질과 불 조절 타이밍을 맞춰 봐요.',
    '만들어 둔 요리는 보스에게 도착한 뒤 한 번 쓸 수 있어요.'
  ];
  let speechTimer, visitSeed = 0, chefLine = 0, residentLine = 0, currentVisitor, currentResident;
  let blinkTimer, expressionTimer;
  const seenVisitors = new Set();
  const visitorKey = actor => actor.type + ':' + actor.name;

  function nextStage() {
    if (canResumeStage()) {
      const { regionId, stageIdx, title } = state.checkpoint.stage;
      return { region: regionId, stage: stageIdx, title, resume: true };
    }
    const region = REGIONS.find(({ id }) => isRegionUnlocked(id) && !isCourseCompleted(id))?.id;
    if (region === undefined) return null;
    const stage = [0, 1, 2, 3].find(index => !state.clearedStages.includes(`${region}-${index}`)) ?? 0;
    return { region, stage, title: getStageSpec(region, stage).title, resume: false };
  }

  function depart(region = nextStage()?.region ?? state.selectedRegion) {
    AudioSFX.click();
    switchView('map');
    selectMapRegion(region);
  }

  function makeVisitor() {
    const pending = state.worldKitchen.pending;
    if (pending) return { name: WorldKitchen.guestName(pending.guest), art: guestArt(pending.guest), type: 'guest' };
    const daily = KitchenJournal.daily();
    if (daily.done) return null;
    return { name: KitchenJournal.residents[daily.resident][0], art: residentArt(daily.resident), type: 'daily', region: daily.resident };
  }

  function makeResident(visitor) {
    const regions = REGIONS.filter(({ id }) => isCourseCompleted(id) && id !== visitor?.region);
    const choices = regions.map(({ id }) => ({ name: KitchenJournal.residents[id][0], art: residentArt(id), type: 'resident', region: id }));
    if (getBanquetReadyCount() === REGIONS.length) choices.push({ name: '미식 왕국의 왕', art: kingArt, type: 'king' });
    return choices.length ? choices[visitSeed % choices.length] : null;
  }

  function showVisitor(button, actor) {
    button.hidden = !actor;
    if (!actor) return;
    const portrait = button.querySelector('img');
    if (portrait.getAttribute('src') !== actor.art) portrait.src = actor.art;
    button.dataset.actor = actor.type;
    const notice = button.querySelector('.hub-alert');
    notice.hidden = seenVisitors.has(visitorKey(actor));
    const action = ['daily', 'guest'].includes(actor.type) ? ' · 의뢰 보기' : ' · 대화하기';
    button.setAttribute('aria-label', actor.name + action);
    button.title = actor.name;
  }

  function refresh() {
    if (currentTab !== 'lobby') return;
    const target = nextStage();
    $('hud-title').textContent = getChefTitle();
    $('hud-gold').textContent = goldLabel();
    const stars = RoyalService.points();
    $('lobby-stars').textContent = '★ ' + stars;
    $('lobby-stars').setAttribute('aria-label', '누적 미슐랭 별 ' + stars + '개');
    $('lobby-course').textContent = state.debugUnlockAll ? '디버그' : target ? `${target.region + 1}코스` : '6코스 완료';
    const stageTitle = target?.title.replace(/ · | 복습 요리$/g, match => match === ' · ' ? ' ' : ' 조리');
    $('lobby-next-stage').textContent = target ? (target.resume ? '' : '다음 · ') + stageTitle.replace(/ 조리$/, '') : '완성한 코스 다시 출격';
    const spiritId = state.activeSpirit ?? 0;
    const spirit = $('lobby-spirit');
    const portrait = spirit.querySelector('img');
    if (portrait.getAttribute('src') !== spiritArt(spiritId)) portrait.src = spiritArt(spiritId);
    Lumiere.companion(spirit, spiritId, getSpiritStage(spiritId));
    spirit.querySelector('.lobby-actor-label').textContent = REGIONS[spiritId].spirit.name;
    spirit.setAttribute('aria-label', REGIONS[spiritId].spirit.name + ' · 대화하기');

    const trophyShelf = $('lobby-trophies');
    const cleared = REGIONS.filter(({ id }) => isCourseCompleted(id)).map(({ id }) => id);
    const trophyKey = cleared.join(',');
    if (trophyShelf.dataset.courses !== trophyKey) {
      trophyShelf.dataset.courses = trophyKey;
      trophyShelf.replaceChildren(...cleared.map(id => {
        const image = new Image();
        image.src = art + 'lecours/trophy-' + id + '.webp';
        image.alt = trophies[id];
        image.title = trophies[id];
        const button = document.createElement('button');
        button.type = 'button';
        button.style.gridArea = (id % 3 + 1) + ' / ' + (id < 3 ? 1 : 3);
        button.append(image);
        button.onclick = () => speak(trophies[id], REGIONS[id].name + ' 완주 기념 · ' + REGIONS[id].dish);
        return button;
      }));
    }

    currentVisitor = makeVisitor();
    currentResident = makeResident(currentVisitor);
    showVisitor($('lobby-visitor'), currentVisitor);
    showVisitor($('lobby-resident'), currentResident);
    const daily = KitchenJournal.daily();
    const guest = state.worldKitchen.pending;
    $('lobby-orders').querySelector('.lobby-alert').hidden = daily.done && !guest;
    $('lobby-open-daily').textContent = daily.done ? '오늘의 특별 의뢰 · 완료' : '오늘의 특별 의뢰';
    const guestButton = $('lobby-open-guest');
    guestButton.hidden = !guest;
    guestButton.textContent = guest ? WorldKitchen.guestName(guest.guest) + '의 돌발 주문' : '';
    const reviewCount = getSRSReviewPool('wrong').length + getSRSReviewPool('due').length;
    const count = $('lobby-review-count');
    count.textContent = reviewCount;
    count.hidden = !reviewCount;
    $('lobby-srs').setAttribute('aria-label', '신선도 복습 · 대기 ' + reviewCount + '자');
    $('lobby-royal-tasting').classList.toggle('banquet-ready', !$('lobby-royal-tasting').disabled);
    $('view-lobby').dataset.daylight = new Date().getHours() < 6 || new Date().getHours() >= 20 ? 'night' : 'day';
  }

  function closeSpeech() {
    clearTimeout(speechTimer);
    const bubble = $('lobby-speech');
    bubble.hidden = true;
    bubble.querySelector('strong').textContent = '';
    bubble.querySelector('p').textContent = '';
  }

  function resetChefExpression() {
    clearTimeout(expressionTimer);
    delete $('lobby-chef').dataset.expression;
  }

  function showChefExpression(expression, ms) {
    const chef = $('lobby-chef');
    const frame = chef.querySelector(`[data-expression="${expression}"]`);
    if (chef.hasAttribute('data-fallback') || !frame.complete || !frame.naturalWidth) return;
    resetChefExpression();
    chef.dataset.expression = expression;
    expressionTimer = setTimeout(resetChefExpression, ms);
  }

  function scheduleChefBlink() {
    clearTimeout(blinkTimer);
    if (currentTab !== 'lobby' || document.hidden || reducedMotion.matches) return;
    blinkTimer = setTimeout(() => {
      if (document.hidden || currentTab !== 'lobby') return;
      if (!$('lobby-chef').dataset.expression) showChefExpression('blink', 120);
      scheduleChefBlink();
    }, 3000 + Math.random() * 2000);
  }

  function leave() {
    clearTimeout(blinkTimer);
    resetChefExpression();
    closeSpeech();
  }

  function enter() {
    leave();
    visitSeed = Math.floor(Math.random() * 420);
    chefLine = 0;
    residentLine = 0;
    refresh();
    scheduleChefBlink();
  }

  function speak(name, text) {
    clearTimeout(speechTimer);
    const bubble = $('lobby-speech');
    bubble.hidden = false;
    bubble.querySelector('strong').textContent = name;
    bubble.querySelector('p').textContent = text;
    speechTimer = setTimeout(closeSpeech, 10000);
  }

  function chefTalk() {
    showChefExpression('smile', 1150);
    const hour = new Date().getHours();
    const greeting = hour < 6 || hour >= 20 ? '늦은 시간이네요. 화덕은 아직 따뜻해요.'
      : hour < 11 ? '좋은 아침이에요. 첫 육수부터 올려 볼까요?' : '어서 와요. 마침 육수 간을 보던 참이에요.';
    const target = nextStage();
    const tip = target ? stageTips[target.stage] : '왕궁 만찬에 올릴 여섯 접시를 확인해 봐요.';
    const lines = [greeting, tip, '칼은 갈아 뒀고 재료도 좋네요. 오늘 첫 접시, 같이 만들어 볼까요?'];
    speak('셰프', lines[chefLine++ % lines.length]);
  }

  function spiritTalk() {
    const id = state.activeSpirit ?? 0;
    speak(REGIONS[id].spirit.name, spiritLines[id][spiritTurns[id]++ % spiritLines[id].length]);
  }

  function residentTalk() {
    if (!currentResident) return;
    const { name, type, region } = currentResident;
    if (type === 'king') {
      speak(name, ['궁에서 여기까지 향을 따라왔네. 오늘은 무얼 끓이고 있는가?', '오늘은 예를 갖출 것 없네. 자네와 같은 식탁에 앉고 싶어 왔으니.'][residentLine++ % 2]);
      return;
    }
    const synergy = HIDDEN_SYNERGIES.find(entry => entry.r === region);
    const [, rumor, , praise] = KitchenJournal.residents[region];
    const hint = synergy ? RoyalService.pairing(region, ...synergy.pair.map(key => INGREDIENTS[key].name)) : praise;
    speak(name, [rumor, hint, praise][residentLine++ % 3]);
  }

  function chooseTitle() {
    closeSpeech();
    const dialog = $('title-picker');
    const pinned = earnedTitles().includes(state.selectedTitle) ? state.selectedTitle : '';
    $('title-list').replaceChildren(...['', ...earnedTitles()].map(value => {
      const button = document.createElement('button');
      button.className = 'btn-ghost';
      button.textContent = value || '자동 · ' + autoChefTitle();
      button.setAttribute('aria-pressed', String(value === pinned));
      button.onclick = () => {
        state.selectedTitle = value;
        saveState();
        refresh();
        $('chef-title-pill').textContent = '칭호: ' + getChefTitle();
        dialog.close();
        AudioSFX.click();
      };
      return button;
    }));
    dialog.showModal();
  }

  function bind() {
    $('hud-title').onclick = $('chef-title-pill').onclick = chooseTitle;
    $('hud-title').title = '칭호 변경';
    $('lobby-sortie').onclick = () => depart();
    $('lobby-resident').onclick = event => {
      if (!currentResident) return;
      seenVisitors.add(visitorKey(currentResident));
      showVisitor(event.currentTarget, currentResident);
      residentTalk();
    };
    $('lobby-chef').onclick = chefTalk;
    $('lobby-spirit').onclick = spiritTalk;
    $('lobby-visitor').onclick = event => {
      if (!currentVisitor) return;
      seenVisitors.add(visitorKey(currentVisitor));
      showVisitor(event.currentTarget, currentVisitor);
      closeSpeech();
      AudioSFX.click();
      if (currentVisitor.type === 'guest') WorldKitchen.guestIntro(event.currentTarget);
      else if (currentVisitor?.type === 'daily') KitchenJournal.openDaily();
    };
    $('lobby-speech').onclick = closeSpeech;
    $('view-lobby').addEventListener('click', event => {
      if (event.target.closest('.lobby-medal')) closeSpeech();
    }, { capture: true });
    document.querySelectorAll('.lobby-image-slot img').forEach(image => {
      const slot = image.parentElement;
      const update = () => slot.classList.toggle('has-art', !!image.naturalWidth);
      image.addEventListener('load', update);
      image.addEventListener('error', update);
      if (image.complete) update();
    });
    const chef = $('lobby-chef');
    const chefImage = chef.querySelector('.chef-base');
    const showFallback = () => {
      chef.dataset.fallback = '';
      resetChefExpression();
      chefImage.classList.add('chef-portrait-fallback');
      chefImage.src = art + 'illustrations/chef-webtoon-v52.webp';
    };
    if (chefImage.complete && !chefImage.naturalWidth) showFallback();
    else chefImage.addEventListener('error', showFallback, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetChefExpression();
      scheduleChefBlink();
    });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches && chef.dataset.expression === 'blink') resetChefExpression();
      scheduleChefBlink();
    });
    const orders = $('lobby-order-menu');
    $('lobby-orders').onclick = () => { closeSpeech(); AudioSFX.click(); orders.showModal(); };
    $('lobby-open-daily').onclick = () => { orders.close(); KitchenJournal.openDaily(); };
    $('lobby-open-guest').onclick = () => { orders.close(); WorldKitchen.guestIntro($('lobby-orders')); };
    $('daily-dialog').addEventListener('close', () => {
      if (currentTab === 'lobby') $('lobby-orders').focus({ preventScroll: true });
    });
  }

  function preloadTasks() {
    const daily = KitchenJournal.daily();
    const guest = state.worldKitchen.pending;
    return imageTasks([
      background, chefArt, spiritSprite(state.activeSpirit ?? 0), spiritArt(state.activeSpirit ?? 0),
      residentArt(daily.resident), ...(guest ? [guestArt(guest.guest)] : []),
      ...REGIONS.filter(({ id }) => isCourseCompleted(id))
        .flatMap(({ id }) => [residentArt(id), art + 'lecours/trophy-' + id + '.webp']),
      ...(getBanquetReadyCount() === REGIONS.length ? [kingArt] : [])
    ]);
  }

  return { bind, depart, enter, refresh, leave, preloadTasks };
})();
