// AI limits helper. Runs on this computer only.
// It asks OpenAI's and xAI's own programs for your limits, when you press Check all
// and every 5 minutes while the widget is open. You can turn the timer off in Settings.
// It never opens a website, never reads a login file and sends nothing anywhere.
import http from 'node:http';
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
const AUTO_GAP = 240_000; // The timer never asks more than once in 4 minutes, even with two widgets open.
const LIMIT = 20_000;

const onPath = name => {
  for (const dir of (process.env.PATH || '').split(win ? ';' : ':')) {
    const f = join(dir, win ? `${name}.exe` : name);
    if (dir && existsSync(f)) return f;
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
const findGrok = () => process.env.AI_LIMITS_GROK || newest([join(homedir(), '.grok', 'bin', win ? 'grok.exe' : 'grok')]) || onPath('grok');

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
    send({ method: 'initialize', id: 0, params: { clientInfo: { name: 'ai_limits_widget', title: 'AI limits widget', version: '3.3.0' } } });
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

// Claude Code hands its limits to claude-limits.mjs, which saves them in this file. Nothing is asked of Claude here.
async function readClaude() {
  try {
    const j = JSON.parse(readFileSync(join(process.env.AI_LIMITS_DIR || join(homedir(), '.ai-limits'), 'claude.json'), 'utf8')), out = {};
    if (!Number.isFinite(j.t) || j.t > Date.now() + 60_000) return { missing: true };
    for (const k of ['five', 'week']) if (Array.isArray(j[k]) && Number.isFinite(j[k][0])) out[k] = [clamp(j[k][0]), Number.isFinite(j[k][1]) ? j[k][1] * 1000 : null];
    return out.five || out.week ? { ...out, t: j.t } : { missing: true };
  } catch { return { missing: true }; }
}

const READ = { claude: readClaude, chatgpt: readChatGPT, grok: readGrok };
const last = {};
const read = (id, auto) => {
  if (id === 'claude') return readClaude();
  const c = last[id];
  // Pressing the button retries a failed read at once. The timer waits.
  if (c && performance.now() - c.t < (auto ? AUTO_GAP : c.bad ? 0 : GAP)) return c.answer;
  const mine = last[id] = { t: performance.now() };
  const answer = mine.answer = Promise.resolve().then(READ[id]).catch(() => ({ why: 'Couldn\u2019t start its tool.' }))
    .then(a => { mine.bad = !a.five && !a.week; return mine.bad ? a : { ...a, t: Date.now() }; });
  return answer;
};

const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' };
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
let open = 0, quit = null;
const rest = ms => { clearTimeout(quit); if (inClaude) return; quit = setTimeout(() => { if (!open) process.exit(0); }, ms); };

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
    res.write(': hello\n\n');
    open++; clearTimeout(quit);
    req.on('close', () => { open--; rest(20_000); });
    return;
  }
  if (req.method === 'POST' && req.url === '/check') {
    if (req.headers.origin !== ORIGIN || req.headers['x-ai-limits'] !== '1') return say(403, 'text/plain', 'No');
    let body = '';
    for await (const c of req) { body += c; if (body.length > 1000) return say(413, 'text/plain', 'No'); }
    let ids = [], auto = false; try { ({ ids, auto } = JSON.parse(body)); } catch {}
    ids = Array.isArray(ids) ? Object.keys(READ).filter(i => ids.includes(i)) : [];
    const got = await Promise.all(ids.map(id => read(id, auto === true)));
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

let taken = false;
server.on('error', e => {
  // Another copy has the widget's address. If that one stops, this one takes over.
  if (inClaude) { taken = true; setTimeout(() => server.listen(PORT, 'localhost'), 15_000).unref(); return; }
  if (e.code !== 'EADDRINUSE') { console.error('AI limits could not start:', e.message); process.exitCode = 1; return; }
  showWidget(); // Already running, so only open the window.
  setTimeout(() => process.exit(0), 500);
});
if (inClaude) {
  // A widget left open finds its way back within a few seconds, so wait before opening another.
  if (process.env.AI_LIMITS_OPEN !== 'false') server.once('listening', () => setTimeout(() => { if (!open && !taken) showWidget(); }, 4000));
  server.listen(PORT, 'localhost');
} else server.listen(PORT, 'localhost', () => { console.log('AI limits is running. Minimize this window, but keep it open. It stops by itself after you close the widget.'); showWidget(); rest(60_000); });
