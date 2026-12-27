(() => {
  const space = document.querySelector('.space');
  const still = space.querySelector('.astro');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = document.getElementById('stars');
  const sky = stars.getContext('2d');
  const film = document.createElement('canvas');
  const ctx = film.getContext('2d');
  if (!sky || !ctx) return;
  film.width = film.height = 664;
  film.className = 'astro';
  space.append(film);
  const poses = new Image();
  let ready = false;
  let request = 0;
  let x = 0, y = 0, progress = 0;
  let dx = 0, dy = 0, target = 0;
  let frame = 13;

  function drawStars() {
    let seed = 126;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const scale = Math.min(2, Math.max(1.45, devicePixelRatio));
    stars.width = 820 * scale;
    stars.height = 650 * scale;
    sky.scale(scale, scale);
    for (let i = 0; i < 145; ++i) {
      const px = random() * 786 + 16, py = 24 + random() * 597, r = random();
      sky.fillStyle = 'rgba(217,207,255,' + (.15 + r * .64) + ')';
      sky.beginPath();
      sky.arc(px, py, r * 1.15 + .35, 0, 2 * Math.PI);
      sky.fill();
    }
    for (const [px,py,r] of [[253,85,11],[760,354,12],[547,568,8],[73,299,6],[211,527,5],[576,49,6],[691,421,5]]) {
      sky.save();
      sky.translate(px,py);
      sky.fillStyle = '#d1bdff';
      sky.beginPath();
      sky.moveTo(0,-r);
      for (let i = 0; i < 4; ++i) {
        sky.quadraticCurveTo(r*.09,-r*.09,r,0);
        sky.rotate(Math.PI/2);
      }
      sky.fill();
      sky.restore();
    }
  }

  function show(next) {
    if (frame === next || !ready) return;
    frame = next;
    ctx.clearRect(0,0,664,664);
    // The full-resolution resting pose takes the place of frame 13.
    if (frame !== 13) {
      const n = frame < 13 ? frame - 1 : frame - 2;
      ctx.drawImage(poses, n % 6 * 664, Math.floor(n / 6) * 664, 664, 664, 0, 0, 664, 664);
    }
    still.style.visibility = frame === 13 ? 'visible' : 'hidden';
  }
  function schedule() {
    if (!request && !motion.matches) request = requestAnimationFrame(update);
  }
  function update() {
    request = 0;
    x += (dx-x) * .14;
    y += (dy-y) * .14;
    progress += (target-progress) * .16;
    space.style.setProperty('--x', x * 10 + 'px');
    space.style.setProperty('--y', y * 8 + progress * 35 + 'px');
    space.style.setProperty('--t', x * 3 + progress * 15 + 'deg');
    show(Math.round(13 + x * 12 * (1-progress) + 24 * progress));
    if (Math.abs(dx-x) + Math.abs(dy-y) + Math.abs(target-progress) > .002) schedule();
  }
  function scroll() {
    if (motion.matches) return;
    const rect = space.getBoundingClientRect();
    const start = Math.min(space.offsetHeight * .19, rect.top + scrollY);
    const next = Math.max(0, Math.min(1, (start-rect.top) / (rect.height * .76)));
    if (next !== target) { target = next; schedule(); }
  }
  function reset() {
    dx = dy = 0;
    schedule();
  }
  function start() {
    if (motion.matches) {
      cancelAnimationFrame(request);
      request = x = y = dx = dy = progress = target = 0;
      space.removeAttribute('style');
      show(13);
      return;
    }
    if (!poses.src) {
      poses.decoding = 'async';
      poses.fetchPriority = 'low';
      poses.onload = () => { ready = true; schedule(); };
      poses.src = 'assets/poses.webp';
    }
    scroll();
  }
  document.addEventListener('pointermove', event => {
    if (motion.matches || target >= 1 || event.pointerType !== 'mouse') return;
    const rect = space.getBoundingClientRect();
    if (event.clientY < rect.top || event.clientY > rect.bottom) return reset();
    dx = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    dy = (event.clientY - rect.top) / rect.height * 2 - 1;
    schedule();
  });
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('scroll', scroll, {passive:true});
  window.addEventListener('resize', scroll);
  motion.addEventListener('change', start);
  drawStars();
  start();
})();
