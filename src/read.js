// Turns the text of a usage page into numbers. Nothing leaves this computer.
const MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],WEEK=['sun','mon','tue','wed','thu','fri','sat'];
function readReset(text,now=Date.now()){
 const m=text.match(/resets?\b(?:\s+(?:in|at|on))?\s*:?\s*([^\n]{1,60}(?:\n[^\n]{1,40})?)/i);if(!m)return [null];
 const s=m[1].toLowerCase().replace(/\s+/g,' ');
 if(/\bin\b/i.test(m[0].slice(0,14))||/^\d+\s*(d|h|m)/.test(s)){
  const g=u=>{const x=s.match(new RegExp('(\\d+)\\s*'+u));return x?+x[1]:0};
  const ms=(g('d(?:ays?)?\\b')*1440+g('h(?:rs?|ours?)?\\b')*60+g('m(?:ins?|inutes?)?\\b'))*6e4;
  if(ms)return /\d+\s*days?\b/.test(s)&&!/\d\s*h/.test(s)?[now+ms,true]:[now+ms]}
 const c=s.match(/\b(\d{1,2}):(\d{2})\s*(am|pm|a\.m\.|p\.m\.)?|\b(\d{1,2})\s*(am|pm)\b/);
 const t=new Date(now);t.setSeconds(0,0);
 if(c){let h=+(c[1]??c[4]);const p=(c[3]||c[5]||'')[0];if(p==='p'&&h<12)h+=12;if(p==='a'&&h===12)h=0;t.setHours(h,+(c[2]||0))}else t.setHours(0,0);
 const md=s.match(new RegExp('\\b('+MONTHS.join('|')+')[a-z]*\\.? (\\d{1,2})\\b')),dm=!md&&s.match(new RegExp('\\b(\\d{1,2}) ('+MONTHS.join('|')+')')),wd=s.match(new RegExp('\\b('+WEEK.join('|')+')[a-z]*\\b'));
 if(md||dm){t.setMonth(MONTHS.indexOf(md?md[1]:dm[2]),+(md?md[2]:dm[1]));if(t-now<-30*864e5)t.setFullYear(t.getFullYear()+1)}
 else if(wd){let n=(WEEK.indexOf(wd[1])-t.getDay()+7)%7;if(!n&&t<=now)n=7;t.setDate(t.getDate()+n)}
 else if(/\btomorrow\b/.test(s))t.setDate(t.getDate()+1);
 else if(c){if(t<=now)t.setDate(t.getDate()+1)}
 else return [null];
 return c?[+t]:[+t,true]}

function readUsage(id,text,now=Date.now()){
 const lines=text.replace(/[\u00a0\u202f]/g,' ').replace(/[,;]\s*(?=(?:5|five|week)[a-z -]*\b)/gi,'\n').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 const kind=l=>l.length>140?null:/^(current (usage|session)|(5|five)[ -]?(hour|hr)|session)\b/i.test(l)?'five':/^(weekly|week\b|all models|this week)/i.test(l)?'week':null;
 const out={};let k=null,buf=[];
 const close=()=>{if(k&&!out[k]){const b=buf.join('\n'),m=b.match(/(\d{1,3}(?:\.\d+)?)\s*%\s*(used|left|remaining|of total)/i)||(b.match(/(used|left|remaining):?\s*(\d{1,3}(?:\.\d+)?)\s*%/i)||[]).slice(0,3).reverse();
  const n=parseFloat(m[1]!==undefined&&!isNaN(parseFloat(m[0]))?(isNaN(parseFloat(m[1]))?m[0]:m[1]):m[1]),w=String(m.find(x=>/^(used|left|remaining|of total)$/i.test(x))||'').toLowerCase();
  if(w&&n>=0&&n<=100){const left=/left|remaining/.test(w)?n:100-n;out[k]=[Math.round(left),...readReset(b,now)]}}buf=[]};
 for(const l of lines){const x=kind(l);if(x){close();k=x}if(k)buf.push(l)}close();
 if(id==='grok'&&out.week){const used=[];for(const m of lines.join('\n').matchAll(/^(API|Build|Chat|Imagine|Voice|Bot|Image[^\n\d%]*)\s*:?\s*\n?\s*(\d{1,3}(?:\.\d+)?)\s*%/gim)){const n=Math.round(+m[2]),name=/^image/i.test(m[1])?'Images':m[1];if(n>0&&!used.some(u=>u[0]===name))used.push([name,n])}
  if(used.length)out.used=used.sort((a,b)=>b[1]-a[1]).slice(0,3)}
 return out.five||out.week?out:null}
