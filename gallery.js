(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const seen = new WeakSet();
  const observer = new IntersectionObserver(entries => entries.forEach(({target, isIntersecting}) => {
    if (!isIntersecting) return;
    target.classList.add('in-view');
    observer.unobserve(target);
  }), {threshold: .12});

  function reset(card) {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--gx', '50%');
    card.style.setProperty('--gy', '50%');
  }
  function add(card) {
    if (seen.has(card)) return;
    seen.add(card);
    reset(card);
    if (reduce.matches) card.classList.add('in-view'); else observer.observe(card);
    card.addEventListener('pointermove', event => {
      if (reduce.matches || event.pointerType !== 'mouse') return;
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      card.style.setProperty('--rx', ((.5 - y) * 11).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((x - .5) * 13).toFixed(2) + 'deg');
      card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => reset(card));
  }
  const scan = () => document.querySelectorAll('.card').forEach(add);
  new MutationObserver(scan).observe(document.querySelector('.grid'), {childList:true});
  reduce.addEventListener('change', () => document.querySelectorAll('.card').forEach(card => {
    reset(card);
    if (reduce.matches) card.classList.add('in-view');
  }));
  scan();
})();
