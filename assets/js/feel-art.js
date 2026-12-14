const FeelArt = (() => {
  const base = 'assets/img/feel/';
  const image = name => {
    const asset = new Image();
    asset.src = base + name + '.webp';
    return asset;
  };
  const wordmarks = { 'JUST SLASH': image('just'), '협동': image('coop') };
  const glyphs = Object.fromEntries(['gold', 'guard', 'hurt'].map(name => [name, image('glyphs-' + name)]));
  const indexes = new Map(Array.from(FEEL_GLYPHS.chars, (char, i) => [char, i]));
  const ready = asset => asset.complete && asset.naturalWidth > 0;
  function write(ctx, value, variant, size, maxWidth) {
    const atlas = glyphs[variant];
    if (!ready(atlas)) return false;
    const prefix = Object.keys(wordmarks).find(key => value.startsWith(key + ' '));
    const wordmark = wordmarks[prefix];
    if (wordmark && ready(wordmark)) {
      const w = Math.min(maxWidth, wordmark.naturalWidth / wordmark.naturalHeight * 24);
      ctx.drawImage(wordmark, -w / 2, -size * 1.64, w, 24);
      value = value.slice(prefix.length).trimStart();
    }
    const chars = [...value];
    const advance = char => /[가-힣★]/.test(char) ? .83 : char === ' ' ? .29 : .58;
    const units = chars.reduce((sum, char) => sum + advance(char), 0);
    const height = Math.min(size, maxWidth / Math.max(1, units));
    let x = -units * height / 2;
    const { cell: tile, cols } = FEEL_GLYPHS;
    for (const char of chars) {
      const step = advance(char) * height;
      if (char !== ' ') {
        const i = indexes.get(char) ?? indexes.get('?');
        ctx.drawImage(atlas, i % cols * tile, Math.floor(i / cols) * tile, tile, tile,
          x + (step - height) / 2, -height * .82, height, height);
      }
      x += step;
    }
    return true;
  }
  return { write, preloadTasks: () => [...Object.values(wordmarks), ...Object.values(glyphs)].map(asset => () => asset) };
})();
