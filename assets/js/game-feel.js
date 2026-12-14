/* ISEKAI MICHELIN v46 — Core Game Feel, Combat Depth & Culinary Polish */

const ScreenTransition = (() => {
  let timer = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function play(kind) {
    if (reduced.matches) return;
    const el = document.getElementById('screen-transition');
    if (!el) return;
    clearTimeout(timer);
    el.className = `transition-fx is-${kind}`;
    void el.offsetWidth;
    el.classList.add('is-active');
    timer = setTimeout(() => {
      el.className = 'hidden';
    }, 420);
  }
  return { play };
})();

// 3. Real-Time Michelin Style Rank (C -> B -> A -> S -> ★★★)
const STYLE_TIERS = [
  { rank: 'C', min: 0, mult: 1.0, label: '견습 칼질', cls: 'rank-c' },
  { rank: 'B', min: 24, mult: 1.05, label: '정갈한 손질', cls: 'rank-b' },
  { rank: 'A', min: 52, mult: 1.12, label: '수셰프의 리듬', cls: 'rank-a' },
  { rank: 'S', min: 88, mult: 1.22, label: '마스터 셰프', cls: 'rank-s' },
  { rank: '★★★', min: 132, mult: 1.35, label: '미슐랭 3스타', cls: 'rank-star' }
];

function getStyleTier(score = 0) {
  let tier = STYLE_TIERS[0];
  for (const t of STYLE_TIERS) {
    if (score >= t.min) tier = t;
  }
  return tier;
}

function addStyleScore(delta) {
  if (!battle) return;
  const prev = getStyleTier(battle.styleScore || 0).rank;
  battle.styleScore = Math.max(0, (battle.styleScore || 0) + delta);
  const next = getStyleTier(battle.styleScore);
  battle.styleRank = next.rank;
  renderStyleRankBadge(next.rank !== prev && delta > 0);
}

function renderStyleRankBadge(pop = false) {
  const el = document.getElementById('battle-rank-badge');
  if (!el || !battle) return;
  const hide = !!activeStage?.isPractice || !!activeStage?.isSRS;
  el.classList.toggle('hidden', hide);
  if (hide) return;
  const tier = getStyleTier(battle.styleScore || 0);
  if (el.dataset.rank !== tier.rank) {
    el.className = `battle-rank-badge ${tier.cls}`;
    el.dataset.rank = tier.rank;
    el.innerHTML = `<img class="rank-grade" src="assets/img/feel/${tier.cls}.webp" alt="${tier.rank}"><span class="rank-sub">${tier.label}</span>`;
  }
  if (pop) {
    el.classList.remove('is-pop');
    void el.offsetWidth;
    el.classList.add('is-pop');
  }
}

// 4. Hidden Synergy Recipes (1 Signature Pair per Region)
const HIDDEN_SYNERGIES = [
  { r: 0, id: 'syn_0', pair: ['broth_slime', 'anchovy_swarm'], name: '황금 감칠맛', desc: '치명타 적중 시 체력 +8 회복', effect: 'vamp' },
  { r: 1, id: 'syn_1', pair: ['pepper_bee_swarm', 'cinnamon_treant'], name: '천년 향신료 조화', desc: '3콤보 정령 협동타 피해 +40%', effect: 'coop' },
  { r: 2, id: 'syn_2', pair: ['scallion_spearman', 'flower_crab_gang'], name: '새벽 항구의 진미', desc: '저스트 슬래시 판정 시간 +0.8초', effect: 'just' },
  { r: 3, id: 'syn_3', pair: ['recipe_wraith', 'flying_cleaver'], name: '비전 칼질의 극의', desc: '보스 결계 타격 시 추가 1겹 파괴', effect: 'pierce' },
  { r: 4, id: 'syn_4', pair: ['charcoal_spirit', 'oven_dragon'], name: '용화 그릴 마스터', desc: '모든 정답 공격에 화상 추가 피해 +12', effect: 'burn' },
  { r: 5, id: 'syn_5', pair: ['silver_platter_guard', 'royal_banquet_mimic'], name: '왕실의 황금 만찬', desc: '보스전 첫 피격 피해 50% 경감', effect: 'royalGuard' }
];

