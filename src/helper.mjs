// AI limits helper. Runs on this computer only.
// It asks OpenAI's, xAI's and Anthropic's own programs for your limits, when you press Check all
// and every few minutes while the widget is open. You can turn the timer off in Settings.
// It never opens a website, never reads a login file and sends nothing anywhere.
import http from 'node:http';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.AI_LIMITS_PORT) || 4737;
const ORIGIN = `http://localhost:${PORT}`;
const win = process.platform === 'win32';
const inClaude = process.env.AI_LIMITS_IN_CLAUDE === '1'; // Started by the Claude app, as an extension.
const GAP = 30_000; // Repeat presses within 30 seconds reuse the last answer.
// The timer never asks more often than this, even with two widgets open.
const AUTO_GAP = { chatgpt: 240_000, grok: 240_000, claude: 540_000 };
const LIMIT = 20_000;

const onPath = name => {
  for (const dir of (process.env.PATH || '').split(win ? ';' : ':')) {
    const f = join(dir, win ? `${name}.exe` : name);
    if (dir && !/\\WindowsApps\\?$/i.test(dir) && existsSync(f)) return f; // Those are app shortcuts, not tools.
  }
};
const newest = files => files.filter(existsSync).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];

const local = process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local');
function findCodex() {
  if (process.env.AI_LIMITS_CODEX) return process.env.AI_LIMITS_CODEX;
  const root = join(local, 'OpenAI', 'Codex', 'bin');
  let dirs = [];
  try { dirs = readdirSync(root).filter(d => !d.startsWith('.')).map(d => join(root, d, 'codex.exe')); } catch {}
  return newest([...dirs, join(root, 'codex.exe')]) || onPath('codex');
}
// Tests point these at stand-ins.
const findGrok = () => process.env.AI_LIMITS_GROK ? newest([process.env.AI_LIMITS_GROK]) : newest([join(homedir(), '.grok', 'bin', win ? 'grok.exe' : 'grok')]) || onPath('grok');

const findClaude = () => process.env.AI_LIMITS_CLAUDE ? newest([process.env.AI_LIMITS_CLAUDE]) : newest([join(homedir(), '.local', 'bin', win ? 'claude.exe' : 'claude'), join(local, 'Microsoft', 'WinGet', 'Links', 'claude.exe'),
  join(local, 'Microsoft', 'WinGet', 'Packages', 'Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe', 'claude.exe')]) || onPath('claude');

const clamp = n => Math.max(0, Math.min(100, Math.round(100 - n)));

function readChatGPT() {
  const exe = findCodex();
  if (!exe) return Promise.resolve({ missing: true });
  return new Promise(done => {
    let buf = '', over = false;
    const child = spawn(exe, ['app-server'], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
    const end = r => { if (over) return; over = true; clearTimeout(timer); done(r); child.stdin.end(); setTimeout(() => child.kill(), 500).unref(); };
    const timer = setTimeout(() => end({ why: 'The ChatGPT app took too long to answer.' }), LIMIT);
    const send = m => child.stdin.write(JSON.stringify(m) + '\n');
    child.on('error', () => end({ why: 'Couldn\u2019t start the ChatGPT app\u2019s tool.' }));
    child.on('exit', () => end({ why: 'The ChatGPT app\u2019s tool closed early.' }));
    child.stdin.on('error', () => {});
    child.stdout.on('data', chunk => {
      buf += chunk;
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        let m; try { m = JSON.parse(line); } catch { continue; }
        if (m.id === 0 && m.result) { send({ method: 'initialized', params: {} }); send({ method: 'account/rateLimits/read', id: 1 }); }
        else if (m.id === 0 && m.error) end({ why: 'The ChatGPT app\u2019s tool said no.' });
        else if (m.id === 1) {
          if (m.error) return end(/auth|log ?in|sign/i.test(m.error.message || '') ? { out: true } : { why: 'ChatGPT didn\u2019t share its limits.' });
          const all = m.result || {}, bucket = all.rateLimitsByLimitId?.codex || all.rateLimits || {}, out = {};
          for (const x of [bucket.primary, bucket.secondary]) {
            if (!x || typeof x.usedPercent !== 'number') continue;
            const k = x.windowDurationMins <= 600 ? 'five' : x.windowDurationMins >= 8640 && x.windowDurationMins <= 11520 ? 'week' : null;
            if (k) out[k] = [clamp(x.usedPercent), x.resetsAt ? x.resetsAt * 1000 : null];
          }
          end(out.five || out.week ? out : { why: 'ChatGPT didn\u2019t share its limits.' });
        }
      }
    });
    send({ method: 'initialize', id: 0, params: { clientInfo: { name: 'ai_limits_widget', title: 'AI limits widget', version: '3.9.0' } } });
  });
}

