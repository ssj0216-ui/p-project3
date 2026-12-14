// One clock for battle and cooking, so animations and delayed actions resume together.
const GameClock = (() => {
  const jobs = new Map();
  let frameId = 0, nextId = 0, pausedAt = null, pauseTime = 0;
  const now = () => (pausedAt ?? performance.now()) - pauseTime;

  function wake() {
    if (!frameId && pausedAt === null && jobs.size) frameId = requestAnimationFrame(tick);
  }

  function tick(timestamp) {
    frameId = 0;
    const time = timestamp - pauseTime;
    try {
      for (const [id, job] of [...jobs]) {
        if (pausedAt !== null) break;
        if (job.at <= time && jobs.delete(id)) job.callback(time);
      }
    } finally {
      wake();
    }
  }

  function schedule(callback, at) {
    const id = ++nextId;
    jobs.set(id, { callback, at });
    wake();
    return id;
  }

  return {
    now,
    frame: callback => schedule(callback, -Infinity),
    delay: (callback, ms) => schedule(callback, now() + ms),
    cancel: id => jobs.delete(id),
    get paused() { return pausedAt !== null; },
    pause() {
      if (pausedAt !== null) return;
      pausedAt = performance.now();
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
    },
    resume() {
      if (pausedAt === null) return;
      pauseTime += performance.now() - pausedAt;
      pausedAt = null;
      wake();
    }
  };
})();

