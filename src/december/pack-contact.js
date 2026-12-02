(() => {
  const form = document.querySelector('#pack-enquiry');
  const receiptKey = 'tdg_pack_receipt';
  const thanks = document.querySelector('[data-thanks-door]');
  if (thanks) {
    let receipt;
    try {receipt = JSON.parse(sessionStorage.getItem(receiptKey));} catch {}
    if (receipt && receipt.route === thanks.dataset.thanksDoor && receipt.expires > Date.now()) {
      thanks.querySelector('[data-confirmed]').hidden = false;
      thanks.querySelector('[data-direct]').hidden = true;
    }
  }
  document.querySelector('[data-review-newsletter]')?.addEventListener('submit', e => {
    e.preventDefault();
    e.currentTarget.querySelector('[role="status"]').textContent = 'Local review only. No newsletter subscription was created.';
  });
  if (!form) return;
  form.querySelector('[type="submit"]').disabled = false;
  const input = name => form.elements.namedItem(name);
  const select = input('business_type');
  function sync() {
    const option = select.selectedOptions[0];
    const door = option?.dataset.door || '';
    input('door').value = door;
    input('deck').value = option?.dataset.deck || '';
    for (const section of form.querySelectorAll('[data-doors]')) {
      section.hidden = !section.dataset.doors.split(' ').includes(door);
      for (const field of section.querySelectorAll('input,select,textarea')) field.disabled = section.hidden;
    }
  }
  select.addEventListener('change',sync); sync();
  let busy = false, sent = false, ref;
  form.addEventListener('submit', async e => {
    e.preventDefault();sync();
    if (busy || sent || !form.reportValidity()) return;
    busy = true;
    const button = form.querySelector('[type="submit"]'), status = form.querySelector('[role="status"]');
    button.disabled = true; status.textContent = 'Sending…';
    const data = new FormData(form);
    const payload = Object.fromEntries(data);
    if (payload.door === 'Venues') payload.help_needed = data.getAll('help_needed');
    if (!payload.hp) delete payload.hp;
    ref ||= 'WEB-'+crypto.randomUUID().slice(0,8).toUpperCase();
    payload.ref = ref; payload.page = location.origin + location.pathname;
    let accepted=false;
    try {
      const response = await window.tdgSite.submit(window.tdgSite.contact,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
      accepted = response.ok && (await response.json()).ok === true;
    } catch {}
    busy=false;
    if (!accepted) {button.disabled=false;status.textContent="That didn't go through. Your answers are still here, so please try again. If it keeps happening, email nico@tripledown.group.";return;}
    sent=true;
    const route = payload.door === 'Venues' ? 'venues' : payload.door === 'Other' ? 'other' : 'brands-places';
    window.packReviewConversion?.('generate_lead',payload.door,payload.deck);
    try {sessionStorage.setItem(receiptKey,JSON.stringify({route, expires:Date.now()+1800000}));}
    catch {status.textContent="Thanks, we've got it. Nico will come back to you within two working days.";return;}
    location.assign(new URL('thanks/'+route+'/',window.tdgSite.root));
  });
})();
