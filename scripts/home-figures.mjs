function symbolMarkup(index){
 if(index===0){
  return Array.from({length:6},(_,i)=>`<g data-step class="ticket-layer" transform="translate(${5+i*3} ${24-i*4}) rotate(-4 32 14)"><g>
   <path d="M2 2h55v7a4 4 0 0 0 0 8v7H2v-7a4 4 0 0 0 0-8z" fill="currentColor" stroke="white" stroke-width="1.5"/>
   <path d="M42 4v18" stroke="white" stroke-dasharray="2 2"/><path d="m23 5 2.1 4.7 5 .6-3.8 3.4 1.1 5-4.4-2.6-4.5 2.6 1.1-5-3.8-3.4 5.1-.6z" fill="white"/></g></g>`).join('');
 }
 if(index===1){
  return `<g class="microphone" transform="translate(8 4) rotate(32 22 22)" fill="currentColor"><rect x="12" y="0" width="19" height="25" rx="9"/><path d="M14 26h15l-5 18h-6z"/><path d="M14 8q7 5 15 0m-15 6q7 5 15 0" fill="none" stroke="white" stroke-width="1.6"/></g>`;
 }
 if(index===2){
  const impressions=[[6,2,-4],[12,15,4],[8,28,-5]];
  return impressions.map(([x,y,angle])=>`<g data-step class="stamp-layer" transform="translate(${x} ${y}) rotate(${angle} 34 10)"><g>
   <rect width="66" height="19" rx="2" stroke="white" stroke-width="1.6" fill="currentColor"/>
   <text x="33" y="14.1" text-anchor="middle" fill="white" style="font:14px HomeFigureStamp,Impact,sans-serif;letter-spacing:1px">SOLD OUT</text></g></g>`).join('');
 }
 // Draw the people back to front for natural overlap. Arrival order is independent of depth.
 const guests=[
  [37,2,.78,-8,3],[51,3,.82,7,7],[24,7,.84,-5,5],[62,10,.86,9,9],
  [42,12,.96,3,0],[15,16,.92,-9,8],[30,18,.98,-7,2],[56,19,.98,7,4],
  [44,27,1.08,-5,1],[69,27,.98,8,6]
 ];
 return guests.map(([x,y,scale,angle,order])=>`<g data-step data-order="${order}" class="person" transform="translate(${x} ${y}) rotate(${angle} 6 10) scale(${scale})"><g fill="currentColor" stroke="white" stroke-width="1.3"><circle cx="6" cy="5" r="4.6"/><path d="M-.6 20v-4.5a6.6 6.6 0 0 1 13.2 0V20z"/></g></g>`).join('');
}

export function homeFigures(statements, escape) {
  const items = statements.map((statement, index) => {
    const match = statement.match(/^([\d,]+\+?)(-capacity)? (.+)$/);
    if (!match) return '<li>'+escape(statement)+'</li>';
    const [, amount, capacity, label] = match;
    const unit = capacity ? '<small><span class="home-figure-join">‑</span>capacity</small>' : '';
    return `<li>
      <div class="home-figure-art"><svg viewBox="0 0 100 52" aria-hidden="true" focusable="false">${symbolMarkup(index)}</svg></div>
      <div class="home-figure-metric"><strong><span class="home-figure-amount">${escape(amount)}</span>${unit}</strong> <span class="home-figure-label">${escape(label)}</span></div>
    </li>`;
  });
  return '<ul class="home-figures" id="home-proof" aria-label="Triple Down in numbers">'+items.join('')+'</ul>';
}
