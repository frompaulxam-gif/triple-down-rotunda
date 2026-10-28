(() => {
  'use strict';
  const config=JSON.parse(document.querySelector('#site-config')?.textContent||'{}');
  const menu=document.querySelector('#site-menu'),toggle=document.querySelector('.menu-toggle');
  function closeMenu(){if(menu?.open)menu.close();}
  toggle?.addEventListener('click',()=>{if(menu.open)closeMenu();else menu.showModal();toggle.setAttribute('aria-expanded',String(menu.open));});
  menu?.querySelector('.close-menu')?.addEventListener('click',closeMenu);
  menu?.addEventListener('close',()=>{toggle.setAttribute('aria-expanded','false');toggle.focus({preventScroll:true});});
  menu?.addEventListener('click',e=>{if(e.target===menu){const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMenu();}});
  menu?.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
  const homePath=new URL(config.home||'./',location.href).pathname;
  document.querySelectorAll('[data-home-link]').forEach(a=>a.addEventListener('click',()=>{try{sessionStorage.setItem(homePath+':return','logo');}catch{}}));
  const form=document.querySelector('.enquiry-form');
  if(form){
    const errors=document.querySelector('#form-errors'),status=form.querySelector('.form-status'),button=form.querySelector('button[type="submit"]');
    const endpoint=form.dataset.endpoint;
    let nonce=null,busy=false;
    async function fetchNonce(){if(!endpoint)return;const r=await fetch(new URL('/nonce',endpoint),{mode:'cors',credentials:'omit',cache:'no-store'});if(!r.ok)throw new Error('nonce');const data=await r.json();nonce=data.nonce;}
    function showErrors(fields,message){
      form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
      form.querySelectorAll('.field-error').forEach(el=>el.textContent='');
      const entries=Object.entries(fields);
      errors.replaceChildren();const lead=document.createElement('p');lead.textContent=message||'Please check the highlighted fields.';errors.append(lead);
      if(entries.length){const list=document.createElement('ul');for(const [name,text] of entries){const input=form.elements.namedItem(name),target=document.querySelector('#'+name+'-error');if(input instanceof HTMLElement)input.setAttribute('aria-invalid','true');if(target)target.textContent=text;const item=document.createElement('li'),link=document.createElement('a');link.href='#'+name;link.textContent=text;link.addEventListener('click',e=>{e.preventDefault();input?.focus();});item.append(link);list.append(item);}errors.append(list);}
      errors.hidden=false;errors.focus();
    }
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(busy)return;
      status.textContent='';const data=new FormData(form),fields={};const name=String(data.get('name')||'').trim(),email=String(data.get('email')||'').trim(),message=String(data.get('message')||'').trim();
      if(!name)fields.name='Please enter your name.';
      if(!email)fields.email='Please enter your email address.';else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fields.email='Please check your email address.';
      if(!message)fields.message='Please tell us a little about the project.';
      if(Object.keys(fields).length){showErrors(fields);return;}
      if(!endpoint){showErrors({},`Online form delivery is not connected. Please email ${config.email}.`);return;}
      busy=true;button.disabled=true;button.textContent='Sending...';errors.hidden=true;
      let attempted=false,uncertain=false,attemptId='';
      try{
        await fetchNonce();
        attemptId=String(nonce).split('.')[1]||'';
        const payload={name,email,message,business:String(data.get('business')||'').trim(),profile:String(data.get('profile')||'').trim(),services:data.getAll('services'),timing:String(data.get('timing')||'').trim(),budget:String(data.get('budget')||'').trim(),website:String(data.get('website_confirm')||''),nonce};
        const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),30000);
        let response;try{attempted=true;response=await fetch(new URL('/enquiry',endpoint),{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify(payload),signal:controller.signal});}finally{clearTimeout(timer);}
        const result=await response.json().catch(()=>({}));
        if(!response.ok||!result.ok){if(result.fields){showErrors(result.fields);return;}if(result.error==='delivery_not_confirmed'||result.error==='nonce_used'){uncertain=true;showErrors({},`We could not confirm delivery. Please email ${config.email} and mention that you tried the form. Reference: ${result.id||attemptId}. Avoid resending until the result is checked.`);return;}attempted=false;showErrors({},result.message||`Your enquiry hasn't been sent. Please try again, or email us at ${config.email}.`);return;}
        sessionStorage.setItem('tdg-enquiry-receipt',JSON.stringify({id:result.id||'',time:Date.now()}));
        location.assign(config.thanks);
      }catch{uncertain=attempted;showErrors({},uncertain?`We could not confirm delivery. Please email ${config.email} and mention that you tried the form. Reference: ${attemptId}. Avoid resending until the result is checked.`:`Your enquiry hasn't been sent. Please try again, or email us at ${config.email}.`);nonce=null;}
      finally{busy=false;button.disabled=uncertain;button.textContent=uncertain?'Check delivery before retrying':'Send enquiry';}
    });
  }
  const thanks=document.querySelector('#thanks-heading');
  if(thanks){try{const receipt=JSON.parse(sessionStorage.getItem('tdg-enquiry-receipt')||'null');if(receipt?.id&&Date.now()-receipt.time<30*60*1000){thanks.textContent='Thanks for getting in touch.';document.querySelector('#thanks-status').textContent="We've received your enquiry. We'll review the details and get back to you to discuss the next step.";}}catch{}}
})();