function findHiddenSynergy(regionId, ingredients = []) {
  if (!ingredients || ingredients.length < 2) return null;
  return HIDDEN_SYNERGIES.find(s => s.r === regionId && s.pair.every(k => ingredients.includes(k))) || null;
}

// 5. Boss Phase 2 Awakening Quotes & Cut-in
const BOSS_PHASE2_QUOTES = [
  '사골 골렘: "진정한 육수의 무게를 견뎌 보아라!"',
  '팔각 거미: "팔각의 독향에 정신을 놓지 마라!"',
  '킹크랩 경매왕: "최고가 입찰이다! 집게를 받아라!"',
  '마도서 수석 셰프: "금단의 레시피 페이지를 펼치마!"',
  '화덕 드래곤: "화덕의 온도를 극한까지 끌어올린다!"',
  '왕실 연회장 미믹: "진정한 만찬은 지금부터 시작이다!"'
];

function playBossAwakenCutin(boss) {
  const el = document.getElementById('cutin-boss');
  const nm = document.getElementById('cutin-boss-name');
  if (!el || !nm) return;
  const kicker = el.querySelector('.text-outline-heavy');
  const prevKicker = kicker ? kicker.textContent : '보스 등장';
  el.classList.add('boss-awaken-art');
  if (kicker) kicker.innerHTML = '<img class="feel-phase-wordmark" src="assets/img/feel/phase-two.webp" alt="PHASE 2 · 광폭 각성!">';
  nm.textContent = BOSS_PHASE2_QUOTES[boss.tactic] || `${boss.name} 각성!`;
  BGMPlayer.duck(true, 1150);
  AudioSFX.breakFx();
  el.classList.remove('hidden');
  const band = el.querySelector('.cutin-band');
  if (band) { band.style.animation = 'none'; void band.offsetWidth; band.style.animation = ''; }
  GameClock.delay(() => {
    el.classList.add('hidden');
    el.classList.remove('boss-awaken-art');
    if (kicker) kicker.textContent = prevKicker;
    BGMPlayer.duck(false);
  }, 1050);
}

// 6. Roguelike Mid-Wave Wandering Hearth Blessing Modal
const BLESSING_OPTIONS = [
  {
    id: 'ember_pact', art: 'ember', title: '용광로의 불씨',
    desc: '체력 −15를 바치고 이번 스테이지 공격력 +35%',
    tone: 'crimson',
    apply(b) {
      b.playerHp = Math.max(1, b.playerHp - 15);
      b.blessingAtk = (b.blessingAtk || 0) + 0.35;
      AudioSFX.sizzle();
      SideScroller.saySpirit('화력이 폭발한다! 공격력 +35%!');
    }
  },
  {
    id: 'herb_soup', art: 'potion', title: '따뜻한 허브 수프',
    desc: '즉시 체력 +30 회복 및 독 상태 해제',
    tone: 'emerald',
    apply(b) {
      b.playerHp = Math.min(b.playerMaxHp, b.playerHp + 30);
      b.poisonTurns = 0;
      AudioSFX.heal();
      SideScroller.saySpirit('기운이 펄펄 나네! HP +30!');
    }
  },
  {
    id: 'secret_spice', art: 'fifty', title: '비법 양념 주머니',
    desc: '필살기 게이지 +45% & 다음 정답 피해 +25%',
    tone: 'gold',
    apply(b) {
      b.sp = Math.min(100, b.sp + 45);
      b.nextCorrectBonus = (b.nextCorrectBonus || 0) + 0.25;
      AudioSFX.skillReady();
      SideScroller.saySpirit('비법 양념 장착! 필살기 충전!');
    }
  }
];

