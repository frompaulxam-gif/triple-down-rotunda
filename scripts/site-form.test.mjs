import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Execute the shipped form controller with a small DOM contract. This verifies
// outcome handling without a browser, network request or actual email send.
const source=fs.readFileSync(new URL('../src/site.js',import.meta.url),'utf8');
const id='12345678-1234-4123-8123-123456789abc';
const nonce=`1793220000000.${id}.${'A'.repeat(43)}`;
class Element {
  constructor(){this.events={};this.children=[];this.textContent='';this.hidden=true;this.disabled=false;this.attributes={};}
  addEventListener(name,fn){this.events[name]=fn;}
  append(...items){this.children.push(...items);}
  replaceChildren(){this.children=[];}
  setAttribute(name,value){this.attributes[name]=value;}
  removeAttribute(name){delete this.attributes[name];}
  focus(){this.focused=true;}
}
function harness(post,{storageBlocked=false,nonceResponse,values={},manualTimers=false}={}){
  const button=new Element(),errors=new Element(),status=new Element(),form=new Element();
  button.disabled=true;
  form.dataset={endpoint:'https://enquiry.example'};
  const fields={name:'Paul',email:'paul@example.com',message:'A real project enquiry',business:'Demo venue',businessType:'Bar or restaurant',stage:'Open and want to grow',...values};
  const inputs=Object.fromEntries(Object.keys(fields).map(key=>[key,new Element()]));
  form.elements={namedItem:name=>inputs[name]};
  form.querySelector=selector=>selector.includes('submit')?button:status;
  form.querySelectorAll=()=>[];
  const config=new Element();config.textContent=JSON.stringify({email:'nico@tripledown.group',home:'../',thanks:'thanks/'});
  const document={querySelector:selector=>({'#site-config':config,'.enquiry-form':form,'#form-errors':errors}[selector]||null),querySelectorAll:()=>[],createElement:()=>new Element()};
  const requests=[],stored=new Map(),navigations=[],timers=new Map();let timerID=0;
  const context={document,HTMLElement:Element,URL,AbortController,setTimeout:manualTimers?(fn,ms)=>{timers.set(++timerID,{fn,ms});return timerID;}:setTimeout,clearTimeout:manualTimers?id=>timers.delete(id):clearTimeout,Date,location:{href:'https://site.example/contact/',assign:url=>navigations.push(url)},sessionStorage:{setItem:(key,value)=>{if(storageBlocked)throw new Error('blocked');stored.set(key,value);},getItem:key=>stored.get(key)||null},FormData:class{get(key){return fields[key]||'';}getAll(){return [];}},fetch:async(url,options)=>{requests.push({url:String(url),options});if(String(url).endsWith('/nonce'))return nonceResponse||{ok:true,json:async()=>({ok:true,nonce})};return post;}};
  vm.runInNewContext(source,context);
  return {button,errors,status,fields,requests,stored,navigations,timers,submit:()=>form.events.submit({preventDefault(){}})};
}
const text=element=>[element.textContent,...element.children.map(text)].join(' ');
test('matching relay acceptance saves the reference and opens thanks exactly once',async()=>{
  const h=harness({ok:true,json:async()=>({ok:true,id})});await h.submit();await h.submit();
  assert.equal(h.requests.length,2);assert.deepEqual(h.navigations,['thanks/']);assert.equal(h.button.disabled,true);
  assert.equal(JSON.parse(h.stored.get('tdg-enquiry-receipt')).id,id);
});
for(const [name,post] of [
  ['unreadable JSON',{ok:true,json:async()=>{throw new Error('truncated');}}],
  ['unrecognised proxy response',{ok:false,json:async()=>({error:'upstream_error'})}],
  ['missing confirmation',{ok:true,json:async()=>({})}],
  ['wrong reference',{ok:true,json:async()=>({ok:true,id:'another-reference'})}],
  ['relay acknowledgement lost',{ok:false,json:async()=>({ok:false,error:'delivery_not_confirmed',id})}],
  ['replayed attempt',{ok:false,json:async()=>({ok:false,error:'nonce_used'})}],
])test(`${name} remains uncertain and cannot be submitted again`,async()=>{
  const h=harness(post);await h.submit();await h.submit();
  assert.match(text(h.errors),/could not confirm delivery/);assert.match(text(h.errors),new RegExp(id));
  assert.equal(h.button.disabled,true);assert.equal(h.requests.length,2);assert.equal(h.fields.message,'A real project enquiry');assert.deepEqual(h.navigations,[]);
});
test('a known pre-send validation rejection allows a corrected retry',async()=>{
  const h=harness({ok:false,json:async()=>({ok:false,error:'invalid_fields',fields:{email:'Enter a valid email address.'}})});await h.submit();
  assert.equal(h.button.disabled,false);assert.match(text(h.errors),/valid email/);assert.equal(h.fields.message,'A real project enquiry');
});
test('blocked session storage cannot turn a confirmed send into a retry',async()=>{
  const h=harness({ok:true,json:async()=>({ok:true,id})},{storageBlocked:true});await h.submit();await h.submit();
  assert.match(h.status.textContent,/two working days/);assert.equal(h.button.textContent,'Enquiry sent');assert.equal(h.button.disabled,true);assert.equal(h.requests.length,2);
});
test('local required-field errors do not contact the delivery service',async()=>{
  const h=harness(null,{values:{name:'',email:'invalid',message:''}});await h.submit();
  assert.equal(h.requests.length,0);assert.match(text(h.errors),/Please enter your name/);assert.match(text(h.errors),/Please check your email/);
});
test('a failed nonce request is safely retryable without any POST',async()=>{
  const h=harness(null,{nonceResponse:{ok:false}});await h.submit();
  assert.equal(h.requests.length,1);assert.equal(h.button.disabled,false);assert.match(text(h.errors),/hasn't been sent/);
});
test('a stalled nonce body times out before POST and permits retry',async()=>{
  const h=harness(null,{manualTimers:true,nonceResponse:{ok:true,json:()=>new Promise(()=>{})}}),pending=h.submit();
  await Promise.resolve();assert.equal(h.requests.length,1);
  const timer=[...h.timers.values()][0];assert.equal(timer.ms,10000);timer.fn();await pending;
  assert.equal(h.button.disabled,false);assert.match(text(h.errors),/hasn't been sent/);assert.equal(h.requests.length,1);assert.equal(h.timers.size,0);
});
test('a stalled POST body times out as uncertain without offering a resend',async()=>{
  const h=harness({ok:true,json:()=>new Promise(()=>{})},{manualTimers:true}),pending=h.submit();
  for(let i=0;i<12&&h.requests.length<2;i++)await Promise.resolve();
  assert.equal(h.requests.length,2);const timer=[...h.timers.values()][0];assert.equal(timer.ms,30000);timer.fn();await pending;await h.submit();
  assert.equal(h.button.disabled,true);assert.match(text(h.errors),/could not confirm delivery/);assert.match(text(h.errors),new RegExp(id));assert.equal(h.requests.length,2);assert.equal(h.timers.size,0);
});
