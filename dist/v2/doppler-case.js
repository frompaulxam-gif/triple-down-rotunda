(() => {
  const page = document.querySelector('.doppler-case');
  if (!page || !('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reveals = page.querySelectorAll('[data-reveal]');
  const hero = page.querySelector('[data-progress="pass"]');
  const contact = page.querySelector('[data-progress="enter"]');
  let frame = 0;

  function position() {
    frame = 0;
    const rect = hero.getBoundingClientRect();
    const height = window.innerHeight;
    const clamp = value => Math.max(0, Math.min(1, value));
    hero.style.setProperty('--p', clamp((height - rect.top) / (height + rect.height)));
    contact.style.setProperty('--p', clamp((height - contact.getBoundingClientRect().top) / (height * .55)));
  }
  function schedulePosition() {
    if (!frame && !motion.matches) frame = requestAnimationFrame(position);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });

  function syncMotion() {
    observer.disconnect();
    page.classList.toggle('doppler-motion', !motion.matches);
    if (motion.matches) return;
    for (const item of reveals) {
      if (!item.classList.contains('is-in')) observer.observe(item);
    }
    position();
  }
  syncMotion();
  motion.addEventListener('change', syncMotion);
  window.addEventListener('scroll', schedulePosition, {passive: true});
  window.addEventListener('resize', schedulePosition);
})();
