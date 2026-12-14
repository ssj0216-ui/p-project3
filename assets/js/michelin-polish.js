const Michelin = (() => {
  const art = 'assets/img/michelin/';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finishingPairs = [
    [['chives', '차이브', 'time'], ['lemon-zest', '레몬 제스트', 'sp']],
    [['basil', '새싹 바질', 'time'], ['pine-nuts', '구운 잣', 'attack']],
    [['parsley', '다진 파슬리', 'sp'], ['cheese', '숙성 치즈', 'attack']],
    [['dill', '딜', 'time'], ['lemon-butter', '레몬 버터', 'attack']],
    [['truffle-shavings', '트러플 슬라이스', 'attack'], ['herb-butter', '로즈마리 버터', 'sp']],
    [['raspberry', '산딸기', 'time'], ['vanilla', '바닐라 크림', 'sp']]
  ];
  const effects = {
    attack: { hint: '정답 공격력 +12%', amount: .12 },
    sp: { hint: '필살기 시작 충전 +30%', amount: 30 },
    time: { hint: '문제당 제한 시간 +1.2초', amount: 1.2 }
  };
  const garnishes = Object.fromEntries(finishingPairs.flat().map(([id, name, stat]) =>
    [id, { name, stat, ...effects[stat], image: art + 'garnishes/' + id + '.webp' }]));
  // Keep finishing bonuses and saved recipes from earlier releases readable.
  for (const [id, name, stat] of [
    ['truffle', '트러플 오일', 'attack'], ['dragon', '용의 고추기름', 'sp'], ['herb', '별빛 허브', 'time']
  ]) garnishes[id] = { name, stat, ...effects[stat], image: art + id + '.webp' };
  const emotions = { calm: '기본', focus: '집중', hit: '피격', fever: '피버', low: '빈사' };
  let lastBattle, previousHp, hitUntil = 0, hitTimer;

  function portrait(session) {
    if (!session) return;
    const el = document.getElementById('michelin-portrait');
    const card = document.getElementById('battle-player-card');
    if (!el) return;
    if (lastBattle !== session) { lastBattle = session; previousHp = session.playerHp; hitUntil = 0; }
    if (session.playerHp < previousHp) {
      hitUntil = GameClock.now() + 520;
      GameClock.cancel(hitTimer);
      hitTimer = GameClock.delay(() => { if (lastBattle === session && currentTab === 'battle') portrait(session); }, 530);
    }
    previousHp = session.playerHp;
    const mood = session.playerHp <= .30 * session.playerMaxHp ? 'low'
      : GameClock.now() < hitUntil ? 'hit'
      : session.combo >= RoyalService.fever || session.styleRank === '★★★' ? 'fever' : session.combo >= 2 ? 'focus' : 'calm';
    if (el.dataset.mood !== mood) {
      el.dataset.mood = mood;
      el.alt = '셰프 · ' + emotions[mood];
      el.classList.remove('is-react');
      void el.offsetWidth;
      el.classList.add('is-react');
    }
    if (card) card.dataset.mood = mood;
    const arena = document.getElementById('battle-arena');
    if (arena) {
      arena.dataset.flare = session.styleRank === '★★★' ? 'star' : session.combo >= RoyalService.fever ? 'fever' : '';
    }
  }

  function garnishIds(value) {
    const list = Array.isArray(value) ? value : [value];
    return [...new Set(list.filter(id => typeof id === 'string' && Object.hasOwn(garnishes, id)))].slice(0, 2);
  }

  function plateArt(regionId, value) {
    const ids = garnishIds(value);
    const mask = finishingPairs[regionId].reduce((bits, [id], index) => bits | (ids.includes(id) ? 1 << index : 0), 0);
    return `assets/img/cooking/plates/course-${regionId + 1}-${mask}.webp`;
  }

  function garnishNames(value) {
    return garnishIds(value).map(id => garnishes[id].name);
  }

  function garnishAmount(id, count) {
    return count === 2 ? garnishes[id].amount / 2 : garnishes[id].amount;
  }

  function garnishSummary(value) {
    const ids = garnishIds(value);
    return ids.map(id => {
      const item = garnishes[id];
      const amount = garnishAmount(id, ids.length);
      const effect = item.stat === 'attack' ? `공격력 +${Math.round(amount * 100)}%`
        : item.stat === 'sp' ? `필살기 충전 +${amount}%` : `제한 시간 +${amount}초`;
      return `${item.name} · ${effect}`;
    }).join(' / ');
  }

  const preloaded = new Map();
  function garnishTasks(region) {
    return finishingPairs[region].map(([id]) => () => {
      if (!preloaded.has(id)) preloaded.set(id, GameAssets.image(garnishes[id].image));
      return preloaded.get(id);
    });
  }

  function preloadGarnishes(region) {
    for (const task of garnishTasks(region)) task().decode?.().catch(() => {});
  }

  function chooseGarnish(session, regionId, done) {
    const dialog = document.getElementById('garnish-dialog');
    if (dialog.open) return;
    const panel = dialog.querySelector('[data-options]');
    const preview = dialog.querySelector('[data-garnish-preview]');
    const caption = dialog.querySelector('[data-garnish-caption]');
    const bonus = dialog.querySelector('[data-garnish-bonus]');
    const finish = dialog.querySelector('[data-garnish-finish]');
    const selected = new Set();
    dialog.querySelector('[data-garnish-dish]').textContent = session.recipe.name;
    panel.replaceChildren();
    const buttons = finishingPairs[regionId].map(([id]) => {
      const choice = garnishes[id];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'michelin-choice btn-ghost';
      button.innerHTML = '<img src="' + choice.image + '" alt=""><strong>' + choice.name + '</strong>';
      button.onclick = () => { if (selected.has(id)) selected.delete(id); else selected.add(id); render(); };
      KitchenJournal.dragGarnish(button, preview, () => { selected.add(id); render(); });
      panel.append(button);
      return { id, button };
    });
    function render() {
      const ids = [...selected];
      const name = garnishNames(ids).join(' · ') || '가니쉬 없음';
      preview.src = plateArt(regionId, ids);
      preview.alt = `${session.recipe.name} · ${name}`;
      caption.textContent = name;
      bonus.textContent = garnishSummary(ids) || '기본 플레이팅';
      buttons.forEach(({ id, button }) => button.setAttribute('aria-pressed', String(selected.has(id))));
      finish.textContent = ids.length ? '이대로 완성하기' : '가니쉬 없이 완성하기';
    }
    finish.onclick = () => { session.garnishes = [...selected]; dialog.close(); done(); };
    for (let mask = 0; mask < 4; mask++) {
      const image = new Image();
      image.src = plateArt(regionId, finishingPairs[regionId].filter((_, index) => mask & (1 << index)).map(([id]) => id));
    }
    render();
    dialog.showModal();
  }

  function useGarnish(bonuses) {
    const ids = garnishIds(state.nextGarnish);
    state.nextGarnish = null;
    for (const id of ids) {
      const { stat } = garnishes[id];
      bonuses[stat] = (bonuses[stat] || 0) + garnishAmount(id, ids.length);
    }
    return ids;
  }

  function evolution() {
    const dialog = document.getElementById('spirit-evolution');
    if (dialog.open || document.querySelector('dialog[open]')) return;
    state.evolvedSpirits ??= Array(6).fill(0);
    const reg = REGIONS.find(r => getSpiritStage(r.id) > (state.evolvedSpirits[r.id] || 0));
    if (!reg) return;
    const level = getSpiritStage(reg.id);
    dialog.querySelector('img').src = spiritArt(reg.id);
    dialog.querySelector('strong').textContent = reg.spirit.stages[level];
    dialog.querySelector('p').textContent = reg.spirit.name + ' · 진화 ' + (level + 1) + '단계';
    dialog.addEventListener('close', () => {
      state.evolvedSpirits[reg.id] = level;
      saveState();
      if (['spirits', 'map'].includes(currentTab)) evolution();
    }, { once: true });
    dialog.showModal();
  }

  function saveCard(button, data) {
    button.hidden = !data;
    button.onclick = data ? async () => {
      button.disabled = true;
      try { await exportCard(data); } catch { showToast('인증서 이미지를 저장하지 못했어요.'); }
      finally { button.disabled = false; }
    } : null;
  }

  function loadImage(src) {
    const img = new Image();
    img.src = src;
    return img.decode().then(() => img);
  }

  async function exportCard(data) {
    await document.fonts.ready;
    const [paper, seal, ...plates] = await Promise.all([
      loadImage(art + 'certificate.webp'), loadImage(art + 'stars.webp'),
      ...REGIONS.map(r => loadImage(data.plates?.[r.id] || plateArt(r.id, [])))
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 800;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(paper, 0, 0, 1200, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3b251a';
    const text = (value, y, size) => {
      ctx.font = 'bold ' + size + 'px "Noto Sans KR", sans-serif';
      ctx.fillText(value, 600, y, 920);
    };
    text('이세계 미슐랭 가이드 인증서', 165, 50);
    text(data.title, 232, 33);
    text('최고 ' + data.combo + '콤보  ·  ' + data.time, 290, 25);
    plates.forEach((plate, i) => {
      const x = 195 + i * 135;
      if (data.courses && !data.courses.includes(i)) ctx.globalAlpha = .24;
      ctx.drawImage(plate, x, 332, 126, 126);
      ctx.globalAlpha = 1;
    });
    text(data.quote, 514, 24);
    // Preserve native 400:328 aspect ratio for stars emblem
    const sealW = 200, sealH = Math.round(sealW * (seal.naturalHeight / seal.naturalWidth));
    ctx.drawImage(seal, 600 - sealW / 2, 540, sealW, sealH);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG export failed');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'ISEKAI_MICHELIN_CERTIFICATE.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  return { art, reduce, garnishes, portrait, preloadGarnishes, garnishTasks, chooseGarnish, useGarnish, garnishIds, garnishNames, garnishSummary, plateArt, evolution, saveCard };
})();
