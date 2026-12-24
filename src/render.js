const NAMES={claude:'Claude',chatgpt:'ChatGPT',gemini:'Gemini',grok:'Grok',muse:'Muse'},IDS=Object.keys(NAMES).filter(i=>i!=='muse'),LOW=15;
// Limits to expect before an AI has been read. A reading shows whatever limits it holds.
// Muse is hidden for now. Remove the filter above to show it again.
const LIMITS={claude:['five','week'],chatgpt:['five','week'],gemini:['five','week'],grok:['week'],muse:['week']};
const kinds=(id,a)=>a&&(a.five||a.week)?['five','week'].filter(k=>a[k]):LIMITS[id];
const size=(id,a)=>id==='muse'?27:a&&a.need?41:kinds(id,a).length>1||a&&a.used||a&&(a.out||a.fail)?58:41;
const p2=n=>String(n).padStart(2,'0');
const fmt=s=>{const m=Math.max(0,Math.ceil(s/60)),d=Math.floor(m/1440),h=Math.floor(m%1440/60);return m===0?'now':d?d+'d '+h+'h':h+'h '+p2(m%60)+'m'};
// A limit is [percent left, reset time in ms or null, true when only the date is known]. The widget shows what is used.
const days=t=>{const a=new Date(t),b=new Date();a.setHours(0,0,0,0);b.setHours(0,0,0,0);return Math.round((a-b)/864e5)};
const until=(t,rough)=>t==null?'--':rough?(days(t)>0?days(t)+'d':days(t)===0?'today':'now'):fmt((t-Date.now())/1000);
const time=x=>`<time data-end="${x[1]??''}"${x[2]?' data-rough':''}>${until(x[1],x[2])}</time>`;
const tick=root=>{for(const t of root.querySelectorAll('time')){const s=until(t.dataset.end?+t.dataset.end:null,'rough' in t.dataset);if(t.textContent!==s)t.textContent=s}};
const used=n=>100-n;
const low=n=>n>0&&n<=LOW;
const pct=(n,inv)=>`<span class="v${inv?' inv':''}"><b${n===100?' class="f"':''}><span>${n}</span></b><i>%</i></span>`;
const blank='<span class="v off" aria-hidden="true"><b>8</b><i>%</i></span>';
// One block is 5%. The last lit block is cut to the exact percent.
const meter=(n,w=143,h=10,k=20)=>{const s=w/k,b=s-1.4;let g='',o='';
 for(let i=0;i<k;i++){g+=`M${(i*s).toFixed(2)} 0h${b.toFixed(2)}v${h}h-${b.toFixed(2)}z`;const f=Math.min(1,Math.max(0,n*k/100-i));if(f>0)o+=`M${(i*s).toFixed(2)} 0h${(b*f).toFixed(2)}v${h}h-${(b*f).toFixed(2)}z`}
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="gh" d="${g}"/><path class="on" d="${o}"/></svg>`};
const sweep=(w=143,h=10,k=20)=>{const s=w/k;let g='',o='';for(let i=0;i<k;i++)g+=`M${(i*s).toFixed(2)} 0h${(s-1.4).toFixed(2)}v${h}h-${(s-1.4).toFixed(2)}z`;for(let i=0;i<k/5;i++)o+=`M${(i*s).toFixed(2)} 0h${(s-1.4).toFixed(2)}v${h}h-${(s-1.4).toFixed(2)}z`;
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="gh" d="${g}"/><g class="run" style="transform-box:view-box"><path class="on" d="${o}"/></g></svg>`};
// The dog. Each pose is one LCD frame, and moves swap frames.
const HEAD=e=>`<path fill-rule="evenodd" d="M8 2H20V19H8V17.500H1V8H8Z${e?'M11 7V11H14V7Z':'M10 9V10.300H15V9Z'}M1 11.200H4V9.800H1ZM5 14.200H10V13H5Z"/><path d="M21.500 2H25L28.500 6V17H23.500L21.500 15Z"/>`;
const TAIL={up:'M37 21 41 16V0H43.500V17L42 21ZM45 0 54 5.500 45 11Z',l:'M37 21 39.500 16 34.500 1.500 37 .7 42.300 16.500 42 21ZM38.600 .5 48.800 2.700 42 10.800Z',r:'M37 21 41 16 45.500 1 48 1.800 43.500 17 42 21ZM49.500 2.200 56.500 10.200 46.200 12.800Z'};
const LEGS='M13 30.500H17.500V41H11.500V38.500H13ZM20 30.500H24.500V41H18.500V38.500H20ZM31 30.500H35.500V41H29.500V38.500H31ZM37.500 30.500H42V41H36.500V38.500H37.500Z';
const P=(d,c='')=>`<path${c?` class="${c}"`:''} d="${d}"/>`,G=(t,h)=>`<g transform="${t}">${h}</g>`;
const stand=(eye=1,t='up',head='')=>G(head||'rotate(0)',HEAD(eye))+P('M13 20.500H42V31H13Z')+P(TAIL[t])+P(LEGS);
const sit=(eye=1,t='up')=>HEAD(eye)+P('M13 20.500H26L40 31V41H24V38.500H27L17.500 32V41H11.500V38.500H13Z')+G('translate(0 17)',P(TAIL[t]));
const lie=eye=>G('translate(0 17)',HEAD(eye))+P('M30 27H42V41H3V38H21L30 36Z')+G('translate(0 7)',P(TAIL.up));
const POSE={stand:()=>stand(),blink:()=>stand(0),wl:()=>stand(1,'l'),wr:()=>stand(1,'r'),tilt:()=>stand(1,'up','rotate(-11 20 18)'),hop:()=>G('translate(0 -4)',stand(1,'l')),
 sit:()=>sit(),sitb:()=>sit(0),sl:()=>sit(1,'l'),sr:()=>sit(1,'r'),lie:()=>lie(1),nap:()=>lie(0)};
