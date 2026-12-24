// Windows only, on a throwaway computer: turns the switch on for real, runs what Windows would run at sign-in, and turns it off.
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
if (process.platform !== 'win32') { console.log('skipped: needs Windows'); process.exit(0); }
const PORT = '4797', HOME = `http://localhost:${PORT}`, NAME = 'AI limits widget test', RUN = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const OFF = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run';
const env = Object.assign(process.env, { AI_LIMITS_PORT: PORT, AI_LIMITS_NO_OPEN: '1', AI_LIMITS_STARTUP_NAME: NAME });
const reg = (...a) => { try { return execFileSync('reg.exe', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
const ask = on => fetch(HOME + '/startup', { method: 'POST', headers: { origin: HOME, 'x-ai-limits': '1' }, body: JSON.stringify({ on }) }).then(r => r.json());
const up = async () => { for (let i = 0; i < 40; i++) { try { return await ask(); } catch { await new Promise(r => setTimeout(r, 500)); } } throw new Error('the helper is not answering'); };
const down = () => execFileSync('powershell', ['-NoProfile', '-Command', `Get-NetTCPConnection -LocalPort ${PORT} -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`]);
const dir = join(mkdtempSync(join(tmpdir(), 'ai-limits-')), 'a folder & more'); mkdirSync(dir);
for (const f of ['helper.mjs', 'index.html']) copyFileSync(fileURLToPath(new URL('../' + f, import.meta.url)), join(dir, f));
const start = () => spawn(process.execPath, [join(dir, 'helper.mjs')], { env, stdio: 'ignore' });
try {
  start(); assert.deepEqual(await up(), { can: true, on: false });
  assert.deepEqual(await ask(true), { can: true, on: true }); console.log('ok turned on');
  const line = /REG_SZ\s+(.+?)\r?\n/.exec(reg('query', RUN, '/v', NAME))[1]; console.log('  ', line);
  down(); await new Promise(r => setTimeout(r, 1000)); await assert.rejects(ask());
  // Windows starts these entries as a plain command line, so do the same.
  spawn(line, { env, stdio: 'ignore', windowsVerbatimArguments: true, shell: true });
  assert.deepEqual(await up(), { can: true, on: true }); console.log('ok what Windows runs at sign-in starts it');
  reg('add', OFF, '/v', NAME, '/t', 'REG_BINARY', '/d', '030000000000000000000000', '/f');
  assert.equal((await ask()).on, false); assert.equal((await ask(true)).on, true); console.log('ok turned off in Task Manager shows as off, and can be turned on again');
  down(); reg('add', RUN, '/v', NAME, '/t', 'REG_SZ', '/d', '"C:\\gone\\node.exe" "C:\\gone\\helper.mjs"', '/f');
  start(); await up(); await new Promise(r => setTimeout(r, 1500)); assert.ok(reg('query', RUN, '/v', NAME).includes(dir)); console.log('ok a moved folder is corrected');
  assert.deepEqual(await ask(false), { can: true, on: false }); assert.equal(reg('query', RUN, '/v', NAME), null); console.log('ok turned off, and nothing is left behind');
} finally { reg('delete', RUN, '/v', NAME, '/f'); reg('delete', OFF, '/v', NAME, '/f'); try { down(); } catch {} }
