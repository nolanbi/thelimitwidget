// Runs the helper against stand-ins for OpenAI's and xAI's tools. No account and no network.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
if (process.platform === 'win32') { console.log('skipped: the stand-ins need macOS or Linux'); process.exit(0); }
const at = p => fileURLToPath(new URL(p, import.meta.url)), PORT = 4799, HOME = `http://localhost:${PORT}`;
const ask = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => {
  const r = http.request({ host: 'localhost', port: PORT, path, method, headers }, res => { let b = ''; res.on('data', d => b += d); res.on('end', () => ok({ code: res.statusCode, body: b, headers: res.headers })); });
  r.on('error', no); r.end(body);
});
const check = (ids, headers = { origin: HOME, 'x-ai-limits': '1' }, auto) => ask('/check', { method: 'POST', headers, body: JSON.stringify({ ids, auto }) });
async function withHelper(env, run) {
  const h = spawn(process.execPath, [at('../helper.mjs')], { env: { ...process.env, AI_LIMITS_PORT: PORT, AI_LIMITS_NO_OPEN: '1', AI_LIMITS_CODEX: at('fake-codex.mjs'), AI_LIMITS_GROK: at('fake-grok.mjs'), AI_LIMITS_CLAUDE: at('fake-claude.mjs'), FAKE_LOG: LOG, ...env } });
  await new Promise(r => h.stdout.once('data', r));
  try { await run(); } finally { h.kill(); await new Promise(r => h.once('exit', r)); }
}
const DIR = mkdtempSync(join(tmpdir(), 'ai-limits-')), LOG = join(DIR, 'calls');
const calls = () => existsSync(LOG) ? readFileSync(LOG, 'utf8').length : 0;
const t = async (name, env, run) => { await withHelper(env, run); console.log('ok', name); };

await t('reads both tools at once', {}, async () => {
  const a = JSON.parse((await check(['chatgpt', 'grok', 'gemini'])).body);
  assert.deepEqual(Object.keys(a), ['chatgpt', 'grok']);
  assert.deepEqual([a.chatgpt.five[0], a.chatgpt.week[0], a.grok.week[0]], [72, 55, 88]);
});
await t('repeat presses reuse the last answer', {}, async () => {
  assert.equal((await check(['chatgpt'])).body, (await check(['chatgpt'])).body);
});
await t('signed out is said, not guessed', { FAKE: 'out', FAKE_GROK: 'out' }, async () => {
  assert.deepEqual(JSON.parse((await check(['chatgpt', 'grok'])).body), { chatgpt: { out: true }, grok: { out: true } });
});
await t('a missing tool does not stop the other', { AI_LIMITS_GROK: '/nowhere/grok' }, async () => {
  const a = JSON.parse((await check(['chatgpt', 'grok'])).body);
  assert.ok(a.chatgpt.week); assert.ok(a.grok.why);
});
await t('only the widget may ask', {}, async () => {
  assert.equal((await check(['chatgpt'], { origin: 'https://example.com', 'x-ai-limits': '1' })).code, 403);
  assert.equal((await check(['chatgpt'], { origin: HOME })).code, 403);
  assert.equal((await ask('/', { headers: { host: 'example.com' } })).code, 403);
  assert.equal((await ask('/', { headers: { host: `localhost:${PORT}` } })).code, 200);
  assert.equal((await ask('/helper.mjs')).code, 404);
});
await t('the timer and a second widget share one answer', {}, async () => {
  const n = calls(), h = { origin: HOME, 'x-ai-limits': '1' };
  await Promise.all([check(['chatgpt'], h, true), check(['chatgpt'], h, true)]); await check(['chatgpt'], h, true);
  assert.equal(calls() - n, 1);
});
await t('the timer does not hammer a tool that says signed out', { FAKE: 'out' }, async () => {
  const n = calls(), h = { origin: HOME, 'x-ai-limits': '1' };
  for (let i = 0; i < 3; i++) await check(['chatgpt'], h, true);
  assert.equal(calls() - n, 1); await check(['chatgpt'], h); assert.equal(calls() - n, 2);
});
await t('a tool that cannot start does not stop the helper', { AI_LIMITS_CODEX: '/' }, async () => {
  assert.ok(JSON.parse((await check(['chatgpt'])).body).chatgpt.why); assert.ok(JSON.parse((await check(['grok'])).body).grok.week);
});
const claude = async auto => JSON.parse((await check(['claude'], undefined, auto)).body).claude;
await t('Claude Code answers with the main limits, not one model\u2019s', {}, async () => {
  const n = calls(), a = await claude(true); assert.deepEqual([a.five[0], a.week[0]], [77, 59]); assert.ok(a.five[1] > Date.now());
  await claude(true); assert.equal(calls() - n, 1);
});
await t('Claude Code signed out, too old or silent is said', { FAKE_CLAUDE: 'out' }, async () => { assert.equal((await claude()).out, true); });
await t('  too old', { FAKE_CLAUDE: 'old' }, async () => { const n = calls(); assert.match((await claude()).why, /Update/); assert.equal(calls(), n); });
await t('  not shared', { FAKE_CLAUDE: 'null' }, async () => { assert.ok((await claude()).why); });
await t('Claude is never asked again if it ever costs something', { FAKE_CLAUDE: 'paid' }, async () => {
  const n = calls(); await claude(); await claude(); await claude(); assert.equal(calls() - n, 1);
});
{
  const dir = mkdtempSync(join(tmpdir(), 'ai limits ')), run = async (...args) => { const h = spawn(process.execPath, [join(dir, 'helper.mjs'), ...args], { env: { ...process.env, AI_LIMITS_PORT: PORT, AI_LIMITS_NO_OPEN: '1' } }); let out = ''; h.stdout.on('data', d => out += d); while (!/is running/.test(out)) await new Promise(r => setTimeout(r, 20)); h.kill(); await new Promise(r => h.once('exit', r)); };
  for (const f of ['helper.mjs', 'index.html']) copyFileSync(at('../' + f), join(dir, f));
  const file = join(dir, 'Open AI limits.cmd');
  await run(); assert.ok(!existsSync(file)); await run('--starter');
  assert.equal(readFileSync(file, 'utf8'), `@echo off\r\nchcp 65001 >nul\r\nstart "AI limits helper" /min "${process.execPath}" "%~dp0helper.mjs"\r\n`);
  console.log('ok the starter is made only when asked for');
}
