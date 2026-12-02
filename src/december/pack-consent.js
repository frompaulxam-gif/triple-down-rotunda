(() => {
  const key = 'tdg_pack_analytics';
  const choice = () => document.cookie.split('; ').find(item => item.startsWith(key + '='))?.split('=')[1];
  const note = document.createElement('aside');
  note.className = 'pack-cookie';
  note.setAttribute('aria-label', 'Cookie settings');
  note.innerHTML = '<p>We use one optional cookie to see how the site is used. The site works either way. <a href="/cookies/">Read our cookie notice</a>.</p><div><button type="button" data-choice="yes">Accept</button><button type="button" data-choice="no">Reject</button></div>';
  note.hidden = ['yes','no'].includes(choice());
  note.querySelector('a').href = new URL('cookies/',window.tdgSite.root);
  document.body.append(note);
  let opener;
  const id = window.tdgSite.measurementId;
  let loaded = false;
  function gtag() { (window.dataLayer ||= []).push(arguments); }
  function enable() {
    if (!id || choice() !== 'yes') return;
    window['ga-disable-'+id] = false;
    if (loaded) {gtag('consent','update',{analytics_storage:'granted'}); return;}
    loaded=true;
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
    const script=document.createElement('script');
    script.async=true;
    script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
    document.head.append(script);
  }
  function emit(name, params) {
    if (choice() !== 'yes') return;
    if (id) {gtag('event',name,{...params,send_to:id,page_location:location.origin+location.pathname}); return;}
    const event = {name, params};
    window.dataLayer ||= [];
    window.dataLayer.push({event:name, ...params});
    document.dispatchEvent(new CustomEvent('tdg:review-analytics',{detail:event}));
  }
  let viewed = false;
  function pageView() {
    enable();
    if (viewed || choice() !== 'yes') return;
    viewed = true;
    let source = '';
    try {source = new URL(document.referrer).hostname;} catch {}
    const ai = ['chatgpt.com','claude.ai','perplexity.ai','copilot.microsoft.com'].some(h=>source===h||source.endsWith('.'+h));
    emit('page_view',{page_path:location.pathname, ...(ai?{referral_category:'AI search'}:{})});
  }
  window.packReviewConversion = (name, door, deck) => {
    if (!['generate_lead','ninety_second_check_submit'].includes(name)) return;
    if (!['Venues','Brands','Places','Other'].includes(door)) return;
    if (!['Venue','Hospitality and sites','Events and promoters','Brands','Places','Other'].includes(deck)) return;
    emit(name, {door, deck});
  };
  document.addEventListener('click', e => {
    const settings = e.target.closest('[data-cookie-settings],a[href*="#cookie-settings"]');
    if (settings) { e.preventDefault(); opener = settings; note.hidden = false; note.querySelector('button').focus(); }
    const button = e.target.closest('.pack-cookie [data-choice]');
    if (!button) return;
    const value = button.dataset.choice;
    document.cookie = key+'='+value+'; Path=/; Max-Age=31536000; SameSite=Lax';
    if (value === 'no') {
      if (id) {window['ga-disable-'+id]=true;if(loaded) gtag('consent','update',{analytics_storage:'denied'});}
      const agencyHost = location.hostname === 'tripledown.group' || location.hostname.endsWith('.tripledown.group');
      for (const item of document.cookie.split('; ')) {
        if (!/^_ga(?:_|=)/.test(item)) continue;
        const expired = item.split('=')[0]+'=; Path=/; Max-Age=0';
        document.cookie = expired;
        if (agencyHost) document.cookie = expired+'; Domain=tripledown.group';
      }
      viewed = false;
    } else pageView();
    note.hidden = true;
    opener?.focus();
  });
  pageView();
})();
