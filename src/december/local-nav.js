(() => {
  const menu = document.querySelector('#site-menu');
  const toggle = document.querySelector('.menu-toggle');
  if (menu && toggle) {
    toggle.addEventListener('click', () => {
      menu.showModal();
      toggle.setAttribute('aria-expanded','true');
    });
    menu.querySelector('.close-menu')?.addEventListener('click', () => menu.close());
    menu.addEventListener('close', () => {
      toggle.setAttribute('aria-expanded','false');
      toggle.focus({preventScroll:true});
    });
    menu.addEventListener('click',e => {
      if(e.target.closest('a') || e.target === menu) menu.close();
    });
  }
  document.querySelectorAll('.signup').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const msg=form.parentElement.querySelector('small');
    if (msg) {msg.setAttribute('role','status');msg.textContent='Local review complete. No newsletter request was sent.';}
  }));
})();