const rep=(n,...f)=>Array(n).fill(f).flat();
const MOVES={
 wag:rep(5,['wl',150],['wr',150]),
 sit:[['sit',1500],['sitb',150],['sit',900],...rep(3,['sl',160],['sr',160]),['sit',900]],
 lie:[['sit',400],['lie',1300],['nap',1800],['lie',500],['sit',400]],
 blink:[['blink',140],['stand',180],['blink',140]],
 tilt:[['tilt',900],['blink',140],['tilt',500]],
 hop:[['hop',150],['stand',150],['hop',150],['stand',250],...rep(2,['wl',150],['wr',150])]};
const BAG=['wag','wag','sit','sit','lie','blink','tilt','hop'];
const dog=(w,run)=>`<svg class="dog" width="${w}" height="${Math.round(w*.76)}" viewBox="0 0 54 41" aria-hidden="true"><g class="on">${run?HEAD(1)+P('M13 20.500H42V31H13Z')+P(TAIL.up)+P(LEGS,'fa')+P('M13 30.500H18L14 41H7V38.500H10ZM20 30.500H25L28 41H22ZM31 30.500H36L32 41H25V38.500H28ZM37 30.500H42L47 41H41Z','fb'):POSE.stand()}</g></svg>`;
const still=matchMedia('(prefers-reduced-motion:reduce)'),wait=ms=>new Promise(r=>setTimeout(r,ms));
async function live(w,first){let last='';await wait(first);
 for(;;){
  let m;do m=BAG[Math.floor(Math.random()*BAG.length)];while(m===last);last=m;
  const g=w.body.querySelector('.dog .on');
  if(g&&!w.o.checking&&!still.matches&&!document.hidden){
   for(const [p,ms] of MOVES[m]){if(!g.isConnected||still.matches)break;g.dataset.pose=p;g.innerHTML=POSE[p]();await wait(ms)}
   if(g.isConnected){g.dataset.pose='stand';g.innerHTML=POSE.stand()}}
  await wait(1800+Math.random()*4200)}}

