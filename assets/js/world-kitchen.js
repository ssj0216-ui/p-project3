/* Resident reviews, travelling diners and the radical kitchen. */
const WorldKitchen = (() => {
  const ORDER_LIMIT = 5000;
  const REVIEW_LIMIT = 24;
  const GUESTS = {
    elf: {
      name: '은잎 엘프 평론가', title: '은잎의 한 수', gold: 70,
      order: '향은 합격이군요. 이제 주문표 세 줄을 정확히 읽어 주시겠어요?',
      passed: '흠잡을 데가 없군요. 제 평론에 이 문장을 쓰는 건 오랜만이에요.',
      missed: '한 글자에도 맛이 달라지지요. 다음 방문을 기대하겠어요.'
    },
    dragon: {
      name: '배고픈 꼬마 드래곤', title: '용의 단골 셰프', gold: 85,
      order: '한자 세 개 읽으면 먹는 거지? 그동안 냄비 안 태우고 기다릴게!',
      passed: '접시까지 씹을 뻔했어! 다음에도 내 자리는 비워 둬.',
      missed: '미안, 배고파서 주문표 모서리를 살짝 태웠어. 다음에 또 올게!'
    }
  };
  const REVIEWERS = [
    ['육수 계곡 낚시꾼', '국물은 순한데 멸치 한자는 맵더라고. 그래도 바닥까지 싹 비웠소.', '입에선 바다가 느껴졌고, 마지막 한자는 그 바다만큼 깊었소.', '내일 낚시가 걱정이오. 이 냄새에 멸치들이 죄다 주방으로 몰려오겠소.'],
    ['향신료 숲 약초상', '내가 팔던 허브인데 이렇게 맛있는 줄은 몰랐네. 매운 한자도 팔아 볼까?', '고추는 뺐다더니 한자에서 매운맛이 올라왔어.', '샐러드를 먹자 우리 숲에서 새벽에 나던 향이 났어. 이건 두 접시 포장이야.'],
    ['새벽 시장 게 경매인', '면은 한 번에 넘어갔는데 경매장 한자는 세 번 불러 봤소.', '면이 얇아서 좋았소. 한자도 그렇게 얇게 썰어 주면 안 되겠소?', '게들에게는 비밀인데, 오늘 경매 최고가는 이 파스타에 부르겠소.'],
    ['고서 주방 사서', '생선은 다 먹었지만, 소스 레시피는 대출 연장 신청합니다.', '생선 껍질이 바삭해서 옆자리 손님이 정숙 팻말을 들었어요.', '레시피 책에 손님 평을 쓰면 안 되지만, 이 접시에 한해 예외로 하겠어요.'],
    ['화덕 용광로 대장장이', '겉은 잘 구웠고, 매운 한자에 한 번 더 달궈졌네.', '우리 화덕에선 쇠만 굽는데, 오늘부터 고기도 슬쩍 올려 보려고.', '화덕 온도는 내가 맞췄지만 이 육즙은 당신 솜씨야.'],
    ['왕성 진상 가도 문지기', '크림은 가벼운데 마지막 한자가 갑옷보다 무거웠소.', '디저트 검문을 두 번 했소. 한 조각은 엄연히 재검사용이오.', '수상할 정도로 맛있어서 접시는 통과시키고 셰프는 다음 만찬에 출석시키겠소.']
  ];
  const LAB_DISHES = [
    ['달빛 멸치 다싯국', '육수를 한 번 더 걸러 달빛처럼 맑게 낸 국물.'],
    ['반딧불 고사리 샐러드', '그늘에서 자란 어린 잎에 금귤 향을 더한 한 접시.'],
    ['저녁 노을 조개 파스타', '앰버빛 면에 향이 진한 작은 조개를 곁들인 파스타.'],
    ['자주 매화 소스 생선', '자두와 매화 향을 오래 졸인 소스에 담은 생선.'],
    ['불씨 후추 스테이크', '숯불에 익힌 고기 위에 불씨 고추를 올린 접시.'],
    ['별유리 밀푀유', '보랏빛 설탕 유리와 산딸기 크림으로 채운 디저트.']
  ];
  const $ = id => document.getElementById(id);
  const defaultState = () => ({ affinity: {}, reviews: [], dryClears: 0, pending: null, titles: [], discoveries: [] });
  const validRegion = region => Number.isInteger(region) && region >= 0 && region < REVIEWERS.length;
  const validGuest = id => Object.hasOwn(GUESTS, id);
  const newestTitle = world => GUESTS[world?.titles?.[world.titles.length - 1]]?.title || '';

  function normalize(saved) {
    const validPuzzle = new Set(FUSION_PUZZLES.map(puzzle => puzzle.ans));
    const pending = saved?.pending;
    const ids = Array.isArray(pending?.ids)
      ? [...new Set(pending.ids)].filter(id => KANJI_BY_ID.get(id)?.r === pending.region) : [];
    return {
      affinity: Object.fromEntries(Object.keys(GUESTS).map(id => {
        const old = saved?.affinity?.[id];
        const visits = Number.isSafeInteger(old?.visits) ? Math.max(0, Math.min(5, old.visits)) :
          Number(Array.isArray(saved?.titles) && saved.titles.includes(id));
        return [id, { visits, prizes:[3,5].filter(tier => Array.isArray(old?.prizes) && old.prizes.includes(tier)) }];
      })),
      reviews: Array.isArray(saved?.reviews) ? saved.reviews.filter(entry =>
        validRegion(entry?.region) && [3, 4, 5].includes(entry.rating) &&
        COURSE_RECIPES[entry.region].some(recipe => recipe.id === entry.recipe)).slice(0, REVIEW_LIMIT) : [],
      dryClears: Number.isSafeInteger(saved?.dryClears) ? Math.min(3, Math.max(0, saved.dryClears)) : 0,
      pending: validGuest(pending?.guest) && validRegion(pending?.region) && ids.length === 3
        ? { guest: pending.guest, region: pending.region, ids } : null,
      titles: Array.isArray(saved?.titles) ? [...new Set(saved.titles.filter(validGuest))] : [],
      discoveries: Array.isArray(saved?.discoveries)
        ? [...new Set(saved.discoveries.filter(glyph => validPuzzle.has(glyph)))] : []
    };
  }

  function recordReview(world, region, stars, recipe) {
    const rating = Math.min(5, Math.max(3, stars + 2 - Number(stars === 3 && recipe.grade !== 'perfect')));
    const previous = world.reviews.find(entry => entry.region === region);
    const review = { region, rating, recipe: recipe.id, resident: previous?.resident === region ? null : region };
    world.reviews = [review, ...world.reviews].slice(0, REVIEW_LIMIT);
    return review;
  }

  function offerAfterClear(world, region, kanjiList, random = Math.random) {
    if (world.pending) return null;
    const ids = shuffleArray([...new Set(kanjiList.filter(k => k.r === region).map(k => k.id))]).slice(0, 3);
    if (ids.length < 3) return null;
    if (world.dryClears < 3 && random() >= .25) {
      world.dryClears++;
      return null;
    }
    const guest = random() < .5 ? 'elf' : 'dragon';
    world.dryClears = 0;
    world.pending = { guest, region, ids };
    return world.pending;
  }

  const guestHint = {
    elf:'은잎의 조언 · 향신료 숲에서는 후추 꽃가루와 계피 껍질을 함께 준비해 보세요.',
    dragon:'꼬마 용의 비밀 · 참숯 소금과 용화 육즙을 한 팬에 올려 봐!'
  };
  function guestAffinity(world, id) {
    const records = world.affinity ||= {};
    return records[id] ||= {visits:0,prizes:[]};
  }
  const guestRegularTitle = id => id === 'elf' ? '은잎이 인정한 주방' : '꼬마 용의 단골집';
  function rewardGuest(world, id) {
    const guest = GUESTS[id], record = guestAffinity(world,id);
    const first = !world.titles.includes(id);
    if (first) world.titles.push(id);
    const bonuses = [3,5].filter(tier => record.visits >= tier && !record.prizes.includes(tier));
    record.prizes.push(...bonuses);
    return { gold: guest.gold + (bonuses.includes(5) ? 120 : 0),
      title: bonuses.includes(5) ? guestRegularTitle(id) : first ? guest.title : '',
      hint: bonuses.includes(3) ? guestHint[id] : '' };
  }

  function earnedGuestTitles(world) {
    return Object.keys(GUESTS).flatMap(id => [
      world.titles.includes(id) && GUESTS[id].title,
      guestAffinity(world, id).prizes.includes(5) && guestRegularTitle(id)
    ].filter(Boolean));
  }
  function guestTitleList(world) {
    return Object.keys(GUESTS).flatMap(id => {
      const guest = GUESTS[id], affinity = guestAffinity(world,id);
      const titles = [world.titles.includes(id) && guest.title, affinity.prizes.includes(5) && guestRegularTitle(id)].filter(Boolean);
      const persistentHint = affinity.prizes.includes(3) ? '<p>' + guestHint[id] + '</p>' : '';
      if (!affinity.visits && !titles.length) return [];
      return [`<div class="tool-achievement lux-card world-earned-title"><div class="tool-entry-copy"><strong>${guest.name}</strong><p>단골 ${affinity.visits}/5 ${titles.join(' · ')}</p>${persistentHint}</div></div>`];
    }).join('');
  }

  function reviewCard(review) {
    const guest = review.resident === review.region ? KitchenJournal.residents[review.region] : null;
    const [reviewer, ...quotes] = guest || REVIEWERS[review.region];
    const recipe = COURSE_RECIPES[review.region].find(item => item.id === review.recipe);
    return `<article class="resident-review">
      <div><strong>${recipe.name}</strong><span class="resident-stars" aria-label="별 5개 중 ${review.rating}개">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span></div>
      <blockquote>“${quotes[review.rating - 3]}”</blockquote>
      <cite>${guest ? KitchenJournal.portrait(review.region) : ''} — ${reviewer}</cite>
    </article>`;
  }

  function renderResult(review, offer) {
    const panel = $('result-world-kitchen');
    panel.hidden = !review && !offer;
    $('result-resident-review').innerHTML = review ? reviewCard(review) : '';
    const button = $('btn-result-guest');
    button.hidden = !offer;
    button.textContent = offer ? `${GUESTS[offer.guest].name}의 돌발 주문` : '';
  }

  function renderExploration(region) {
    const rumor = $('explore-rumor');
    rumor.hidden = !validRegion(region);
    if (!rumor.hidden) RoyalService.resident(region,rumor);
    const reviews = state.worldKitchen.reviews.filter(review => region == null || region === review.region);
    $('resident-review-list').innerHTML = reviews.length ? reviews.map(reviewCard).join('')
      : '<p>코스 요리를 완성하고 보스를 격파하면 주민의 한 줄 평이 남아요.</p>';
    const button = $('btn-log-guest');
    button.hidden = !state.worldKitchen.pending;
    button.textContent = state.worldKitchen.pending ? `${GUESTS[state.worldKitchen.pending.guest].name}의 초대` : '';
  }

  let order = null;
  function guestIntro(trigger) {
    const pending = state.worldKitchen.pending;
    if (!pending || order) return;
    const guest = GUESTS[pending.guest];
    order = { pending, guest, trigger, phase: 'intro', timer: null, transition: null, index: 0, questions: [] };
    $('guest-title').textContent = guest.name;
    $('guest-portrait').src = `assets/img/world-kitchen/${pending.guest}.webp`;
    const affinity = guestAffinity(state.worldKitchen,pending.guest);
    $('guest-line').textContent = affinity.visits >= 4
      ? pending.guest === 'elf' ? '평론 수첩은 두고 왔어요. 오늘은 늘 앉던 자리에 부탁해요.' : '내 자리 비워 뒀지? 꼬리까지 쏙 들어가는 그 자리!'
      : affinity.visits >= 2 ? pending.guest === 'elf' ? '지난번 접시의 여운이 아직 남아 있네요. 오늘은 어떨까요?' : '킁킁! 저쪽 산에서도 냄새가 났단 말이야!'
      : guest.order;
    $('guest-explanation').textContent = `이 지역 한자 3문제 · 문제당 5초 · 첫 성공 칭호 「${guest.title}」 · 성공 보상 ${guest.gold} G · 단골 ${affinity.visits}/5`;
    $('guest-seconds').textContent = '';
    $('guest-feedback').textContent = '';
    $('guest-quiz').hidden = true;
    $('guest-intro-actions').hidden = false;
    $('guest-done').hidden = true;
    $('guest-close').textContent = '나중에';
    $('guest-dialog').showModal();
  }

  function startOrder() {
    if (order?.phase !== 'intro' || state.worldKitchen.pending !== order.pending ||
        saveAccess === 'blocked' || unreadableSave) return;
    const { ids } = order.pending;
    order.questions = ids.map((id, index) => {
      const kanji = KANJI_BY_ID.get(id);
      if (index === 1) {
        const example = exampleWordFor(kanji);
        const q = makeReadingQuestion(kanji, example.word, example.reading);
        return { stem: example.word, instruction: '이 단어의 읽기는?', choices: q.choices, lang: 'ja' };
      }
      const alternatives = [...new Set(shuffleArray(KANJI_DATA.filter(entry => entry.r === kanji.r).map(entry => entry.m)))]
        .filter(meaning => meaning !== kanji.m).slice(0, 3);
      const choices = shuffleArray([kanji.m, ...alternatives]).map(label => ({ label, correct: label === kanji.m }));
      return { stem: kanji.k, instruction: '이 한자의 뜻과 음은?', choices, lang: 'ko' };
    });
    // Consume the invitation once the timed order starts. The main stage reward is already saved.
    const affinity = guestAffinity(state.worldKitchen,order.pending.guest);
    affinity.visits = Math.min(5, affinity.visits + 1);
    state.worldKitchen.pending = null;
    saveState();
    if (saveAccess === 'blocked') return;
    $('btn-result-guest').hidden = true;
    if (!$('result-resident-review').childElementCount) $('result-world-kitchen').hidden = true;
    $('btn-log-guest').hidden = true;
    Lobby.refresh();
    $('guest-quiz').hidden = false;
    $('guest-intro-actions').hidden = true;
    $('guest-line').textContent = '';
    $('guest-explanation').textContent = '';
    $('guest-close').textContent = '포기';
    showGuestQuestion();
  }

  function showGuestQuestion() {
    const round = order;
    const question = round.questions[round.index];
    round.phase = 'question';
    round.deadline = performance.now() + ORDER_LIMIT;
    $('guest-feedback').textContent = '';
    $('guest-count').textContent = `주문 ${round.index + 1} / ${round.questions.length}`;
    $('guest-instruction').textContent = question.instruction;
    $('guest-question').textContent = question.stem;
    $('guest-answers').innerHTML = question.choices.map((choice, index) => `<button type="button" class="quiz-option" data-order-choice="${index}" lang="${question.lang}">${choice.label}</button>`).join('');
    $('guest-question').focus({ preventScroll: true });
    const tick = () => {
      if (order !== round || round.phase !== 'question') return;
      const remaining = Math.max(0, round.deadline - performance.now());
      const seconds = (remaining / 1000).toFixed(1);
      $('guest-timer').value = remaining;
      $('guest-seconds').textContent = `${seconds}초`;
      if (!remaining) resolveGuestAnswer(-1);
    };
    round.timer = setInterval(tick, 70);
    tick();
  }

  function resolveGuestAnswer(index) {
    if (order?.phase !== 'question') return;
    const round = order;
    round.phase = 'feedback';
    clearInterval(round.timer);
    const question = round.questions[round.index];
    const timedOut = index < 0 || performance.now() >= round.deadline;
    const correct = !timedOut && question.choices[index]?.correct;
    const answer = question.choices.find(choice => choice.correct).label;
    $('guest-answers').querySelectorAll('button').forEach((button, i) => {
      button.disabled = true;
      if (question.choices[i].correct) button.dataset.result = 'correct';
      else if (index === i && !timedOut) button.dataset.result = 'wrong';
    });
    if (!correct) {
      if (timedOut) {
        $('guest-timer').value = 0;
        $('guest-seconds').textContent = '0.0초';
      }
      finishOrder(false, `${timedOut ? '시간 초과' : '오답'} · 정답 ${answer}`);
      return;
    }
    AudioSFX.click();
    $('guest-feedback').textContent = `정답 · ${answer}`;
    if (round.index === round.questions.length - 1) { finishOrder(true, $('guest-feedback').textContent); return; }
    round.transition = setTimeout(() => {
      if (order !== round || !$('guest-dialog').open) return;
      round.index++;
      showGuestQuestion();
    }, 450);
  }

  function finishOrder(success, feedback) {
    order.phase = 'done';
    const { guest, pending } = order;
    if (success && saveAccess !== 'blocked' && !unreadableSave) {
      const reward = rewardGuest(state.worldKitchen, pending.guest);
      state.gold += reward.gold;
      saveState();
      updateHUD();
      AudioSFX.win();
      $('guest-explanation').textContent = `+${reward.gold} G${reward.title ? ` · 새 칭호 「${reward.title}」` : ''}${reward.hint ? ' · ' + reward.hint : ''}`;
    } else {
      AudioSFX.hurt();
      $('guest-explanation').textContent = `성공 ${order.index} / ${order.questions.length}`;
    }
    $('guest-line').textContent = success ? guest.passed : guest.missed;
    $('guest-feedback').textContent = feedback;
    $('guest-close').textContent = '닫기';
    $('guest-done').hidden = false;
    $('guest-done').focus({ preventScroll: true });
  }

  let lab = null;
  let drag = null;
  let ignoreClick = null;

  function partsFor(puzzle) {
    return [puzzle.a, puzzle.b];
  }

  function firstLabRecipe(region, discoveries) {
    return FUSION_PUZZLES.some(puzzle => puzzle.r === region && discoveries.includes(puzzle.ans));
  }

  function labDeck(puzzle, puzzles) {
    const parts = partsFor(puzzle);
    const extras = [...new Set(puzzles.flatMap(partsFor))].filter(glyph => !parts.includes(glyph));
    return shuffleArray([...parts, ...shuffleArray(extras).slice(0, 4)]);
  }

  function openLab() {
    if (currentTab !== 'lobby') return;
    AudioSFX.click();
    renderRecipePicker();
    $('fusion-lab').showModal();
  }
  function labComplete(region) {
    return FUSION_PUZZLES.filter(p => p.r === region).every(p => state.worldKitchen.discoveries.includes(p.ans));
  }
  function renderRecipePicker() {
    $('lab-picker').hidden = false;
    $('lab-workbench').hidden = true;
    $('lab-recipes').innerHTML = REGIONS.map(region => {
      const unlocked = state.debugUnlockAll || !region.id || isCourseCompleted(region.id - 1) || labComplete(region.id - 1);
      const puzzles = FUSION_PUZZLES.filter(p => p.r === region.id);
      const count = puzzles.filter(p => state.worldKitchen.discoveries.includes(p.ans)).length;
      const found = firstLabRecipe(region.id, state.worldKitchen.discoveries);
      const artwork = found ? `assets/img/world-kitchen/dish-${region.id}.webp` : `assets/img/cooking/locked-course-${region.id}.webp`;
      return `<button type="button" data-research="${region.id}" ${unlocked?'':'disabled'}><img src="${artwork}" alt=""><span><small>${region.name}</small><strong>${found ? LAB_DISHES[region.id][0] : region.course.split(' · ').pop()+' 연구'}</strong><em>${unlocked ? (count === puzzles.length ? '완료 · 다시 풀기' : '조합 '+count+' / '+puzzles.length) : '이전 연구 완료 또는 보스 격파'}</em></span></button>`;
    }).join('');
  }

  function startLabRegion(region) {
    $('lab-picker').hidden = true;
    $('lab-workbench').hidden = false;
    $('lab-region-name').textContent = REGIONS[region].name;
    const puzzles = FUSION_PUZZLES.filter(puzzle => puzzle.r === region);
    lab = { region, puzzles, remaining: puzzles.filter(p => !state.worldKitchen.discoveries.includes(p.ans)) };
    if (!lab.remaining.length) lab.remaining = [...puzzles];
    const unseen = puzzles.findIndex(puzzle => !state.worldKitchen.discoveries.includes(puzzle.ans));
    loadLabPuzzle(Math.max(0, unseen));
  }

  function loadLabPuzzle(index) {
    const puzzle = lab.puzzles[index];
    Object.assign(lab, { index, puzzle, deck: labDeck(puzzle, lab.puzzles), selected: [], solved: false });
    $('lab-clue').textContent = puzzle.clue;
    $('lab-result').hidden = true;
    $('lab-feedback').textContent = '재료 두 장을 냄비에 끌어 넣거나 눌러 담으세요.';
    $('lab-deck').innerHTML = lab.deck.map((glyph, slot) =>
      `<button type="button" data-lab-card="${slot}" class="lab-card" aria-pressed="false" aria-label="${glyph} 재료" lang="ja">${glyph}</button>`).join('');
    $('lab-pot').dataset.state = '';
    renderLabCollection();
    syncLabSelection();
  }

  function labPairMatches(parts, chosen) {
    return parts.length === chosen.length && [...parts].sort().join('|') === [...chosen].sort().join('|');
  }

  function selectLabCard(slot, dropped) {
    if (!lab || lab.solved || !Number.isInteger(slot) || !lab.deck[slot]) return;
    const index = lab.selected.indexOf(slot);
    if (index >= 0) {
      if (!dropped) lab.selected.splice(index, 1);
    } else {
      if (lab.selected.length === 2) lab.selected.shift();
      lab.selected.push(slot);
    }
    $('lab-pot').dataset.state = '';
    $('lab-feedback').textContent = lab.selected.length === 2 ? '두 재료를 끓여 한자를 만나 보세요.' : '재료 두 장을 냄비에 넣으세요.';
    AudioSFX.click();
    syncLabSelection();
  }

  function syncLabSelection() {
    $('lab-deck').hidden = lab.solved;
    $('lab-deck').querySelectorAll('button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(lab.selected.includes(i)));
      button.disabled = lab.solved;
    });
    $('lab-pot-slots').textContent = lab.selected.length ? lab.selected.map(index => lab.deck[index]).join(' ＋ ') : '＋';
    $('lab-mix').disabled = lab.selected.length !== 2 || lab.solved;
    $('lab-mix').hidden = lab.solved;
    $('lab-next').hidden = !lab.solved;
    $('lab-hint').hidden = lab.solved;
    $('lab-clear').hidden = lab.solved;
    $('lab-clear').disabled = !lab.selected.length;
  }

  function renderLabCollection() {
    const { discoveries } = state.worldKitchen;
    const found = lab.puzzles.filter(puzzle => discoveries.includes(puzzle.ans)).length;
    $('lab-progress').textContent = `이 지역 ${found} / ${lab.puzzles.length}자 · 전체 ${discoveries.length} / ${FUSION_PUZZLES.length}자`;
    $('lab-stamps').replaceChildren(...lab.puzzles.map(puzzle => {
      const stamp = document.createElement('span');
      const known = discoveries.includes(puzzle.ans);
      stamp.lang = 'ja';
      stamp.textContent = known ? puzzle.ans : '·';
      if (known) stamp.className = 'collected';
      if (puzzle === lab.puzzle) stamp.setAttribute('aria-current','step');
      return stamp;
    }));
    $('lab-collection').innerHTML = LAB_DISHES.map(([name], region) => {
      const ready = firstLabRecipe(region, discoveries);
      const art = ready ? `assets/img/world-kitchen/dish-${region}.webp` : `assets/img/cooking/locked-course-${region}.webp`;
      return `<li data-unlocked="${ready}"><img src="${art}" alt="" width="100" height="80"><span>${ready ? name : `${region + 1}코스 · 미발견`}</span></li>`;
    }).join('');
  }

  function mixLab() {
    if (lab?.solved || lab?.selected.length !== 2) return;
    const puzzle = lab.puzzle;
    const parts = partsFor(puzzle);
    if (!labPairMatches(parts, lab.selected.map(index => lab.deck[index]))) {
      $('lab-pot').dataset.state = 'miss';
      $('lab-feedback').textContent = '이 조합은 목표 한자가 아니에요. 재료를 누르면 빼거나 바꿀 수 있어요.';
      AudioSFX.hurt();
      return;
    }
    const discoveries = state.worldKitchen.discoveries;
    const firstDish = !firstLabRecipe(lab.region, discoveries);
    const firstGlyph = !discoveries.includes(puzzle.ans);
    const canRecord = saveAccess !== 'blocked' && !unreadableSave;
    if (firstGlyph && canRecord) {
      discoveries.push(puzzle.ans);
      saveState();
    }
    lab.solved = true;
    lab.remaining = lab.remaining.filter(item => item !== puzzle);
    const complete = !lab.remaining.length;
    const nextRegion = REGIONS[lab.region + 1];
    $('lab-next').textContent = !complete ? '다음 조합'
      : nextRegion && labComplete(lab.region) && !labComplete(nextRegion.id) ? '다음 연구 · ' + nextRegion.name : '연구 목록으로';
    const kanji = KANJI_DATA.find(item => item.k === puzzle.ans);
    const example = exampleWordFor(kanji);
    $('lab-pot').dataset.state = 'success';
    $('lab-glyph').textContent = `${parts.join(' ＋ ')} → ${kanji.k}`;
    $('lab-reading').textContent = `${kanji.m} · ${example.word}（${example.reading}） · ${example.meaning}`;
    const [name, description] = LAB_DISHES[lab.region];
    $('lab-dish-art').src = `assets/img/world-kitchen/dish-${lab.region}.webp`;
    $('lab-dish-name').textContent = firstDish && canRecord ? `히든 요리 발견 · ${name}` : name;
    $('lab-dish-copy').textContent = description;
    $('lab-feedback').textContent = firstGlyph && canRecord ? '새 한자를 연구 기록에 남겼어요!' : '조합 성공!';
    if (complete) $('lab-feedback').textContent = REGIONS[lab.region].name + ' 연구 완료 · ' + lab.puzzles.length + '자' + (canRecord ? '' : ' (저장 불가)');
    $('lab-result').hidden = false;
    renderLabCollection();
    syncLabSelection();
    $('lab-next').focus({ preventScroll: true });
    AudioSFX.win();
  }

  function startDrag(event) {
    const card = event.target.closest('[data-lab-card]');
    if (!card || card.disabled || event.button !== 0 || drag) return;
    drag = { card, id: event.pointerId, slot: Number(card.dataset.labCard), x: event.clientX, y: event.clientY, moved: false };
    card.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 9) return;
    drag.moved = true;
    const ghost = $('lab-ghost');
    ghost.textContent = drag.card.textContent;
    ghost.style.setProperty('--drag-x', `${event.clientX}px`);
    ghost.style.setProperty('--drag-y', `${event.clientY}px`);
    ghost.hidden = false;
    const pot = $('lab-pot');
    pot.toggleAttribute('data-over', pointerInPot(event));
  }

  function pointerInPot(event) {
    const box = $('lab-pot').getBoundingClientRect();
    return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
  }

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const ended = drag;
    drag = null;
    $('lab-ghost').hidden = true;
    $('lab-pot').removeAttribute('data-over');
    if (!ended.moved) return;
    ignoreClick = { card: ended.card, until: performance.now() + 400 };
    if (event?.type === 'pointerup' && pointerInPot(event)) selectLabCard(ended.slot, true);
  }

  function init() {
    const dialog = $('guest-dialog');
    for (const id of ['btn-log-guest', 'btn-result-guest']) $(id).onclick = event => guestIntro(event.currentTarget);
    $('guest-start').onclick = startOrder;
    $('guest-answers').onclick = event => {
      const button = event.target.closest('[data-order-choice]');
      if (button) resolveGuestAnswer(Number(button.dataset.orderChoice));
    };
    dialog.addEventListener('keydown', event => {
      if (!event.repeat && /^[1-4]$/.test(event.key) && order?.phase === 'question') {
        event.preventDefault();
        event.stopPropagation();
        resolveGuestAnswer(Number(event.key) - 1);
      }
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      clearInterval(order?.timer);
      clearTimeout(order?.transition);
      const trigger = order?.trigger;
      order = null;
      if (trigger?.isConnected && !trigger.hidden) trigger.focus({ preventScroll: true });
      else if ($('exploration-log').open) $('exploration-log').querySelector('button').focus({ preventScroll: true });
      else if (!$('modal-result').classList.contains('hidden')) $('result-title').focus({ preventScroll: true });
      else if (currentTab === 'lobby') $('lobby-orders').focus({ preventScroll: true });
    });

    document.querySelectorAll('[data-open-fusion-lab]').forEach(button => { button.onclick = openLab; });
    $('lab-recipes').onclick = event => {
      const button = event.target.closest('[data-research]');
      if (!button || button.disabled) return;
      startLabRegion(Number(button.dataset.research));
      $('lab-clue').focus({preventScroll:true});
    };
    $('lab-change').onclick = () => {
      renderRecipePicker();
      $('lab-recipes').querySelector('[data-research="'+lab.region+'"]').focus();
    };
    $('lab-mix').onclick = mixLab;
    $('lab-next').onclick = () => {
      if (!lab?.solved) return;
      if (lab.remaining.length) loadLabPuzzle(lab.puzzles.indexOf(lab.remaining[0]));
      else if (REGIONS[lab.region + 1] && labComplete(lab.region) && !labComplete(lab.region + 1)) startLabRegion(lab.region + 1);
      else { $('lab-change').click(); return; }
      $('fusion-lab').scrollTop = 0;
      $('lab-clue').focus({ preventScroll: true });
    };
    $('lab-hint').onclick = () => {
      $('lab-feedback').textContent = `힌트 · 필요한 재료 중 하나는 ${lab.puzzle.a}예요.`;
    };
    $('lab-clear').onclick = () => {
      lab.selected = [];
      $('lab-pot').dataset.state = '';
      $('lab-feedback').textContent = '냄비를 비웠어요. 재료를 다시 고르세요.';
      syncLabSelection();
    };
    const deck = $('lab-deck');
    deck.onclick = event => {
      const card = event.target.closest('[data-lab-card]');
      if (!card) return;
      if (ignoreClick?.card === card && performance.now() < ignoreClick.until) { ignoreClick = null; return; }
      selectLabCard(Number(card.dataset.labCard), false);
    };
    deck.onpointerdown = startDrag;
    deck.onpointermove = moveDrag;
    deck.onpointerup = endDrag;
    deck.onpointercancel = endDrag;
    deck.onlostpointercapture = endDrag;
    $('fusion-lab').addEventListener('close', () => endDrag());
  }

  return { defaultState, normalize, newestTitle, earnedGuestTitles, guestTitleList, recordReview, offerAfterClear, rewardGuest, labPairMatches, renderResult, renderExploration, guestIntro, guestName: id => GUESTS[id]?.name, init };
})();
