const KEY='ai-limits-v3',LIVE=['chatgpt','grok','claude'],host=document.getElementById('host'),bar=document.getElementById('float'),floatBtn=bar.querySelector('button');
let store={auto:true,on:IDS,read:{},at:null,live:[]};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.read)store={...store,...s,on:(s.on||[]).filter(i=>IDS.includes(i))};if(!store.on.length)store.on=IDS}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch{}};
// Two open widgets share one saved copy, so neither undoes the other's changes.
addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;try{const s=JSON.parse(e.newValue);store={...store,...s,on:s.on.filter(i=>IDS.includes(i))};if(!store.on.length)store.on=IDS;p.on=store.on;p.auto=store.auto;if(!w.set&&!w.up&&!w.o.checking)show()}catch{}});
const clock=t=>{const n=new Date(t);return (n.getHours()%12||12)+':'+p2(n.getMinutes())+' '+(n.getHours()<12?'AM':'PM')};
const ago=t=>{const m=Math.floor((Date.now()-t)/6e4);return m<1?'just now':m<60?m+'m ago':m<1440?Math.floor(m/60)+'h ago':Math.floor(m/1440)+'d ago'};
const problems={},asked={};
let noHelp=false;
// Pasted numbers count as old after 5 hours, or once one of their limits has reset.
const isOld=a=>Date.now()-a.t>5*36e5||['five','week'].some(k=>a[k]&&a[k][1]&&Date.now()>=a[k][1]+(a[k][2]?864e5:0));
const view=()=>{const d={};for(const id of IDS){const a=store.read[id],live=store.live.includes(id);
  if(problems[id]){d[id]={...problems[id],...(a?{last:Math.min(...['five','week'].filter(k=>a[k]).map(k=>a[k][0])),at:clock(a.t)}:{})}}
  else if(a)d[id]={five:a.five,week:a.week,used:a.used,paste:!live||a.src==='paste',age:ago(a.t),old:isOld(a)};
  else if(!LIVE.includes(id)||store.at||asked[id])d[id]={need:1}}
 return d};

host.innerHTML='<div class="w main" role="group" aria-label="AI limits"><div class="body"></div><div class="foot"><p></p><div><button type="button" class="gear" aria-label="Settings">Settings</button><button type="button" class="go"></button></div></div><span class="sr" role="status"></span></div>';
const el=host.firstChild,p={on:store.on,auto:store.auto},$=q=>el.querySelector(q);
const w={d:null,o:{app:1},c:false,p,body:$('.body'),when:$('.foot p'),btn:$('.go'),gear:$('.gear'),say:$('[role=status]')};
const show=()=>{if(w.up&&$('#paste')&&$('#paste').value)return;
 w.d=view();const on=p.on,n=on.filter(i=>w.d[i]&&w.d[i].old).length,m=on.filter(i=>MAKER[i]&&w.d[i]&&(w.d[i].need||w.d[i].out)).length;
 w.at=store.at?clock(store.at):'';w.o.fresh=!Object.keys(store.read).length&&!store.at&&!Object.keys(asked).length;w.o.empty=p.on.some(i=>MAKER[i])?'Press Connect to get your numbers':'Press Add to put in your numbers';w.o.note=w.o.checking?'':noHelp?'Helper is off':m?`${m} to connect`:n?`${n} to update`:p.auto&&p.on.some(i=>store.live.includes(i))?'Updates itself':'';draw(w)};
const win=()=>el.ownerDocument.defaultView||window;

const pause=ms=>new Promise(r=>{setTimeout(r,ms);if(win()!==window)win().setTimeout(r,ms)});
async function ask(ids,auto){try{const r=await fetch('/check',{method:'POST',headers:{'content-type':'application/json','x-ai-limits':'1'},body:JSON.stringify({ids,auto})});return r.ok?await r.json():null}catch{return null}}
// Updating by itself: ChatGPT and Grok every 5 minutes and Claude every 10, only while the widget is open. Failures wait longer each time, up to an hour.
const MIN=6e4,EVERY=id=>id==='claude'?10*MIN:5*MIN,due={},fails={};
for(const id of LIVE){const a=store.read[id];due[id]=a&&a.src==='live'?a.t+EVERY(id):0}
function take(ids,res,auto){
 for(const id of ids){asked[id]=1;const a=res&&res[id],had=store.read[id],good=a&&(a.five||a.week),bad=!res||a&&!good&&!a.missing;
  fails[id]=bad?(fails[id]||0)+1:0;due[id]=Date.now()+Math.min(60*MIN,EVERY(id)*2**fails[id]);
  // A limit that resets sooner than that gets checked right after, so the AI isn't passed over as old.
  if(good)for(const k of ['five','week']){const s=a[k]&&!a[k][2]&&a[k][1];if(s>Date.now())due[id]=Math.min(due[id],s+15e3)}
  // One missed automatic check doesn't hide a recent number.
  if(auto&&bad&&!(a&&a.out)&&had&&!isOld(had)&&Date.now()-had.t<30*MIN)continue;
  delete problems[id];
  if(good){const t=a.t||Date.now();if(!had||t>=had.t||had.t>Date.now())store.read[id]={five:a.five,week:a.week,src:'live',t,used:null};if(!store.live.includes(id))store.live.push(id)}
  else if(a&&a.missing||!res)store.live=store.live.filter(i=>i!==id);
  else if(a)problems[id]={[a.out?'out':'fail']:1,why:a.why}}
 if(!auto||res&&ids.some(i=>res[i]&&(res[i].five||res[i].week)))store.at=Date.now();
 noHelp=!res;save()}