function openBlessingModal(onDone) {
  const modal = document.getElementById('modal-blessing');
  const grid = document.getElementById('blessing-choices');
  if (!modal || !grid || !battle) { onDone(); return; }
  battle.locked = true;
  grid.innerHTML = BLESSING_OPTIONS.map(opt => `
    <button type="button" data-blessing-id="${opt.id}" class="blessing-card is-${opt.tone}">
      <img class="blessing-art" src="assets/img/items/${opt.art}.webp" alt="">
      <strong>${opt.title}</strong>
      <span>${opt.desc}</span>
    </button>
  `).join('');
  refreshIcons();
  modal.classList.remove('hidden');
  grid.querySelectorAll('[data-blessing-id]').forEach(btn => {
    btn.onclick = () => {
      const opt = BLESSING_OPTIONS.find(o => o.id === btn.dataset.blessingId);
      modal.classList.add('hidden');
      if (opt && battle) {
        opt.apply(battle);
        updateBattleUI();
        showToast(`떠돌이 화덕의 축복 · ${opt.title} 적용!`);
      }
      onDone();
    };
  });
}

// 7. Michelin Star Stamp Finale Overlay (for Cooking Clear)
function playCookStarFinale(recipe, stars, regionId, onDone) {
  const overlay = document.getElementById('cook-finale-overlay');
  if (!overlay) {
    onDone();
    return;
  }
  document.getElementById('finale-plate-img').src = Michelin.plateArt(regionId, recipe.garnishes);
  document.getElementById('finale-dish-name').textContent = recipe.name;
  const syn = findHiddenSynergy(regionId, recipe.ingredients);
  const synEl = document.getElementById('finale-synergy-tag');
  if (synEl) {
    synEl.textContent = syn ? `★ 히든 시너지 · ${syn.name}` : COOKING_GRADES[recipe.grade].label;
    synEl.classList.toggle('is-synergy', !!syn);
  }
  const starWrap = document.getElementById('finale-stars');
  starWrap.innerHTML = [1, 2, 3].map(n =>
    `<img class="finale-star ${n <= stars ? 'is-earned' : 'is-dim'}" data-star-idx="${n}" src="assets/img/feel/star.webp" alt="">`
  ).join('');
  const action = document.getElementById('finale-action');
  const judge = document.getElementById('finale-judge');
  const tasting = RoyalService.judge(stars, regionId, true);
  judge.innerHTML = tasting;
  judge.hidden = true;
  action.textContent = '뚜껑 열기';
  action.disabled = false;
  overlay.classList.remove('is-opening', 'is-open', 'hidden');
  overlay.classList.add('awaiting-cloche');
  let startY = null, opened = false, finished = false, fallback, autoOpen;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(fallback);
    overlay.classList.add('hidden');
    overlay.classList.remove('is-opening', 'is-open', 'awaiting-cloche');
    action.onclick = null;
    overlay.onpointerdown = overlay.onpointerup = overlay.onpointercancel = null;
    onDone();
  };
  const open = () => {
    if (opened) return;
    opened = true;
    clearTimeout(autoOpen);
    overlay.classList.remove('awaiting-cloche');
    overlay.classList.add('is-opening');
    action.disabled = true;
    const delay = Michelin.reduce.matches ? 0 : 980;
    setTimeout(() => {
      overlay.classList.add('is-open');
      for (const star of starWrap.querySelectorAll('.is-earned')) star.classList.add('is-stamped');
      judge.hidden = false;
      action.textContent = '결과 보기';
      action.disabled = false;
      action.onclick = finish;
      action.focus({preventScroll:true});
      AudioSFX.fanfare();
      fallback = setTimeout(finish, 3200);
    }, delay);
  };
  action.onclick = open;
  overlay.onpointerdown = event => { if (event.isPrimary) startY = event.clientY; };
  overlay.onpointerup = event => {
    if (startY !== null && startY - event.clientY > 30) open();
    startY = null;
  };
  overlay.onpointercancel = () => { startY = null; };
  action.focus({preventScroll:true});
  autoOpen = setTimeout(open, Michelin.reduce.matches ? 0 : 1300);
}
