// The original photographic chapter, with all three audience destinations kept available.
(() => {
  const chapter = document.getElementById('audiences');
  if (!chapter) return;
  const stage = chapter.querySelector('.service-chapter-stage');
  const photos = [...stage.querySelectorAll('.service-chapter-visual')];
  const cards = [...chapter.querySelectorAll('.audience-card')];
  const previews = cards.map(card => card.querySelector('.audience-preview'));
  const playback = stage.querySelector('.service-chapter-rotation');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, timer = 0, inView = false, paused = false, hovering = false;
  function schedule() {
    clearTimeout(timer);
    if (inView && !paused && !hovering && !document.hidden && !motion.matches && (!chapter.contains(document.activeElement) || document.activeElement === playback)) {
      timer = setTimeout(() => select((index + 1) % cards.length), 5000);
    }
  }
  function select(next) {
    index = next;
    cards.forEach((card, i) => {
      const active = i === index;
      card.classList.toggle('is-active',active);
      photos[i].classList.toggle('is-active',active);
      previews[i].setAttribute('aria-pressed',String(active));
    });
    schedule();
  }
  previews.forEach((button,i) => {
    button.hidden=false;
    button.addEventListener('click',() => {
      select(i);
      const rect=stage.getBoundingClientRect();
      const header=document.querySelector('.site-header');
      const top=header?.getBoundingClientRect().bottom || 0;
      if(Math.min(rect.bottom,innerHeight) - Math.max(rect.top,top) < Math.min(rect.height,innerHeight-top)*.4){
        chapter.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
      }
    });
    button.addEventListener('keydown',e => {
      const next = {Home:0,End:cards.length-1,ArrowLeft:(i+cards.length-1)%cards.length,ArrowRight:(i+1)%cards.length}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      previews[next].focus();
    });
    cards[i].addEventListener('focusin',() => select(i));
    cards[i].addEventListener('pointerenter',e => {
      if(e.pointerType === 'mouse'){hovering=true;select(i);}
    });
    cards[i].addEventListener('pointerleave',() => {hovering=false;schedule();});
  });
  function updatePlayback() {
    playback.hidden=motion.matches;
    playback.setAttribute('aria-pressed',String(paused));
    const label=paused?'Play audience slideshow':'Pause audience slideshow';
    playback.setAttribute('aria-label',label);
    playback.title=label;
    playback.querySelector('path').setAttribute('d',paused?'m9 5 11 7-11 7z':'M7 5h4v14H7zm6 0h4v14h-4z');
    schedule();
  }
  playback.addEventListener('click',() => {
    paused=!paused;
    updatePlayback();
  });
  chapter.addEventListener('focusout',() => queueMicrotask(schedule));
  stage.addEventListener('focusin',schedule);
  motion.addEventListener('change',updatePlayback);
  document.addEventListener('visibilitychange',schedule);
  addEventListener('pagehide',() => clearTimeout(timer));
  addEventListener('pageshow',schedule);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry]) => {inView=entry.intersectionRatio>=.35;schedule();},{threshold:[0,.35]}).observe(stage);
  } else {
    const check=()=>{const rect=stage.getBoundingClientRect();inView=rect.bottom>0 && rect.top<innerHeight;schedule();};
    addEventListener('scroll',check,{passive:true});check();
  }
  updatePlayback();
})();
