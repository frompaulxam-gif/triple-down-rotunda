(() => {
  const row = document.getElementById('home-proof');
  if (!row || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  for (const item of row.children) {
    item.querySelectorAll('[data-step]').forEach((layer, index) => {
      const order = Number(layer.dataset.order ?? index);
      layer.style.setProperty('--symbol-delay', order * 37 + 'ms');
    });
  }

  const entrance = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || entry.intersectionRatio < .3) return;
    row.classList.add('is-visible');
    entrance.disconnect();
  }, {threshold: .3});
  entrance.observe(row);
})();
