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

// Lines that start something other than the main limits. Their numbers must not be read as a limit.
const OTHER={
 claude:/^(claude code|claude design|chats|cowork|fable|opus|sonnet|haiku)\b|^(limit resets|usage credits|extra usage|additional features|this week.s usage by product)/i,
 chatgpt:/^(gpt-|credits|automatic reload|usage limit resets|credit usage|plan usage history|code review)/i,
 gemini:/^(ai credits|credits)/i,
 grok:/^(weekly grok bot|extra usage|chat|imagine|build|voice|api|bot|image)\b/i,
 muse:/^(additional|extra|top-?up)\b/i};
const FIVE=/^(current (usage|session)|(5|five)[ -]?(hour|hr)|session)\b/i,WEEKLY=/^(weekly|week\b|all models|this week)/i;
// "Weekly limit resets on October 31" on Muse belongs to the percent on the line above it.
const RESET_LINE=/^weekly limit resets\b/i;

function readUsage(id,text,now=Date.now()){
 const lines=text.replace(/[\u00a0\u202f]/g,' ')
  // Claude's pace note can run into the percent after it: "Now: day 4 of 732%" is "day 4 of 7", then "32%".
  .replace(/Now: day \d of 7/gi,'\n').replace(/Now: [^\n%]*? of 5 ?(?:hours?|hr|h)/gi,'\n')
  .replace(/[,;]\s*(?=(?:5|five|week)[a-z -]*\b)/gi,'\n').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 const history=id==='chatgpt'&&/plan usage history/i.test(text);
 const kind=l=>l.length>140?null:OTHER[id]&&OTHER[id].test(l)?'other':FIVE.test(l)?'five':WEEKLY.test(l)&&!(history&&/^weekly limits$/i.test(l))?'week':null;
 const out={};let k=null,buf=[];
 const close=()=>{if(k&&k!=='other'&&!out[k]){const b=buf.join('\n');
  const a=b.match(/(\d{1,3}(?:\.\d+)?)\s*%\s*(used|left|remaining|of total)/i),z=!a&&b.match(/(used|left|remaining):?\s*(\d{1,3}(?:\.\d+)?)\s*%/i);
  // Claude now shows the percent alone on its line, and it means used.
  const c=!a&&!z&&id==='claude'&&b.match(/^(\d{1,3}(?:\.\d+)?)\s*%$/m);
  const n=parseFloat(a?a[1]:z?z[2]:c?c[1]:NaN),w=(a?a[2]:z?z[1]:'used').toLowerCase();
  if(n>=0&&n<=100)out[k]=[Math.round(/left|remaining/.test(w)?n:100-n),...readReset(b,now)]}buf=[]};
 if(id==='muse'&&!lines.some(l=>WEEKLY.test(l)&&!RESET_LINE.test(l))&&lines.some(l=>RESET_LINE.test(l))){
  // Muse has one limit, and this layout names it only on the reset line.
  const end=lines.findIndex(l=>OTHER.muse.test(l));lines.splice(end<0?lines.length:end);
  const at=lines.findIndex(l=>/%\s*used/i.test(l));if(at>=0)lines.splice(at,0,'Weekly limit')}
 for(const l of lines){const x=id==='muse'&&RESET_LINE.test(l)?null:kind(l);if(x){close();k=x}if(k)buf.push(l)}close();
 if(id==='grok'&&out.week){const used=[];for(const m of lines.join('\n').matchAll(/^(API|Build|Chat|Imagine|Voice|Bot|Image[^\n\d%]*)\s*:?\s*\n?\s*(\d{1,3}(?:\.\d+)?)\s*%/gim)){const n=Math.round(+m[2]),name=/^image/i.test(m[1])?'Images':m[1];if(n>0&&!used.some(u=>u[0]===name))used.push([name,n])}
  if(used.length)out.used=used.sort((a,b)=>b[1]-a[1]).slice(0,3)}
 return out.five||out.week?out:null}