// Checks again shortly, starting the waits over: after waking from sleep, or when the internet or the helper is back.
const soon=s=>{for(const id of LIVE)if(store.live.includes(id)||fails[id]){fails[id]=0;due[id]=Math.min(due[id],Date.now()+s*1000)}};
let quiet=false;
async function auto(){if(!p.auto||quiet||w.o.checking||location.protocol!=='http:')return;
 const now=Date.now(),ids=LIVE.filter(i=>p.on.includes(i)&&(now>=due[i]||due[i]-now>61*MIN));if(!ids.length)return;
 quiet=true;const res=await ask(ids,true);quiet=false;take(ids,res,true);if(!w.set&&!w.up&&!w.o.checking)show()}

async function check(){
 const ids=p.on.filter(i=>LIVE.includes(i));
 if(!ids.length){store.at=Date.now();save();show();w.say.textContent='Press Update on each AI';return}
 w.o.checking=1;w.o.only=ids;w.say.textContent='Checking '+ids.map(i=>NAMES[i]).join(' and ');show();
 const t0=Date.now(),res=await ask(ids);
 await pause(Math.max(0,900-(Date.now()-t0)));
 take(ids,res,false);w.o.checking=0;w.o.only=null;show();
 w.say.textContent=spoken(leader(w.d,p.on),p.on)}

// Opening with Windows. The switch shows only where the helper can do it.
let setting=false;
async function startup(on){if(setting)return;setting=true;let s=null;
 try{const r=await fetch('/startup',{method:'POST',headers:{'content-type':'application/json','x-ai-limits':'1'},body:JSON.stringify({on})});if(r.ok)s=await r.json()}catch{}
 setting=false;const f=on!==undefined&&w.set;p.start=s?s.can?s.on:null:p.start;p.why=on===undefined?'':s?s.why||'':'The widget\u2019s helper stopped.';
 if(w.set){show();if(f&&$('[data-start]'))$('[data-start]').focus()}}

// Connecting: the helper does the work, and this card follows it.
async function link(id,start){try{const r=await fetch('/connect',{method:'POST',headers:{'content-type':'application/json','x-ai-limits':'1'},body:JSON.stringify({id,start})});return r.ok?await r.json():null}catch{return null}}
const card=s=>{const f=el.contains(el.ownerDocument.activeElement)&&el.ownerDocument.activeElement.matches('[data-connect]');if(JSON.stringify(s)===JSON.stringify(w.con)&&$('.con'))return;w.con=s;draw(w);if(f)$('[data-connect]').focus()};
async function open(id){w.up=id;w.con=MAKER[id]?{}:null;show();if(!w.con){$('#paste').focus();return}$('[data-connect]').focus();
 if(id==='chatgpt')return;const s=await link(id,false);if(w.up===id&&w.con&&s){card(s.state==='failed'||s.state==='done'?{installed:s.installed}:s);if(s.state==='installing'||s.state==='signin')follow(id)}}
let following='';
async function follow(id){if(following===id)return;following=id;
 for(;;){await pause(1000);const s=await link(id,false);
  if(!s){if(w.up===id&&w.con)card({why:'The widget\u2019s helper stopped. Close the widget and open it again.'});break}
  if(w.up===id&&w.con)card(s);
  if(s.state==='done'){const res=await ask([id]);take([id],res,false);if(w.up===id)back();else if(!w.up&&!w.set)show();w.say.textContent=NAMES[id]+' connected';break}
  if(s.state!=='installing'&&s.state!=='signin')break}
 following=''}
async function connect(){const id=w.up;if($('[data-connect]').getAttribute('aria-disabled')==='true')return;
 if(id==='chatgpt'){back();check();return}
 card({...w.con,state:w.con.installed?'signin':'installing',why:undefined});const s=await link(id,true);
 if(!s){card({why:'The widget\u2019s helper stopped. Close the widget and open it again.'});return}if(w.up===id&&w.con)card(s);follow(id)}