// An AI's number is its fullest limit, because that one stops you first. The top spot goes to the AI with the most room there. Muse only leads when no other AI has a number.
const tight=a=>!a||a.out||a.fail||a.need?null:['five','week'].filter(k=>a[k]).map(k=>({k,n:a[k][0],s:a[k][1]??Infinity,x:a[k]})).sort((x,y)=>x.n-y.n||y.s-x.s)[0];
const leader=(d,on)=>{const all=on.filter(id=>d[id]&&!d[id].old).map(id=>({id,...tight(d[id])})).filter(x=>x.k),main=all.filter(x=>x.id!=='muse');return (main.length?main:all).sort((x,y)=>y.n-x.n||x.s-y.s)[0]};
const spoken=(L,on)=>!L?'No readings':L.n===0?(on.length>1?`All used up. ${NAMES[L.id]} is back first`:NAMES[L.id]+' is used up'):`${on.length>1?`Use ${NAMES[L.id]} next. Its`:NAMES[L.id]+'\u2019s'} fullest limit is ${used(L.n)}% used`;
const group=on=>on.length===1?NAMES[on[0]]:'All '+['','','two','three','four','five'][on.length];

function hero(d,o,c,on){
 if(o.checking)return `<div class="hero"><span class="tag">Checking</span><span class="nm">${o.only&&o.only.length>1?o.only.length+' AIs':group(o.only||on)}</span>${c?'':'<span class="note">This takes a few seconds</span>'}${dog(c?34:56,1)}${blank}</div>`;
 if(!d||o.fresh)return `<div class="hero wide"><span class="tag o">Not checked yet</span>${c?'':`<span class="nm">${group(on)}</span>`}<span class="note">Press Check all to see your usage</span>${dog(c?36:56).replace('class="dog"','class="dog" style="left:auto;right:0"')}</div>`;
 const L=leader(d,on);
 if(!L)return `<div class="hero wide"><span class="tag o">No readings</span><span class="note">${o.empty||'Sign in or check all again'}</span></div>`;
 const none=L.n===0,k=L.k==='five'?'5-hour':'week',w=none?'first one back':c?'fullest: '+k:'Fullest limit: '+k;
 return `<div class="hero" style="--c:var(--${L.id})"><span class="tag">${none?'Used up':on.length>1?'Use next':'Used'}</span><span class="nm">${NAMES[L.id]}</span><span class="note">${c?w+'<br>resets '+time(L.x):w+', resets in '+time(L.x)}</span>${none?'':dog(c?36:56)}${pct(used(L.n))}</div>`}

const line=(k,x,o)=>{const lab=k==='five'?'5-hour':'Week';
 if(o.checking)return `<div class="l"><span class="k">${lab}</span>${sweep()}${blank}<span class="x"></span></div>`;
 if(!x)return `<div class="l"><span class="k">${lab}</span>${meter(0)}${blank}<span class="x"></span></div>`;
 return `<div class="l"><span class="k">${lab}</span>${meter(used(x[0]))}${pct(used(x[0]),x[0]<=LOW)}${time(x)}</div>`};