function readGrok() {
  const exe = findGrok();
  if (!exe) return Promise.resolve({ missing: true });
  return new Promise(done => {
    let out = '', err = '', over = false;
    const child = spawn(exe, ['usage', '--json'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    const end = r => { if (over) return; over = true; clearTimeout(timer); done(r); child.kill(); };
    const timer = setTimeout(() => end({ why: 'Grok took too long to answer.' }), LIMIT);
    child.on('error', () => end({ why: 'Couldn\u2019t start Grok\u2019s tool.' }));
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('close', () => {
      let j; try { j = JSON.parse(out); } catch {}
      if (j && typeof j.usedPercent === 'number' && j.period === 'weekly') {
        const t = Date.parse(j.resetsAt);
        return end({ week: [clamp(j.usedPercent), Number.isNaN(t) ? null : t] });
      }
      end(/not signed in/i.test(err + out) ? { out: true } : { why: 'Grok didn\u2019t share its limits.' });
    });
  });
}

// Claude Code's own /usage command. It answers without asking a model, so it uses none of the plan.
const run = (exe, args, { ms = LIMIT, onStart } = {}) => new Promise(done => {
  let out = '', over = false;
  const env = { ...process.env }; delete env.ANTHROPIC_API_KEY; // The plan's sign-in, not an API key.
  delete env.PSModulePath; // Another PowerShell's modules would break Windows' own.
  const child = spawn(exe, args, { cwd: homedir(), env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  child.stdin.on('error', () => {}); child.stderr.resume(); if (ms === LIMIT) child.stdin.end(); onStart?.(child);
  const end = r => { if (over) return; over = true; clearTimeout(timer); done(r); child.kill(); };
  const timer = setTimeout(() => end({ why: 'It took too long to answer.' }), ms);
  child.on('error', () => end({ why: 'Couldn\u2019t start its tool.' }));
  child.stdout.on('data', d => { out += d; });
  child.on('close', code => end({ out, code }));
});
const CLAUDE_MIN = 200010273; // Versions before 2.1.273 don't share the numbers in this form.
const version = async exe => { const n = /(\d+)\.(\d+)\.(\d+)/.exec((await run(exe, ['--version'])).out || ''); return n ? n[1] * 1e8 + n[2] * 1e4 + +n[3] : 0; };
let claudeOK = null, claudeStop = null;
async function readClaude() {
  const exe = findClaude();
  if (!exe) return { missing: true };
  if (claudeStop) return { why: claudeStop };
  if (claudeOK !== exe) {
    const now = await version(exe);
    if (!now) return { why: 'Couldn\u2019t start Claude\u2019s tool.' };
    if (now < CLAUDE_MIN) return { why: 'Claude Code is too old. Press Connect to update it.' };
    claudeOK = exe;
  }
  const r = await run(exe, ['-p', '/usage', '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--setting-sources', '', '--strict-mcp-config', '--tools', '']);
  if (r.why) return r;
  const lines = r.out.split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
  // This command must never cost anything. If that ever changes, stop asking.
  if (lines.some(l => l.type === 'result' && (l.num_turns > 0 || l.total_cost_usd > 0))) { claudeStop = 'Claude Code changed how this works.'; return { why: claudeStop }; }
  const rows = lines.find(l => l.usage_report)?.usage_report.rate_limits?.limits || [], out = {};
  for (const [k, kind] of [['five', 'session'], ['week', 'weekly_all']]) {
    const x = rows.find(l => l.kind === kind), t = Date.parse(x?.resets_at);
    if (x && typeof x.percent === 'number') out[k] = [clamp(x.percent), Number.isNaN(t) ? null : t];
  }
  if (out.five || out.week) return out;
  const a = await run(exe, ['auth', 'status']);
  let j; try { j = JSON.parse(a.out); } catch {}
  return j && j.loggedIn === false ? { out: true, why: 'Sign in to Claude Code on this computer,' } : { why: 'Claude didn\u2019t share its limits.' };
}

const READ = { claude: readClaude, chatgpt: readChatGPT, grok: readGrok };
const last = {};
const read = (id, auto) => {
  const c = last[id];
  // Pressing the button retries a failed read at once. The timer waits.
  // A reading is out of date once one of its limits resets, so that is worth one early check.
  if (c && !(auto && Date.now() >= c.until) && Math.max(performance.now() - c.t, Date.now() - c.at) < (auto ? c.bad ? 60_000 : AUTO_GAP[id] : c.bad ? 0 : GAP)) return c.answer;
  const mine = last[id] = { t: performance.now(), at: Date.now() };
  const answer = mine.answer = Promise.resolve().then(READ[id]).catch(() => ({ why: 'Couldn\u2019t start its tool.' }))
    .then(a => { mine.bad = !a.five && !a.week; mine.until = Math.min(...[a.five, a.week].map(x => x?.[1]).filter(t => t > Date.now())); return mine.bad ? a : { ...a, t: Date.now() }; });
  return answer;
};

// Connecting an AI, when the person presses Connect: get the company's own tool with an official installer, then let
// that tool open the browser to sign in. The sign-in stays between the person, the browser and the tool.
const shell = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const script = url => [shell, ['-NoProfile', '-NonInteractive', '-Command', `irm ${url} | iex`]];
// winget is part of Windows. It comes first because some PCs restrict PowerShell, and the install scripts stop part way there.
const winget = id => [join(local, 'Microsoft', 'WindowsApps', 'winget.exe'), ['install', '--id', id, '-e', '--source', 'winget', '--silent', '--accept-source-agreements', '--accept-package-agreements', '--disable-interactivity']];
const constrained = async () => win && /Constrained/.test((await run(shell, ['-NoProfile', '-NonInteractive', '-Command', '$ExecutionContext.SessionState.LanguageMode'])).out || '');
const TOOLS = {
  claude: { find: findClaude, install: [winget('Anthropic.ClaudeCode'), script('https://claude.ai/install.ps1')], login: ['auth', 'login'],
    update: async exe => { if (await version(exe) < CLAUDE_MIN) await run(exe, ['update'], { ms: 900_000 }); },
    signedIn: async exe => { try { return JSON.parse((await run(exe, ['auth', 'status'])).out).loggedIn === true; } catch { return false; } } },
  grok: { find: findGrok, install: [script('https://x.ai/cli/unified/install.ps1')], login: ['login'],
    blocked: 'Windows security on this PC stops Grok\u2019s installer. You can paste its numbers instead.', signedIn: async () => { const a = await readGrok(); return !a.out && !a.why; } },
};
const jobs = {};
function connect(id) {
  const tool = TOOLS[id], old = jobs[id];
  if (old?.state === 'installing') return;
  const job = jobs[id] = { state: 'installing' };
  old?.child?.kill(); // Pressing Connect again opens a new sign-in page.
  const set = o => { if (jobs[id] === job) Object.assign(job, { why: undefined, child: undefined }, o); };
  (async () => {
    let exe = tool.find();
    if (!exe) {
      const fake = process.env.AI_LIMITS_INSTALL;
      if (!win && !fake) return set({ state: 'failed', why: 'Install its tool first, then press Connect.' });
      for (const [cmd, args] of fake ? [[fake, [id]]] : tool.install) { await run(cmd, args, { ms: 900_000 }); if (tool.find()) break; }
      if (!(exe = tool.find())) return set({ state: 'failed', why: tool.blocked && await constrained() ? tool.blocked : 'It didn\u2019t install. Check your internet connection and try again.' });
    }
    await tool.update?.(exe);
    set({ state: 'signin' });
    if (!await tool.signedIn(exe)) {
      const r = await run(exe, tool.login, { ms: 600_000, onStart: child => set({ state: 'signin', child }) });
      if (r.code !== 0) return set({ state: 'failed', why: 'The sign-in didn\u2019t finish. Press Connect to try again.' });
    }
    delete last[id];
    set({ state: 'done' });
  })().catch(() => set({ state: 'failed', why: 'Something went wrong. Press Connect to try again.' }));
}
const progress = id => ({ installed: !!TOOLS[id].find(), state: jobs[id]?.state || null, why: jobs[id]?.why });

// Opening by itself when this person signs in to Windows: one entry in their own startup list, the one Task Manager shows. No admin rights.
const sys = join(process.env.SystemRoot || 'C:\\Windows', 'System32'), REG = process.env.AI_LIMITS_REG || join(sys, 'reg.exe');
const CV = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion', RUN = CV + '\\Run', OFF = CV + '\\Explorer\\StartupApproved\\Run', ENTRY = process.env.AI_LIMITS_STARTUP_NAME || 'AI limits widget';
const canStart = !inClaude && (win || !!process.env.AI_LIMITS_REG); // As an extension it opens with Claude instead.
const atStart = `"${join(sys, 'cmd.exe')}" /c start "AI limits helper" /min "${process.execPath}" "${fileURLToPath(import.meta.url)}" --startup`;
const startsUp = async () => {
  if ((await run(REG, ['query', RUN, '/v', ENTRY])).code !== 0) return false;
  const off = /REG_BINARY\s+([0-9A-F]{2})/i.exec((await run(REG, ['query', OFF, '/v', ENTRY])).out || ''); // Turned off in Task Manager.
  return !(off && parseInt(off[1], 16) & 1);
};
async function setStart(on) {
  if (on && atStart.length > 260) return 'This folder\u2019s path is too long for Windows. Move it and try again.';
  const r = await run(REG, on ? ['add', RUN, '/v', ENTRY, '/t', 'REG_SZ', '/d', atStart, '/f'] : ['delete', RUN, '/v', ENTRY, '/f']);
  await run(REG, ['delete', OFF, '/v', ENTRY, '/f']);
  if (on ? r.code !== 0 : await startsUp()) return 'Windows didn\u2019t allow that change.';
}
// If the folder or Node.js moved, the entry points at nothing, so correct it.
async function mendStart() {
  const old = (await run(REG, ['query', RUN, '/v', ENTRY])).out || '', files = [...old.matchAll(/"([^"]+\.(?:exe|mjs))"/gi)].map(m => m[1]);
  if (files.length && files.some(f => !existsSync(f))) await run(REG, ['add', RUN, '/v', ENTRY, '/t', 'REG_SZ', '/d', atStart, '/f']);
}

const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' };
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const HOLD = 2;
let open = 0, quit = null;
// Counts seconds one at a time, because a computer waking from sleep would end one long timer before the widget is back.
const rest = ms => {
  clearInterval(quit); if (inClaude) return;
  let left = ms / 1000;
  quit = setInterval(() => { if (open) return clearInterval(quit); if (Object.values(jobs).some(j => j.state === 'installing')) left = Math.max(left, 5); if (--left <= 0) process.exit(0); }, 1000);
};

const server = http.createServer(async (req, res) => {
  const say = (code, type, body) => { res.writeHead(code, { ...HEAD, 'content-type': type }); res.end(body); };
  // Only the widget's own page may talk to the helper.
  if (req.headers.host !== `localhost:${PORT}`) return say(403, 'text/plain', 'No');
  if (req.method === 'GET' && req.url === '/') {
    res.setHeader('content-security-policy', CSP);
    return say(200, 'text/html; charset=utf-8', readFileSync(join(here, 'index.html')));
  }
  if (req.method === 'GET' && req.url === '/open') {
    if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return say(403, 'text/plain', 'No');
    res.writeHead(200, { ...HEAD, 'content-type': 'text/event-stream' });
    // Chrome allows six connections here in total, so only the first few widgets hold one. The rest look in now and then, before the helper would stop.
    const hold = open < HOLD;
    res.write(`retry: ${hold ? 3000 : 10_000}\ndata: ${createHash('sha256').update(readFileSync(join(here, 'index.html'))).digest('hex').slice(0, 12)}\n\n`); // Which page this is, so an open widget notices an update.
    if (!hold) return res.end();
    open++; clearInterval(quit);
    req.on('close', () => { open--; rest(20_000); });
    return;
  }
  if (req.method === 'POST' && (req.url === '/check' || req.url === '/connect' || req.url === '/startup')) {
    if (req.headers.origin !== ORIGIN || req.headers['x-ai-limits'] !== '1') return say(403, 'text/plain', 'No');
    let body = '';
    for await (const c of req) { body += c; if (body.length > 1000) return say(413, 'text/plain', 'No'); }
    let m = {}; try { m = JSON.parse(body) || {}; } catch {}
    if (req.url === '/startup') {
      const why = canStart && typeof m.on === 'boolean' ? await setStart(m.on) : undefined;
      return say(200, 'application/json', JSON.stringify({ can: canStart, on: canStart && await startsUp(), why }));
    }
    if (req.url === '/connect') {
      if (!Object.hasOwn(TOOLS, m.id)) return say(400, 'text/plain', 'No');
      if (m.start === true) connect(m.id);
      return say(200, 'application/json', JSON.stringify(progress(m.id)));
    }
    const ids = Array.isArray(m.ids) ? Object.keys(READ).filter(i => m.ids.includes(i)) : [];
    const got = await Promise.all(ids.map(id => read(id, m.auto === true)));
    return say(200, 'application/json', JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, got[i]]))));
  }
  say(404, 'text/plain', 'Not found');
});