const back=()=>{const f=w.up?`[data-update=${w.up}]`:'.gear';w.set=false;w.up=null;w.con=null;p.why='';show();($(f)||w.gear).focus()};
w.gear.onclick=()=>{if(w.o.checking)return;w.set=true;show();$('.sw button').focus();startup()};
w.btn.onclick=()=>{if(w.set||w.up)return w.up&&$('#paste')&&($('#paste').value=''),back();if(!w.o.checking)check()};
el.onkeydown=e=>{if(e.key==='Escape'&&(w.set||w.up)){if($('#paste'))$('#paste').value='';back()}};
w.body.onclick=e=>{
 const u=e.target.closest('[data-update]');if(u){open(u.dataset.update);return}
 if(e.target.closest('[data-connect]')){connect();return}
 if(e.target.closest('[data-paste]')){w.con=null;draw(w);$('#paste').focus();return}
 if(e.target.closest('[data-start]')){startup(!p.start);return}
 if(e.target.closest('[data-auto]')){store.auto=p.auto=!p.auto;save();show();$('[data-auto]').focus();return}
 const b=e.target.closest('[data-ai]');if(!b)return;const i=b.dataset.ai,y=p.on.includes(i);if(y&&p.on.length===1)return;
 store.on=p.on=IDS.filter(x=>x===i?!y:p.on.includes(x));save();show();$(`[data-ai=${i}]`).focus()};
w.body.oninput=e=>{if(e.target.id!=='paste'||!w.up)return;const box=e.target,a=readUsage(w.up,box.value);
 if(!a){$('.err').textContent=box.value.trim()&&(e.inputType==='insertFromPaste'||box.value.length>60)?'No limits found in that. Copy the whole usage page and try again.':'';if(e.inputType==='insertFromPaste')box.select();return}
 if(e.inputType!=='insertFromPaste'&&!/\n\n$/.test(box.value))return;
 const id=w.up;delete problems[id];store.read[id]={...a,src:'paste',t:Date.now()};store.at=store.at||Date.now();save();box.value='';back();w.say.textContent=NAMES[id]+' updated'};

// Fits the widget to its window. A short window gets the compact view.
function fit(){const v=win(),floating=v!==window,H=v.innerHeight-(floating||bar.hidden?0:bar.offsetHeight),c=H<230,W0=c?280:320,H0=c?120:400;
 el.style.zoom=Math.max(.5,Math.min(v.innerWidth/W0,H/H0));if(c!==w.c){w.c=c;el.className='w '+(c?'compact':'main');w.gear.textContent=c?'Set':'Settings';show()}}

// Chrome's floating window stays above other apps.
const can='documentPictureInPicture' in window;bar.hidden=!can;
const note=document.getElementById('floating');
floatBtn.onclick=async()=>{const f=await documentPictureInPicture.requestWindow({width:320,height:400});
 for(const s of document.querySelectorAll('style'))f.document.head.append(s.cloneNode(true));
 f.document.title='AI limits';f.document.documentElement.lang='en';f.document.body.className='app';f.document.body.append(host);bar.hidden=true;note.hidden=false;fit();
 f.addEventListener('resize',fit);f.addEventListener('pagehide',()=>{document.body.prepend(host);bar.hidden=false;note.hidden=true;fit();beat(++life)})};
addEventListener('resize',fit);

// Tells the helper the widget is open, so it can stop itself when it closes.
// After an update the page is a different one, so the widget reloads, once nothing is open or floating.
let page='',stale=false;
if(location.protocol==='http:')startup(),new EventSource('/open').onmessage=e=>{stale=!!page&&e.data!==page;page=page||e.data;if(noHelp)soon(1)};
addEventListener('online',()=>soon(5));
// Chrome ignores the size it is asked for when it is already running. This does nothing in an ordinary tab.
if(outerWidth>700)resizeTo(352,500);
// Opening the widget again replaces the one already open, unless that one is in use. An ordinary browser tab stays out of this.
const boxed=()=>matchMedia('(display-mode:standalone)').matches,born=Date.now()+Math.random();
if('BroadcastChannel' in window&&location.protocol==='http:'){const line=new BroadcastChannel('ai-limits-window');
 line.onmessage=e=>{if(e.data>born&&boxed()&&!w.up&&!following&&win()===window)close()};
 if(boxed()&&performance.getEntriesByType('navigation')[0]?.type==='navigate')line.postMessage(born)}
show();fit();live(w,900);
// Closing the floating window stops its timers, so the beat starts again in this one.
let life=0,trying=false,awake=Date.now();
// Reloading while the helper is down would leave Chrome's error page, so the helper has to answer first.
const idle=()=>stale&&!w.up&&!w.set&&!w.o.checking&&win()===window;
async function renew(){if(trying||!idle())return;trying=true;try{const r=await fetch('/',{cache:'no-store'});if(r.ok&&await r.text()&&idle())location.reload()}catch{}trying=false}
function beat(me,n=0){if(me!==life)return;if(stale)renew();
 // A long gap means the computer slept. Give the internet a moment to come back.
 if(Date.now()-awake>15e4)for(const id of LIVE){fails[id]=0;due[id]=Date.now()+2e4}awake=Date.now();tick(el);auto();if(n%30===0&&!w.set&&!w.up&&!w.o.checking&&!$('.dog .on[data-pose]:not([data-pose=stand])'))show();win().setTimeout(()=>beat(me,n+1),1000)}
beat(life);