// AIs with a company tool that shares their limits. The others are pasted in.
const MAKER={claude:['Claude Code','Anthropic','About 300 MB'],chatgpt:['ChatGPT app','OpenAI'],grok:['Grok Build','xAI','Large: about 1.7 GB']};
// Numbers the person pastes in show their age and an update button.
const paste=(id,a)=>`<span class="pa">${a.age?`<small>${a.age}</small>`:''}<button type="button" class="up" data-update="${id}" aria-label="${MAKER[id]?'Connect '+NAMES[id]:(a.need?'Add ':'Update ')+NAMES[id]+' numbers'}">${MAKER[id]?'Connect':a.need?'Add':'Update'}</button></span>`;
// Resets the person has saved up and can use early: [how many, when the first one expires or null].
const has=a=>a&&a.resets&&!(a.resets[1]&&a.resets[1]<=Date.now());
const resetNote=(a,o)=>has(a)&&!o.checking?`<span class="sv"><b>${a.resets[0]}</b> ${a.resets[0]===1?'reset':'resets'} to use${a.resets[1]?`, ${a.resets[0]===1?'':'first '}ends ${new Date(a.resets[1]).toLocaleDateString('en-US',{month:'short',day:'numeric'})}`:''}</span>`:'';
function row(id,a,o){const c=`style="--c:var(--${id})"`,nm=`<span class="nm">${NAMES[id]}</span>`,muse=id==='muse';
 const lims=kinds(id,a),short=size(id,o.checking&&a&&a.need?null:a)===41;
 if(a&&a.need&&!o.checking)return `<div class="r ${muse?'m':'s'}" ${c}><div class="t">${nm}${paste(id,a)}</div>${muse?'':`<p class="msg" style="color:var(--mid)">${MAKER[id]?'Connect once, then it updates itself':'Can\u2019t connect. You can paste its numbers'}</p>`}</div>`;
 if(muse&&a&&a.paste&&!o.checking)return `<div class="r m wide" ${c}>${line('week',a.week||a.five,o).replace('<span class="k">Week</span>',nm)}${paste(id,{})}</div>`;
 if(muse){if(a&&a.out||a&&a.fail)return `<div class="r m" ${c}><div class="one">${nm}<span class="tag o">${a.out?'Signed out':'No reading'}</span></div></div>`;
  return `<div class="r m" ${c}>${line('week',a&&a.week,o).replace('<span class="k">Week</span>',nm+'<span class="sr">week</span>').replace('</span><span class="sr">week</span>','<span class="sr"> week</span></span>')}</div>`}
 if(short&&a&&(a.out||a.fail)&&!o.checking)return `<div class="r s" ${c}><div class="t">${nm}<span class="tag o">${a.out?'Signed out':'No reading'}</span>${o.app?paste(id,{need:1}):''}</div><p class="msg">${a.out?'Sign in to '+NAMES[id]+' again.':'Couldn\u2019t read '+NAMES[id]+'. Check all to try again.'}</p></div>`;
 if(a&&a.out&&!o.checking)return `<div class="r" ${c}><div class="t">${nm}<span class="tag o">Signed out</span>${o.app?paste(id,{need:1}):''}</div><p class="msg">Press Connect to sign in again.</p></div>`;
 if(a&&a.fail&&!o.checking)return `<div class="r" ${c}><div class="t">${nm}<span class="tag o">No reading</span>${o.app?paste(id,{need:1}):''}</div><p class="msg">${a.why||`Couldn\u2019t read ${NAMES[id]}. Check all to try again.`}</p><p class="msg">${a.last==null?'':`Last seen: ${used(a.last)}% used at ${a.at}`}</p></div>`;
 let tag='';if(a&&!o.checking){const t=tight(a);if(a.old)tag='<span class="tag o">Old</span>';else tag=t.n===0?'<span class="tag">Used up</span>':low(t.n)?'<span class="tag">High</span>':''}
 let h=`<div class="r${short?' s':''}" ${c}><div class="t"><span class="nt">${nm}${a&&a.paste&&!o.checking?tag:''}${resetNote(a,o)}</span>${a&&a.paste&&!o.checking?paste(id,a):tag}</div>`+lims.map(k=>line(k,a&&a[k],o)).join('');
 if(id==='grok'&&a&&a.used&&!o.checking)h+=`<div class="use"><span>Used <b>${a.used.reduce((s,x)=>s+x[1],0)}%</b></span>${a.used.map(x=>`<span>${x[0]} <b>${x[1]}%</b></span>`).join('')}</div>`;
 return h+'</div>'}