// Windows blocks downloaded .cmd files, so the double-click starter is made here, when the person asks for it.
if (process.argv.includes('--starter')) {
  const file = join(here, 'Open AI limits.cmd');
  try {
    writeFileSync(file, ['@echo off', 'chcp 65001 >nul', `start "AI limits helper" /min "${process.execPath.replaceAll('%', '%%')}" "%~dp0helper.mjs"`, ''].join('\r\n'));
    console.log(`Next time, double-click "Open AI limits" in this folder.`);
  } catch (e) { console.log('Could not make the starter:', e.message); }
}

export function showWidget() {
  if (process.env.AI_LIMITS_NO_OPEN) return;
  if (win) {
    const chrome = newest([process.env.ProgramFiles || 'C:\\Program Files', process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', local].map(d => join(d, 'Google', 'Chrome', 'Application', 'chrome.exe')));
    if (chrome) return spawn(chrome, [`--app=${ORIGIN}/`, '--window-size=352,500'], { detached: true, stdio: 'ignore' }).unref();
    return spawn(process.env.ComSpec || 'cmd.exe', ['/c', 'start', '', `${ORIGIN}/`], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
  console.error(`Open ${ORIGIN}/`);
}

const startup = process.argv.includes('--startup'); // Started by Windows at sign-in.
let taken = false;
server.on('error', e => {
  // Another copy has the widget's address. If that one stops, this one takes over.
  if (inClaude) { taken = true; setTimeout(() => server.listen(PORT, 'localhost'), 15_000).unref(); return; }
  if (e.code !== 'EADDRINUSE') { console.error('AI limits could not start:', e.message); process.exitCode = 1; return; }
  if (!startup) showWidget(); // Already running, so only open the window.
  setTimeout(() => process.exit(0), 500);
});
if (inClaude) {
  // A widget left open finds its way back within a few seconds, so wait before opening another.
  if (process.env.AI_LIMITS_OPEN !== 'false') server.once('listening', () => setTimeout(() => { if (!open && !taken) showWidget(); }, 4000));
  server.listen(PORT, 'localhost');
} else server.listen(PORT, 'localhost', () => { console.log('AI limits is running. Minimize this window, but keep it open. It stops by itself after you close the widget.'); 
  // At sign-in Chrome may bring back the last widget by itself, so give it a moment before opening one.
  if (startup) setTimeout(() => { if (!open) showWidget(); }, 5000); else showWidget();
  rest(startup ? 180_000 : 60_000);
  if (canStart) mendStart();
});
