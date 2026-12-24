const H=3600,D=86400,M=60,at=s=>Date.now()+s*1000;
// SAMPLE NUMBERS. Each limit is [percent left, reset time].
const base=()=>({
 claude:{five:[62,at(2*H+14*M)],week:[41,at(3*D+6*H)]},
 chatgpt:{five:[88,at(4*H+2*M)],week:[73,at(5*D+11*H)]},
 gemini:{five:[46,at(47*M)],week:[55,at(2*D+19*H)]},
 grok:{week:[34,at(D+8*H)],used:[['Chat',38],['Imagine',19],['Voice',9]]}});
const mod=f=>{const d=base();f(d);return d};
const STATES=[
 ['Normal',base()],
 ['Nearly used up',mod(d=>d.gemini.five=[8,at(47*M)])],
 ['Fully used',mod(d=>d.claude.five=[0,at(H+12*M)])],
 ['Checking now',base(),{checking:1}],
 ['Signed out of one AI',mod(d=>d.gemini={out:1})],
 ['One AI couldn\u2019t be read',mod(d=>d.grok={fail:1,last:34,at:'12:10 AM'})],
 ['First open',null],
 ['Settings',base(),{set:1}],
 ['Three AIs shown',base(),{on:['claude','chatgpt','grok']}],
 ['Light version',mod(d=>d.gemini.five=[8,at(47*M)]),{light:1}]];

const clock=()=>{const n=new Date();return (n.getHours()%12||12)+':'+p2(n.getMinutes())+' '+(n.getHours()<12?'AM':'PM')};
function mount(parent,d,o,c,p){
 const win=document.createElement('div');win.className='win'+(o.light?' lt':'');
 win.innerHTML=`<div class="bar" aria-hidden="true"><span>AI limits</span><span>\u2013\u2002\u25a1\u2002\u00d7</span></div><div class="w ${c?'compact':'main'}" role="group" aria-label="AI limits, ${c?'compact':'main'} view"><div class="body"></div><div class="foot"><p></p><div><button type="button" class="gear" aria-label="Settings">${c?'Set':'Settings'}</button><button type="button" class="go"></button></div></div><span class="sr" role="status"></span></div>`;
 parent.append(win);
 const w={d,o:{...o},c,at:d?'1:24 AM':'',body:win.querySelector('.body'),when:win.querySelector('.foot p'),btn:win.querySelector('.go'),gear:win.querySelector('.gear'),p,set:o.set,say:win.querySelector('[role=status]')};
 p.ws.push(w);draw(w);live(w,700+Math.random()*2500);
 w.gear.onclick=()=>{if(w.o.checking)return;w.set=true;draw(w);w.body.querySelector('.sw button').focus()};
 w.body.onclick=e=>{if(e.target.closest('[data-start]')){p.start=!p.start;p.ws.forEach(draw);w.body.querySelector('[data-start]').focus();return}if(e.target.closest('[data-auto]')){p.auto=!p.auto;p.ws.forEach(draw);w.body.querySelector('[data-auto]').focus();return}const b=e.target.closest('[data-ai]');if(!b)return;const i=b.dataset.ai,y=p.on.includes(i);if(y&&p.on.length===1)return;
  p.on=IDS.filter(x=>x===i?!y:p.on.includes(x));if(p.save)try{localStorage.setItem(KEY,p.on.join())}catch{}
  p.ws.forEach(draw);w.body.querySelector(`[data-ai=${i}]`).focus()};
 win.onkeydown=e=>{if(e.key==='Escape'&&w.set){w.set=false;draw(w);w.gear.focus()}};
 w.btn.onclick=()=>{if(w.set){w.set=false;draw(w);w.gear.focus();return}if(w.o.checking)return;w.o.checking=1;w.say.textContent='Checking '+group(p.on);draw(w);
  setTimeout(()=>{w.o.checking=0;w.d=w.d||base();w.at=clock();draw(w);w.say.textContent=spoken(leader(w.d,p.on),p.on)},1800)}}

const KEY='ai-limits-shown';let saved=null;try{saved=(localStorage.getItem(KEY)||'').split(',').filter(i=>IDS.includes(i))}catch{}
const root=document.getElementById('states');
for(const [name,d,o={}] of STATES){const s=document.createElement('section');s.innerHTML='<h2></h2><div class="pair"></div>';s.firstChild.textContent=name;root.append(s);const save=name==='Normal',p={auto:true,start:false,on:o.on||(save&&saved&&saved.length?saved:IDS),save,ws:[]};mount(s.lastChild,d,o,false,p);mount(s.lastChild,d,o,true,p)}
setInterval(()=>tick(document),1000);