function cell(id,a,o,wide){const W=wide?143:42,K=wide?20:10;const nm=`<span class="nm">${NAMES[id]}</span>`,c=`style="--c:var(--${id})"`;
 if(o.checking)return `<div class="q" ${c}>${nm}${sweep(W,9,K)}${blank}</div>`;
 if(!a)return `<div class="q" ${c}>${nm}${meter(0,W,9,K)}${blank}</div>`;
 if(a.out||a.fail||a.need||a.old)return `<div class="q" ${c}>${nm}<span class="s">${a.out?'Signed out':a.need?'Not added':a.old?'Old numbers':'No reading'}</span></div>`;
 const t=tight(a);return `<div class="q" ${c}>${nm}${t.n===0?'<span class="tag" style="padding-inline:2px;letter-spacing:0">Used up</span>':low(t.n)?'<span class="tag">High</span>':meter(used(t.n),W,9,K)}${pct(used(t.n),t.n<=LOW)}</div>`}

function settings(on,c,auto){const one=on.length===1;
 return `<div class="set"><h3>Show these AIs</h3><p class="hint" role="status">${one?'Keep at least one on':c?'':'Turn off any you don\u2019t use'}</p><div class="sw">${IDS.map(i=>{const y=on.includes(i);return `<button type="button" role="switch" data-ai="${i}" aria-checked="${y}"${y&&one?' aria-disabled="true"':''} style="--c:var(--${i})"><span>${NAMES[i]}</span><span class="st" aria-hidden="true">${y?'On':'Off'}</span></button>`}).join('')}<button type="button" role="switch" data-auto aria-checked="${!!auto}" style="--c:var(--ink)"><span>${c?'Auto':'Update by itself'}</span><span class="st" aria-hidden="true">${auto?'On':'Off'}</span></button></div></div>`}

// The panel for pasting in a usage page.
const PAGES={claude:['https://claude.ai/settings/usage','Settings > Usage'],chatgpt:['https://chatgpt.com/','Settings > Usage'],gemini:['https://gemini.google.com/usage','Usage limits'],grok:['https://grok.com/','Settings > Usage'],muse:['https://muse.ai/','Settings > General > Usage']};
function updating(id,c){const [url,where]=PAGES[id];
 const no=!MAKER[id];return `<div class="upd${no?' no':''}" style="--c:var(--${id})"><h3>${no?NAMES[id]+' can\u2019t connect':NAMES[id]+' numbers'}</h3>${c?'':`${no?`<p class="lead">It has no official way to share your limits. Paste them in, or hide ${NAMES[id]} in Settings.</p>`:''}<ol><li><span>Open its usage page<small>${where}</small></span><a class="open" href="${url}" target="_blank" rel="noopener noreferrer">Open</a></li><li><span>Copy the page<small>Ctrl+A, then Ctrl+C</small></span></li><li><span>Paste it below<small>Ctrl+V</small></span></li></ol>`}<textarea id="paste" spellcheck="false" autocomplete="off" aria-label="Paste the ${NAMES[id]} usage page here" placeholder="Click here and press Ctrl+V"></textarea><p class="err" role="alert"></p></div>`}