const CourseKitchen = (() => {
  const rhythm = (id, name, label, tool, food, center, period, guide) =>
    ({ id, name, labels: [label], tool, food, center, period, guide, count: 3 });
  const sequence = (id, name, labels, order, tool, food, guide) =>
    ({ id, name, labels, order, tool, food, guide, count: order.length });

  const courses = [
    [rhythm('strain', '육수 거르기', '체에 육수 붓기', 'strainer', 'broth', .64, 2.1, '국물이 망을 통과할 때 맞춰 건더기를 건져요.')],
    [
      sequence('strip', '허브 잎 따기', ['잎 따기', '줄기 버리기'], [0, 1, 0], 'fingers', 'herbs', '여린 잎을 따고 질긴 줄기는 빼세요.'),
      rhythm('crush', '향신료 빻기', '공이 누르기', 'pestle', 'spice', .5, 1.6, '표시가 구간에 들어올 때 공이를 눌러 향을 내세요.'),
      sequence('dress', '드레싱과 잎 버무리기', ['드레싱 두르기', '잎 뒤집기'], [0, 1, 1], 'tongs', 'salad', '드레싱을 두른 뒤 잎이 상하지 않게 가볍게 버무리세요.')
    ],
    [
      rhythm('roll', '파스타 반죽 밀기', '밀대로 누르기', 'roller', 'dough', .54, 1.9, '반죽을 일정한 힘으로 눌러 세 번에 나눠 얇게 펴세요.'),
      sequence('boil', '면 삶고 건지기', ['면 넣기', '면 건지기'], [0, 1], 'strainer', 'noodles', '면을 끓는 물에 넣고 익으면 건지세요.'),
      rhythm('twirl', '파스타 말아 담기', '포크 돌리기', 'fork', 'pasta', .47, 1.65, '한 지점에서 면을 감아 높이를 내고 곁들임을 올리세요.')
    ],
    [
      sequence('dry', '생선 물기 제거', ['살 눌러 닦기', '뒤집기'], [0, 1, 0], 'cloth', 'fish', '살과 껍질의 물기를 제거해 팬에서 고르게 익히세요.'),
      rhythm('sear', '생선 껍질 굽기', '뒤집개 넣기', 'spatula', 'fish', .65, 2.1, '껍질 가장자리가 노릇해지는 순간에 뒤집으세요.'),
      rhythm('sauce', '비법 소스 끼얹기', '소스 떠 끼얹기', 'spoon', 'fishPlate', .55, 1.85, '소스가 숟가락에 차면 생선 위로 끼얹으세요.')
    ],
    [
      sequence('season', '스테이크 밑간하기', ['한쪽에 뿌리기', '뒤집기'], [0, 1, 0], 'shaker', 'steak', '양면에 밑간하거나 선택한 향신료를 얹으세요.'),
      rhythm('grill', '센 불에 스테이크 굽기', '집게로 뒤집기', 'tongs', 'steak', .69, 2.15, '겉면에 그릴 자국이 나타나는 순간을 맞추세요.'),
      sequence('carve', '레스팅하고 썰어 담기', ['육즙 안정시키기', '결 반대로 썰기'], [0, 1, 1], 'knife', 'steakPlate', '한 번 쉬게 한 고기를 결 반대로 썰어 육즙을 살리세요.')
    ],
    [
      sequence('fold', '밀푀유 반죽 접기', ['왼쪽 접기', '오른쪽 접기'], [0, 1, 0], 'farhand', 'pastry', '반죽 양쪽을 번갈아 접어 층을 만드세요.'),
      rhythm('bake', '페이스트리 오븐 굽기', '철판 꺼내기', 'tray', 'pastry', .68, 2.3, '색이 황금빛이 될 때 철판을 꺼내세요.'),
      sequence('pipe', '크림 짜서 쌓기', ['크림 짜기', '페이스트리 올리기'], [0, 1, 0, 1], 'bag', 'millefeuille', '크림과 페이스트리를 번갈아 올리세요.')
    ]
  ];

  const assets = 'assets/img/cooking/';
  const atlases = [
    ['valley', ['transfer', 'strain', 'skim']],
    ['forest', ['strip', 'crush', 'dress']],
    ['market', ['roll', 'boil', 'twirl']],
    ['archive', ['dry', 'sear', 'sauce']],
    ['furnace', ['season', 'grill', 'carve']],
    ['palace', ['fold', 'bake', 'pipe']],
    ['stock', ['simmer', 'heat', 'ladle']],
    ['finishing', ['drizzle', 'rest', 'turnFish']],
    ['carrot', ['chop', 'chopSecond', 'chopThird']]
  ];
  const clips = Object.fromEntries(atlases.flatMap(([name, actions]) =>
    actions.map((action, row) => [action, { name, row, columns: 4, rows: 3, frames: [0, 1, 2, 3] }])));
  clips.fold = { name: 'dough-and-pasta', row: 0, columns: 4, rows: 2, frames: [0, 1, 2, 3] };
  clips.addPasta = { ...clips.fold, row: 1 };
  clips.foldRight = { name: 'fold-right', row: 0, columns: 4, rows: 1, frames: [0, 1, 2, 3] };
  clips.taste = { name: 'taste-broth', row: 0, columns: 4, rows: 1, frames: [0, 1, 2, 3] };
  clips.clearTransfer = { name: 'clear-stock-v56', row: 0, columns: 4, rows: 1, frames: [0, 1, 1, 2] };
  clips.clearPrep = { ...clips.clearTransfer, frames: [0, 2, 2, 0] };
  clips.clearSimmer = { ...clips.clearTransfer, frames: [2, 3, 2, 3] };
  clips.clearStir = { ...clips.clearTransfer, frames: [2, 3, 2, 3] };
  const newClips = [
    ['motions-v62-a', ['strain', 'dress', 'sear']],
    ['motions-v62-b', ['twirl', 'baste', 'pipeCream']]
  ];
  for (const [name, actions] of newClips) {
    actions.forEach((action, row) => {
      clips[action] = { name, row, columns: 4, rows: 3, frames: [0, 1, 2, 3] };
    });
  }
  const alternateClips = {
    dress: ['drizzle', 'dress'], carve: ['rest', 'carve'], dry: ['dry', 'turnFish'],
    boil: ['addPasta', 'boil'], pipe: ['pipeCream', 'pipe'], fold: ['fold', 'foldRight'],
    chop: ['chop', 'chopSecond', 'chopThird']
  };
  const timelines = {
    boil: [[0, 1, 2, 3], [0, 1, 2, 3]], pipe: [[0, 1, 2, 3], [1, 2, 3, 3]],
    strip: [[0, 1, 2, 1], [1, 2, 3, 3]]
  };
  const motionWeights = [0, .21, .45, .72];
  function findWeightIndex(weights, progress) {
    for (let i = weights.length - 1; i >= 0; i--) if (progress >= weights[i]) return i;
    return 0;
  }
  const images = new Map();
  let accentAtlas;
  const accentRows = { liquid: 0, steam: 1, leaves: 2 };
  const techniqueAccents = { dress: 'leaves', strip: 'leaves', pipe: 'flour', carve: 'steam' };

  function warmAccentAtlas() {
    if (!accentAtlas) accentAtlas = loadAtlas('contact-effects-v62');
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const poseBlendMs = 75;
  // Hat center, top and worktop baseline in source pixels, by atlas row and frame.
  const poseAnchors = {
    'motions-v62-a': [
      [[151,13,344],[152,13,344],[153,13,344],[154,13,344]],
      [[151,15,348],[152,15,348],[152,15,348],[153,15,348]],
      [[151,15,354],[152,15,354],[152,15,354],[153,15,354]]
    ],
    'motions-v62-b': [
      [[151,12,334],[153,12,334],[151,12,334],[152,12,334]],
      [[151,12,340],[152,12,340],[151,12,340],[152,12,340]],
      [[151,12,341],[152,12,341],[152,12,341],[153,12,341]]
    ],
    "archive": [[[146,13,355],[147,14,355],[147,13,355],[146,13,355]],[[146,12,356],[147,12,356],[147,12,355],[146,12,355]],[[148,14,357],[147,11,357],[147,12,357],[147,13,357]]],
    "carrot": [[[149,9,358],[150,9,358],[149,9,358],[150,9,358]],[[148,9,358],[148,10,358],[148,9,358],[149,9,358]],[[148,9,359],[149,9,359],[149,9,359],[150,9,359]]],
    "clear-stock-v56": [[[107,8,354],[108,8,355],[107,8,355],[107,8,355]]],
    "dough-and-pasta": [[[138,13,350],[138,13,350],[138,13,350],[138,13,350]],[[116,14,354],[116,14,354],[116,14,354],[116,14,354]]],
    "finishing": [[[184,13,358],[184,13,358],[184,13,358],[184,13,358]],[[188,13,355],[186,13,355],[188,13,355],[188,13,355]],[[184,13,355],[183,13,355],[184,13,355],[184,13,355]]],
    "fold-right": [[[202,10,342],[202,10,342],[202,10,342],[202,10,342]]],
    "forest": [[[154,16,351],[154,16,351],[154,16,351],[154,17,351]],[[150,16,353],[152,18,353],[152,18,353],[154,16,353]],[[154,16,357],[154,16,357],[154,16,357],[155,16,357]]],
    "furnace": [[[168,15,357],[168,15,357],[168,15,357],[168,15,357]],[[153,14,356],[153,14,356],[154,14,356],[153,14,356]],[[168,15,355],[168,15,355],[168,15,355],[168,15,355]]],
    "market": [[[138,11,352],[138,11,352],[138,11,352],[138,11,352]],[[138,11,352],[138,12,352],[138,11,352],[138,11,352]],[[138,12,353],[138,12,353],[138,12,353],[138,12,353]]],
    "palace": [[[144,17,359],[144,17,359],[152,20,359],[156,21,359]],[[144,16,362],[148,20,362],[151,20,362],[144,19,362]],[[139,23,361],[140,24,361],[132,24,361],[120,23,361]]],
    "stock": [[[162,15,356],[162,15,356],[162,15,356],[162,15,355]],[[165,14,355],[164,14,355],[166,14,355],[164,14,355]],[[162,14,355],[162,14,355],[162,14,355],[162,14,355]]],
    "taste-broth": [[[163,16,355],[162,16,355],[164,16,355],[163,16,355]]],
    "valley": [[[148,16,360],[148,16,360],[148,16,360],[148,16,360]],[[148,16,360],[148,16,360],[148,16,360],[148,16,360]],[[148,16,360],[148,16,360],[148,16,360],[148,16,360]]]
  };
  let frame, scene;

  function loadAtlas(name) {
    if (!images.has(name)) {
      const image = new Image();
      image.src = assets + name + '.webp' + (name === 'clear-stock-v56' ? '?v=60' : '');
      images.set(name, image);
    }
    return images.get(name);
  }
  function atlasNames(region) {
    const names = [atlases[region][0], 'contact-effects-v62', [0, 1, 3].includes(region) ? 'motions-v62-a' : 'motions-v62-b'];
    if (region === 0) names.push('stock', 'clear-stock-v56', 'taste-broth', 'carrot');
    else if ([1, 3, 4].includes(region)) names.push('finishing');
    else names.push('dough-and-pasta');
    if (region === 5) names.push('fold-right');
    return names;
  }

  function preloadTasks(region) {
    return atlasNames(region).map(name => () => loadAtlas(name));
  }

  function preload(region) {
    for (const task of preloadTasks(region)) task();
    warmAccentAtlas();
  }

  const actionEffects = {
    transfer: 'steam', clearTransfer: 'steam', clearPrep: 'liquid', clearStir: 'liquid', clearSimmer: 'steam', strain: 'liquid', skim: 'steam', simmer: 'steam', heat: 'steam', ladle: 'liquid',
    strip: 'chop', chop: 'chop', chopSecond: 'chop', chopThird: 'chop', crush: 'chop',
    dress: 'liquid', drizzle: 'liquid', roll: 'flour', fold: 'flour', foldRight: 'flour',
    boil: 'steam', addPasta: 'steam', twirl: 'steam', sear: 'steam', grill: 'steam', bake: 'steam',
    baste: 'liquid', pipeCream: 'flour', sauce: 'liquid', season: 'chop', carve: 'chop', rest: 'steam'
  };
  const effectOrigins = {
    chop: [198, 206], chopSecond: [198, 206], chopThird: [198, 206],
    transfer: [216, 186], simmer: [207, 180], heat: [206, 150], ladle: [214, 198],
    strain: [211, 182], skim: [214, 186], taste: [208, 184],
    clearTransfer: [210, 166], clearPrep: [210, 166], clearStir: [210, 166], clearSimmer: [210, 166],
    strip: [208, 188], crush: [204, 194], dress: [200, 186], drizzle: [200, 186],
    roll: [214, 196], boil: [216, 186], addPasta: [216, 186], twirl: [216, 192],
    dry: [210, 196], turnFish: [206, 196], sear: [212, 186], sauce: [216, 196],
    season: [206, 196], grill: [216, 188], baste: [215, 192], carve: [206, 196], rest: [206, 196],
    fold: [212, 196], foldRight: [228, 196], bake: [210, 166], pipe: [214, 186], pipeCream: [214, 186]
  };
  const effectContact = { chop: .5, flour: .45, leaves: .45, liquid: .40, steam: .47 };

  function emitAction(scene, kind, miss) {
    const [x, y] = effectOrigins[scene.motion] || effectOrigins[scene.id] || [210, 188];
    const accent = techniqueAccents[scene.motion] || kind;
    if (!miss && accent in accentRows) scene.accents.push({ x, y, row: accentRows[accent], age: 0 });
    const vapor = kind === 'steam' || kind === 'flour';
    const count = miss ? (kind === 'steam' ? 5 : 0) : vapor ? 6 : 9;
    for (let i = 0; i < count; i++) {
      const life = vapor ? .48 + Math.random() * .44 : .22 + Math.random() * .18;
      scene.particles.push({
        x: x + (Math.random() - .5) * (vapor ? 23 : 14), y: y + Math.random() * 6,
        vx: (Math.random() - .43) * (vapor ? 22 : 89),
        vy: vapor ? -22 - Math.random() * 25 : (kind === 'liquid' ? 8 : -29) - Math.random() * 25,
        life, maxLife: life, size: vapor ? 4 + Math.random() * 8 : 1 + Math.random() * 2.3,
        kind, miss, phase: Math.random() * Math.PI * 2
      });
    }
  }

  function paintPose(ctx, pose) {
    const { id, column, lift } = pose;
    const clip = clips[id], image = loadAtlas(clip.name);
    const sw = image.naturalWidth / clip.columns, sh = image.naturalHeight / clip.rows;
    const [hatX, top, counterY] = poseAnchors[clip.name][clip.row][column];
    const scale = Math.min((248 - 48) / (counterY - top), 380 / sw);
    const width = Math.round(sw * scale), height = Math.round(sh * scale);
    const x = Math.round(380 * .391 - hatX * scale);
    const y = Math.round(248 - 29 - counterY * scale);
    const sx = sw * column, sy = sh * clip.row;
    if (!lift) {
      ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
      return;
    }
    const sourceUpper = Math.floor(sh * .62);
    const upperHeight = Math.round(height * sourceUpper / sh);
    ctx.drawImage(image, sx, sy, sw, sourceUpper, x, y - lift, width, upperHeight + lift);
    ctx.drawImage(image, sx, sy + sourceUpper, sw, sh - sourceUpper,
      x, y + upperHeight, width, height - upperHeight);
  }

  function draw(ctx, current, now) {
    const id = current.motion || current.id;
    const clip = clips[id];
    const image = loadAtlas(clip.name);
    if (!image.complete || !image.naturalWidth) return;
    const dt = current.prevNow ? Math.max(0, Math.min(0.05, (now - current.prevNow) / 1000)) : 0;
    current.prevNow = now;

    const age = Math.max(0, now - current.last);
    const animating = age < current.duration;
    const cycle = [0, 1, 2, 3, 2, 1];
    const idle = current.loop ? clip.frames[cycle[Math.floor((now - current.start) / 220) % cycle.length]] : current.hold;
    const timeline = current.timeline || clip.frames;
    const progress = Math.min(1, age / current.duration);
    const frameIndex = timeline.length === 4
      ? findWeightIndex(motionWeights, progress)
      : Math.min(timeline.length - 1, Math.floor(progress * timeline.length));
    const column = animating ? timeline[frameIndex] : idle;
    const lift = current.idle && !animating && !reducedMotion.matches
      ? Math.round(1.6 * (1 - Math.cos((now - current.start) * 2 * Math.PI / 2800))) : 0;
    const pose = { id, column, lift };
    const from = current.blendFrom;
    const blend = from && !reducedMotion.matches ? Math.max(0, Math.min(1, (now - current.blendStart) / poseBlendMs)) : 1;
    if (blend === 1) current.blendFrom = null;

    const cue = current.pendingEffect;
    if (cue && age >= current.duration * cue.contact) {
      current.pendingEffect = null;
      emitAction(current, cue.kind, cue.miss);
    }
    const hot = !reducedMotion.matches && /boil|[Ss]immer|[Ss]tir|heat|ladle|grill|sear|baste|rest|bake|twirl|addPasta|skim|[Tt]ransfer/.test(id);
    const key = `${id}:${column}:${lift}:${blend}:${hot ? Math.floor(now/55) : 0}`;
    if (!current.particles.length && !current.accents.length && !current.hadParticles && current.drawn === key) return;
    current.drawn = key;
    current.hadParticles = current.particles.length > 0 || current.accents.length > 0;

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (from && blend < 1) {
      ctx.globalAlpha = 1 - blend;
      paintPose(ctx, from);
      ctx.globalAlpha = blend;
    }
    paintPose(ctx, pose);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.save();
    for (let i = current.particles.length - 1; i >= 0; i--) {
      const pt = current.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { current.particles.splice(i, 1); continue; }
      const age = 1 - pt.life / pt.maxLife;
      const vapor = pt.kind === 'steam' || pt.kind === 'flour';
      pt.x += (pt.vx + (vapor ? Math.sin(age * 5 + pt.phase) * 13 : 0)) * dt;
      pt.y += pt.vy * dt;
      if (vapor) {
        const radius = pt.size * (.52 + age * 1.45);
        const air = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
        air.addColorStop(0, pt.miss ? '#9a9ca966' : '#fff0d78a');
        air.addColorStop(1, '#fff0d700');
        ctx.globalAlpha = Math.sin(age * Math.PI) * .68;
        ctx.fillStyle = air;
        ctx.fillRect(pt.x - radius, pt.y - radius, radius * 2, radius * 2);
      } else {
        pt.vy += 142 * dt;
        ctx.globalAlpha = (1 - age) ** .7;
        ctx.fillStyle = pt.kind === 'liquid' ? '#df9d66' : (i % 2 ? '#f0ad60' : '#f7d8a3');
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.kind === 'liquid' ? pt.size * 1.65 : pt.size);
      }
    }
    ctx.restore();
    if (accentAtlas?.naturalWidth) {
      ctx.save();
      const cell = accentAtlas.naturalWidth / 4;
      const height = accentAtlas.naturalHeight / 3;
      current.accents = current.accents.filter(effect => {
        effect.age += dt;
        const progress = effect.age / (effect.row === 1 ? .64 : .42);
        if (progress >= 1) return false;
        const column = Math.floor(progress * 4);
        ctx.globalAlpha = Math.min(1, (1 - progress) * 3) * .76;
        const size = effect.row === 1 ? 54 : 44;
        const anchorY = effect.row === 1 ? .82 : effect.row === 0 ? .72 : .65;
        const rise = effect.row === 1 ? progress * 10 : progress * 4;
        ctx.drawImage(accentAtlas, column * cell, effect.row * height, cell, height,
          effect.x - size / 2, effect.y - size * anchorY - rise, size, size);
        return true;
      });
      ctx.restore();
    } else current.accents.length = 0;
    if (hot) Lumiere.cooking(ctx,id,now/1000,...(effectOrigins[id] || [210,188]));
    current.visible = pose;
  }

  function play(canvas, id, { onFrame, loop = false, hold = clips[id].frames[0], idle = false } = {}) {
    if (idle && scene?.idle && scene.id === id) return;
    const previous = scene?.canvas === canvas ? scene : null;
    const from = previous?.visible;
    stop();
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / 380,0,0,canvas.height / 248,0,0);
    if (!from) ctx.clearRect(0, 0, canvas.width, canvas.height);
    loadAtlas(clips[id].name);
    const next = { canvas, id, loop, hold, idle, last: -Infinity, duration: 0, start: GameClock.now(), blendFrom: from, particles: previous?.particles || [], accents: previous?.accents || [], prevNow: previous?.prevNow || 0 };
    next.blendStart = next.start;
    scene = next;
    function update(now) {
      if (scene !== next) return;
      draw(ctx, next, now);
      onFrame?.(now);
      if (scene === next) frame = GameClock.frame(update);
    }
    frame = GameClock.frame(update);
  }
  function animate({ duration = 690, hold, input = 0, miss = false, finish = false } = {}) {
    if (!scene) return;
    const candidate = finish && scene.id === 'grill' ? 'baste' : alternateClips[scene.id]?.[input] || scene.id;
    const original = candidate === 'baste' ? scene.id : candidate;
    const motion = loadAtlas(clips[candidate].name).naturalWidth ? candidate : original;
    const frames = clips[motion].frames;
    const timeline = miss ? [frames[0], frames[1], frames[0]] : timelines[scene.id]?.[input] || frames;
    const last = GameClock.now();
    const { visible } = scene;
    Object.assign(scene, { last, duration, hold: hold ?? timeline[timeline.length - 1], motion, timeline,
      blendFrom: visible || scene.blendFrom, blendStart: last });
    const kind = techniqueAccents[motion] || actionEffects[motion];
    scene.pendingEffect = kind && !reducedMotion.matches ? { kind, miss, contact: effectContact[kind] } : null;
  }
  function stop() {
    if (frame) GameClock.cancel(frame);
    frame = null;
    scene = null;
  }
  return { courses, play, animate, preload, preloadTasks, stop };
})();
