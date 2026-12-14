/* Study evidence and optional postgame challenges. */
const STUDY_SKILLS = { meaning: '뜻', reading: '읽기', context: '문맥' };
const PLATE_COMMENTS = [
  '왕이 가장 먼저 국물 한 숟갈을 뜨실 것 같아요.',
  '잎을 한입 베어 물면 숲에서 맡았던 허브 향이 되살아나요.',
  '포크로 감아 올린 면에 손으로 밀어낸 결이 보여요.',
  '노릇한 껍질 아래로 비법 소스가 천천히 스며들어요.',
  '한 김 쉬게 한 고기를 자르니 육즙이 접시 위에 고여요.',
  '겹겹의 반죽과 부드러운 크림으로 만찬을 마무리해요.'
];
const ROYAL_MAIN_INGREDIENTS = ['바다 식재료', '향긋한 허브', '손으로 밀어낸 면', '생선과 비법 소스', '두툼한 고기', '겹겹의 반죽과 크림'];

function studySkill(question) {
  if (question?.studySkill) return question.studySkill;
  switch (question?.mode) {
    case 0: case 1: return 'meaning';
    case 3: case 'sent_blank': return 'context';
    case 4: case 5: case 'reading': case 'sent_reading': return 'reading';
    default: return '';
  }
}

function studyStars(id) {
  const evidence = state.learning[id]?.evidence;
  return Object.keys(STUDY_SKILLS).filter(key => evidence?.[key]?.count === 2).length;
}

function updateStudyEvidence(entry, skills, correct, session, now) {
  for (const skill of new Set(skills)) {
    if (!Object.hasOwn(STUDY_SKILLS, skill)) continue;
    entry.evidence ??= {};
    if (!correct) {
      delete entry.evidence[skill];
      continue;
    }
    const prior = entry.evidence[skill];
    if (prior && (prior.session === session || now - prior.at < 10 * MINUTE)) continue;
    entry.evidence[skill] = { count: Math.min(2, (prior?.count || 0) + 1), session, at: now };
  }
}

function renderHarvest(session, combo) {
  const root = document.getElementById('result-harvest');
  const recent = session?.harvest;
  root.hidden = !session;
  if (root.hidden) return;
  for (const [kind, id] of [['learned', 'harvest-new'], ['reviewed', 'harvest-reviewed']]) {
    const names = (recent?.[kind] || []).map(kanjiId => KANJI_BY_ID.get(kanjiId)?.k).filter(Boolean);
    document.getElementById(id).textContent = names.length
      ? `${names.length}자 · ${names.slice(0, 8).join(' ')}${names.length > 8 ? ' …' : ''}` : '0자';
  }
  document.getElementById('harvest-combo-row').hidden = combo == null;
  document.getElementById('harvest-combo').textContent = `${combo || 0} 콤보`;
}