// The card for connecting an AI through its company's own tool.
function connecting(id,c,s){const [tool,maker,size]=MAKER[id],app=id==='chatgpt',st=s.state,set=st==='installing',sign=st==='signin',done=st==='done';
 const tag=(t,o)=>`<b class="tag${o?' o':''}">${t}</b>`,step=(h,t,x)=>`<li><span>${h}<small>${t}</small></span>${x||''}</li>`;
 const say=s.why||(set?`Getting ${tool}. This can take a few minutes.`:sign?(id==='grok'?'The page may say Cursor or SpaceXSI, which is normal. Choose Continue with Grok, then come back here.':'Finish signing in in your browser, then come back here.'):done?'Connected. Getting your numbers.':'');
 const steps=app?step('Get the ChatGPT app','Free, from OpenAI','<a class="open" href="https://chatgpt.com/download" target="_blank" rel="noopener noreferrer">Get</a>')+step('Open it and sign in','Then come back here')
  :step('Install '+tool,s.installed||sign||done?'On this computer':size,set?tag('Working',1):s.installed||sign||done?tag('Done'):'')+step('Sign in',id==='grok'?'In your browser. Choose Continue with Grok':'In your browser, with your usual account',done?tag('Done'):sign?tag('Your turn',1):'');
 return `<div class="upd con" style="--c:var(--${id})"><h3>Connect ${NAMES[id]}</h3>${c?'':`<p class="lead">${app?'Your limits come from the ChatGPT app on this computer.':`Your limits come from ${maker}\u2019s free tool, ${tool}. You never have to open it.`}</p><ol>${steps}</ol>`}<button type="button" class="do" ${set||done?'aria-disabled="true"':''} data-connect>${app?'I\u2019m signed in':set?'Installing':sign?'Open sign-in again':done?'Connected':'Connect'}</button><p class="err" role="status">${say}</p>${set||sign||c||done?'':'<button type="button" class="alt" data-paste>Paste numbers instead</button>'}</div>`}

function draw(w){const {d,o,c,at}=w,on=w.p.on,oi=i=>o.only&&!o.only.includes(i)?{...o,checking:0}:o,sz=i=>size(i,oi(i).checking&&d&&d[i]&&d[i].need?null:d&&d[i]),L=d&&!o.checking&&leader(d,on);
 const ready=c&&d&&!o.checking&&!w.up&&!w.set?on.filter(i=>has(d[i])):[];
 w.when.innerHTML=(at?'Checked '+at:'Never checked')+(ready.length?`<small class="rd">${ready.map(i=>`${NAMES[i]}: ${d[i].resets[0]} ${d[i].resets[0]===1?'reset':'resets'}`).join(', ')}</small>`:'')+(o.app?(o.note&&!c?`<small>${o.note}</small>`:''):c?ready.length?'':' <small>\u00b7 Sample</small>':'<small>Sample numbers</small>');
 w.gear.hidden=!!(w.set||w.up);w.gear.setAttribute('aria-disabled',!!o.checking);
 w.btn.textContent=w.up?'Cancel':w.set?'Done':o.checking?'Checking':'Check all';w.btn.setAttribute('aria-disabled',!!o.checking&&!w.set&&!w.up);
 if(w.up){w.body.innerHTML=w.con?connecting(w.up,c,w.con):updating(w.up,c);return}
 if(w.set){w.body.innerHTML=settings(on,c,w.p.auto);return}
 if(c){const rest=(L&&on.length>1?on.filter(i=>i!==L.id):on).slice(0,4);
  w.body.innerHTML=hero(d,o,c,on)+(L&&on.length===1
   ?`<div class="grid one" style="--c:var(--${L.id})">${['five','week'].filter(k=>d[L.id][k]).map(k=>`<div class="q"><span class="k">${k==='five'?'5-hour':'Week'}</span>${meter(used(d[L.id][k][0]),143,9)}${pct(used(d[L.id][k][0]),d[L.id][k][0]<=LOW)}</div>`).join('')}</div>`
   :`<div class="grid${rest.length<3?' one':''}">${rest.map(i=>cell(i,d&&d[i],oi(i),rest.length<3)).join('')}</div>`);return}
 const units=on.reduce((n,i)=>n+sz(i),0),f=Math.min(2.4,261/units);
 const yard=261-units*f>90;
 w.body.innerHTML=(yard?hero(d,o,c,on).replace(/<svg class="dog".*?<\/svg>/,''):hero(d,o,c,on))+`<div class="hd" aria-hidden="true"><span>used</span><span>resets in</span></div><div class="rows${f>=1.25?' big':''}" style="--f:${f.toFixed(3)}">${on.map(i=>row(i,d&&d[i],oi(i))).join('')}</div>`+(yard?`<div class="yard" style="--c:var(--${on[0]})">${dog(130,o.checking)}</div>`:'')}
