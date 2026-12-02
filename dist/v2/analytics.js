(() => {
  'use strict';
  const config = JSON.parse(document.querySelector('#site-config')?.textContent || '{}');
  const id = config.measurementId;
  const validId = location.hostname === 'www.tripledown.group' && /^G-[A-Z0-9]+$/.test(id || '');
  const key = 'tdg-analytics-consent';
  let loaded = false;
  const aiHosts = ['chatgpt.com','perplexity.ai','claude.ai','copilot.microsoft.com'];
  function readChoice() { try { return localStorage.getItem(key); } catch { return null; } }
  function referrerOrigin() { try { return new URL(document.referrer).origin; } catch { return ''; } }
  function send() { window.dataLayer.push(arguments); }
  function start() {
    if (loaded || !validId || readChoice() !== 'yes') return;
    loaded = true;
    window['ga-disable-'+id] = false;
    window.dataLayer = window.dataLayer || [];
    const source = referrerOrigin();
    const sourceHost = source ? new URL(source).hostname : '';
    const ai = aiHosts.some(host=>sourceHost===host || sourceHost.endsWith('.'+host));
    const page = location.origin + location.pathname;
    send('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    send('js',new Date());
    send('set',{page_location:page,page_referrer:source});
    send('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
    send('event','page_view',{page_location:page,page_referrer:source,...(ai?{referral_category:'AI search'}:{})});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(script);
  }
  function status() {
    const target=document.querySelector('[data-analytics-status]');
    if (target) target.textContent=readChoice()==='yes'?'Analytics allowed.':readChoice()==='no'?'Analytics declined.':'No analytics choice saved.';
  }
  function clearCookies() {
    for (const entry of document.cookie.split(';')) {
      const name=entry.trim().split('=')[0];
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ['',location.hostname,'tripledown.group']) {
        document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+(domain?'; Domain='+domain:'');
      }
    }
  }
  function choose(value) {
    try {localStorage.setItem(key,value);} catch { return; }
    if (value==='yes') {
      if (loaded) window['ga-disable-'+id]=false;
      start();
    } else {
      if (validId) window['ga-disable-'+id]=true;
      if (loaded) send('consent','update',{analytics_storage:'denied'});
      clearCookies();
    }
    document.querySelector('.analytics-notice')?.remove();
    status();
    if (loaded && value==='no') location.reload();
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-analytics-choice]');
    if (button) choose(button.dataset.analyticsChoice);
  });
  if (validId && !readChoice() && !document.querySelector('.analytics-controls')) {
    const notice=document.createElement('aside');
    notice.className='analytics-notice';
    notice.setAttribute('aria-label','Analytics preferences');
    notice.innerHTML='<p>Allow analytics to help us understand which pages and enquiries come from the website?</p><button type="button" data-analytics-choice="yes">Allow analytics</button> <button type="button" data-analytics-choice="no">Decline</button>';
    document.body.append(notice);
  }
  let confirmed=false;
  document.addEventListener('tdg-enquiry-confirmed',()=>{
    if (confirmed || readChoice() !== 'yes' || !loaded) return;
    confirmed=true;
    send('event','generate_lead',{send_to:id,form_name:'venue_enquiry',transport_type:'beacon'});
  });
  status(); start();
})();