function openExplorationLog(regionId = null) {
  const dialog = document.getElementById('exploration-log');
  const subtitle = document.getElementById('exploration-focus');
  const region = regionId == null ? null : REGIONS[regionId];
  subtitle.hidden = !!region;
  subtitle.textContent = `보스 격파 ${REGIONS.filter(({ id }) => isCourseCompleted(id)).length}/6 · 요리 완성 ${REGIONS.filter(({ id }) => getPreparedRecipe(id)).length}/6`;
  document.getElementById('exploration-list').innerHTML = (region ? [region] : REGIONS).map(item => {
    const previous = REGIONS[item.id - 1];
    const unlocked = isRegionUnlocked(item.id);
    const ready = getPreparedRecipe(item.id);
    const defeated = isCourseCompleted(item.id);
    const status = !unlocked ? `${previous.id + 1}코스 보스 ${previous.bossName} 격파 후 개방`
      : [defeated ? '보스 격파' : '보스 대기', ready ? '요리 완성' : '요리 미완성'].join(' · ');
    return `<li><strong>${item.name}</strong><span>${status}</span><small>${item.radical} ${item.radicalName} · ${item.dish}</small></li>`;
  }).join('');
  WorldKitchen.renderExploration(regionId);
  if (!dialog.open) dialog.showModal();
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
function challengeWeek(now = Date.now()) {
  const koreaMondayAnchor = Date.UTC(1970, 0, 4, 15);
  return Math.floor((now - koreaMondayAnchor) / WEEK_MS);
}

function weeklyQueue(week) {
  let seed = (week ^ 0x9876ab) >>> 0;
  const queue = [...KANJI_DATA];
  for (let index = queue.length - 1; index > 0; index--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const other = seed % (index + 1);
    [queue[index], queue[other]] = [queue[other], queue[index]];
  }
  return queue;
}

function specialOrder(wave) {
  if (wave >= 6) return { time: 3, order: '왕실 오더' };
  return wave >= 3 ? { time: 2, order: '스페셜 오더' } : null;
}

function updateWeeklyResult(week, waves) {
  const weekly = state.weeklyChallenge;
  if (weekly.week != null && week < weekly.week) return false;
  if (weekly.week !== week) {
    weekly.week = week;
    weekly.best = 0;
  }
  const record = waves > weekly.best;
  weekly.best = Math.max(weekly.best, waves);
  if (waves >= 3 && weekly.lastQualified !== week) {
    weekly.streak = weekly.lastQualified === week - 1 ? weekly.streak + 1 : 1;
    weekly.lastQualified = week;
  }
  return record;
}

function formatTrialTime(ms) {
  return `${(ms / 1000).toFixed(1)}초`;
}

function openChallengeBoard() {
  if (!state.seenEnding) {
    if (state.debugUnlockAll) startDinnerRush();
    return;
  }
  const dialog = document.getElementById('challenge-board');
  const resume = !!state.rushCheckpoint;
  document.getElementById('challenge-rush').textContent = resume ? '저장한 러시 이어 하기' : '일반 러시 시작';
  document.getElementById('challenge-weekly').disabled = resume;
  document.getElementById('challenge-order').disabled = resume;
  const weekly = state.weeklyChallenge;
  const week = challengeWeek();
  document.getElementById('challenge-week-status').textContent =
    `이번 주 최고 ${weekly.week === week ? weekly.best : 0}W · ${weekly.lastQualified >= week - 1 ? weekly.streak : 0}주 연속 · 월요일 00:00 갱신`;
  const bosses = document.getElementById('challenge-boss');
  bosses.replaceChildren(...REGIONS.filter(({ id }) => isCourseCompleted(id)).map(region => {
    const record = state.trialRecords[region.id];
    return new Option(`${region.bossName}${record ? ` · ${formatTrialTime(record)}` : ''}`, region.id);
  }));
  document.getElementById('challenge-trial').disabled = !bosses.options.length;
  dialog.showModal();
}

function startBossTrial(regionId) {
  if (!state.seenEnding || !REGIONS[regionId] || !isCourseCompleted(regionId)) return;
  const stage = getStageSpec(regionId, 3);
  activeStage = {
    regionId, stageIdx: 3, title: `${REGIONS[regionId].bossName} 타임어택`, stageMode: 'bossTrial',
    kanjiList: stage.kanjiList, isBoss: true, isTrial: true
  };
  startBattle();
}

const INTENT_ICONS = { fortify: 'shield', charge: 'swords', flee: 'footprints', mend: 'heart-pulse', weak: 'target', haste: 'timer' };

function intentIcon(type) {
  const name = INTENT_ICONS[type];
  return name ? `<i data-lucide="${name}" aria-hidden="true"></i>` : '';
}

function renderEffectChips() {
  const root = document.getElementById('player-effect-chips');
  const chips = [];
  if (battle.poisonTurns) chips.push(['poison', 'droplet', `독 ${battle.poisonTurns}턴`]);
  if (battle.shieldReady) chips.push(['shield', 'shield', '방어막']);
  if (battle.nextCorrectBonus) chips.push(['boost', 'flame', `다음 공격 +${Math.round(battle.nextCorrectBonus * 100)}%`]);
  const order = activeStage.specialOrder && specialOrder(battle.dinnerWave);
  if (order) chips.push(['order', 'timer', `오더 −${order.time}초`]);
  const key = JSON.stringify(chips);
  if (root.dataset.effects === key) return;
  root.dataset.effects = key;
  root.hidden = !chips.length;
  root.innerHTML = chips.map(([style, icon, label]) =>
    `<span data-effect="${style}"><i data-lucide="${icon}" aria-hidden="true"></i>${label}</span>`).join('');
}

function updateTrialClock() {
  if (battle.trialStart == null) return;
  document.getElementById('battle-wave-label').textContent = formatTrialTime(GameClock.now() - battle.trialStart);
}
