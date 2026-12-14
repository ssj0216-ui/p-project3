const GameAssets = (() => {
  const decoded = new WeakSet();
  const pending = new WeakMap();

  function decode(image) {
    if (decoded.has(image)) return Promise.resolve();
    if (pending.has(image)) return pending.get(image);
    const ready = typeof image.decode === 'function' ? image.decode() : new Promise((resolve, reject) => {
      if (image.complete) return image.naturalWidth ? resolve() : reject();
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', reject, { once: true });
    });
    const work = ready.then(() => { decoded.add(image); }).finally(() => pending.delete(image));
    pending.set(image, work);
    return work;
  }

  function image(src) {
    const art = new Image();
    art.decoding = 'async';
    art.src = src;
    return art;
  }

  async function prepare(tasks, onProgress = () => {}, timeout = 12000) {
    let cursor = 0, ready = 0, done = 0, expired = false;
    let timer;
    onProgress(ready, tasks.length, done);
    const workers = Array.from({ length: 3 }, async () => {
      while (!expired && cursor < tasks.length) {
        const task = tasks[cursor++];
        let loaded = false;
        try { await decode(task()); loaded = true; } catch {}
        if (expired) return;
        if (loaded) ready++;
        onProgress(ready, tasks.length, ++done);
      }
    });
    try {
      await Promise.race([Promise.all(workers), new Promise(resolve => { timer = setTimeout(resolve, timeout); })]);
      return { ready, total: tasks.length };
    } finally {
      expired = true;
      clearTimeout(timer);
    }
  }

  return { image, prepare };
})();
