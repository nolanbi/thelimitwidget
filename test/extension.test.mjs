// Runs the packed Claude app extension the way the app does: node, with messages over stdin and stdout.
// With `--host <file>`, runs it through that file instead (used for the Electron test).
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const pack = fileURLToPath(new URL('../AI-limits.mcpb', import.meta.url)), dir = mkdtempSync(join(tmpdir(), 'ai limits ')), PORT = 4798, HOME = `http://localhost:${PORT}/`;
execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'zipfile', '-e', pack, dir]);
const [, host] = process.argv.slice(2), pause = ms => new Promise(r => setTimeout(r, ms));
function start() {
  const c = host ? spawn(process.env.ELECTRON, [host, join(dir, 'index.js')], { env: { ...process.env, AI_LIMITS_PORT: PORT } })
    : spawn(process.execPath, [join(dir, 'index.js')], { env: { ...process.env, AI_LIMITS_PORT: PORT, AI_LIMITS_OPEN: 'false', AI_LIMITS_NO_OPEN: '1' } });
  let out = '', id = 0; c.stdout.on('data', d => out += d); c.stderr.on('data', d => process.env.DEBUG && process.stderr.write(d));
  c.gone = new Promise(r => c.on('exit', r));
  c.ask = async (method, params) => { const me = ++id; c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: me, method, params }) + '\n');
    for (let i = 0; i < 200; i++) { const m = out.split('\n').filter(Boolean).filter(l => l[0] === '{').map(l => JSON.parse(l)).find(x => x.id === me); if (m) return m; await pause(100); } throw new Error('no answer to ' + method); };
  c.clean = () => out.split('\n').filter(Boolean).every(l => JSON.parse(l).jsonrpc === '2.0');
  return c;
}
const page = async () => { for (let i = 0; i < 200; i++) { try { const r = await fetch(HOME); if (r.ok && (await r.text()).includes('AI limits')) return true; } catch {} await pause(100); } return false; };
const a = start();
assert.equal((await a.ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } })).result.serverInfo.name, 'ai-limits');
assert.deepEqual((await a.ask('tools/list')).result.tools.map(t => t.name), ['open_ai_limits']);
assert.equal((await a.ask('nope')).error.code, -32601);
assert.ok(await page()); console.log('ok starts, answers and serves the widget');
const r = await (await fetch(HOME + 'check', { method: 'POST', headers: { origin: HOME.slice(0, -1), 'x-ai-limits': '1' }, body: '{"ids":["chatgpt","grok"]}' })).json();
assert.ok(r.chatgpt && r.grok); console.log('ok checks from inside the extension');
assert.equal((await a.ask('tools/call', { name: 'open_ai_limits', arguments: {} })).result.isError, false); console.log('ok opens when asked');
if (!host) {
  assert.ok(a.clean());
  const b = start(); assert.ok((await b.ask('initialize', {})).result);
  a.stdin.end(); assert.equal(await a.gone, 0); console.log('ok stops with the app');
  assert.ok(await page()); console.log('ok a second copy waits its turn, then takes over');
  b.stdin.end(); await b.gone;
} else { a.kill(); }
process.exit(0);
