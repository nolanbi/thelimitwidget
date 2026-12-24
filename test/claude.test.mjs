// Runs the Claude Code status line script against temp folders. No account, no network, real settings untouched.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const script = fileURLToPath(new URL('../claude-limits.mjs', import.meta.url));
const commandFor = p => `node "${p.replaceAll('\\', '/')}"`, ours = { type: 'command', command: commandFor(script) };

const t = (name, run) => {
  const root = mkdtempSync(join(tmpdir(), 'ai limits ')), data = join(root, 'data', 'deep'), config = join(root, 'config');
  const go = (input, args = [], file = script) => {
    const r = spawnSync(process.execPath, [file, ...args], { input, encoding: 'utf8', env: { ...process.env, AI_LIMITS_DIR: data, CLAUDE_CONFIG_DIR: config } });
    assert.equal(r.status, 0); assert.equal(r.stderr, '');
    return r.stdout;
  };
  const settings = join(config, 'settings.json'), backup = settings + '.before-ai-limits';
  const c = {
    root, data, config, settings, backup, go,
    line: x => go(typeof x === 'string' ? x : JSON.stringify(x)), setup: () => go('', ['--setup']), remove: () => go('', ['--remove']),
    saved: () => JSON.parse(readFileSync(join(data, 'claude.json'), 'utf8')),
    put: s => { mkdirSync(config, { recursive: true }); writeFileSync(settings, s); }, text: () => readFileSync(settings, 'utf8'), json: () => JSON.parse(readFileSync(settings, 'utf8')),
  };
  try { run(c); } finally { rmSync(root, { recursive: true, force: true }); }
  console.log('ok', name);
};
const five_hour = { used_percentage: 38.2, resets_at: 1800000000 }, seven_day = { used_percentage: 6, resets_at: 1800500000 };

t('saves the two windows and nothing else', c => {
  const before = Date.now();
  assert.equal(c.line({ session_id: 'secret', cwd: '/secret', rate_limits: { five_hour: { ...five_hour, extra: 'secret' }, seven_day, other: 'secret' } }), '5h 62% left · week 94% left\n');
  const { t: at, ...rest } = c.saved();
  assert.ok(at >= before && at <= Date.now());
  assert.deepEqual(rest, { five: [38.2, 1800000000], week: [6, 1800500000] });
  assert.deepEqual(readdirSync(c.data), ['claude.json']);
});
t('leaves out a missing or bad window', c => {
  assert.equal(c.line({ rate_limits: { seven_day } }), 'week 94% left\n');
  assert.deepEqual(Object.keys(c.saved()), ['t', 'week']);
  assert.equal(c.line({ rate_limits: { five_hour, seven_day: { used_percentage: '6', resets_at: null } } }), '5h 62% left\n');
  assert.deepEqual(Object.keys(c.saved()), ['t', 'five']);
});
t('keeps the shown number within 0 to 100', c => {
  assert.equal(c.line({ rate_limits: { five_hour: { ...five_hour, used_percentage: 130 }, seven_day: { ...seven_day, used_percentage: -5 } } }), '5h 0% left · week 100% left\n');
});
t('no limits or garbage leaves the last save alone', c => {
  const bad = ['', 'garbage', 'null', '[]', '{}', '{"rate_limits":null}', '{"rate_limits":{"five_hour":5}}', '{"rate_limits":{"five_hour":{"used_percentage":1e999,"resets_at":1}}}'];
  for (const x of bad) assert.equal(c.line(x), '\n');
  assert.ok(!existsSync(c.data));
  c.line({ rate_limits: { five_hour } });
  const was = c.saved();
  for (const x of bad) c.line(x);
  assert.deepEqual(c.saved(), was);
});
t('a folder it cannot write to still prints', c => {
  writeFileSync(join(c.root, 'data'), '');
  assert.equal(c.line({ rate_limits: { five_hour } }), '5h 62% left\n');
});
t('setup makes new settings, and twice is fine', c => {
  assert.match(c.setup(), /^Connected\..*next reply/);
  assert.deepEqual(c.json(), { statusLine: ours });
  assert.ok(!existsSync(c.backup));
  assert.match(c.setup(), /already connected/);
});
t('setup keeps other settings and a first copy', c => {
  const first = '{"model":"opus","env":{"A":"1"}}';
  c.put(first); c.setup();
  assert.deepEqual(c.json(), { model: 'opus', env: { A: '1' }, statusLine: ours });
  assert.equal(readFileSync(c.backup, 'utf8'), first);
  c.put('{"model":"haiku"}'); c.setup();
  assert.equal(readFileSync(c.backup, 'utf8'), first);
  assert.deepEqual(readdirSync(c.config).sort(), ['settings.json', 'settings.json.before-ai-limits']);
});
t('someone else\'s status line is left alone', c => {
  const s = '{"statusLine":{"type":"command","command":"mine.sh"}}';
  c.put(s);
  assert.ok(c.setup().includes(ours.command)); assert.equal(c.text(), s);
  assert.match(c.remove(), /not connected/); assert.equal(c.text(), s);
  assert.ok(!existsSync(c.backup));
});
t('settings with a BOM work', c => {
  c.put('\uFEFF{"model":"opus"}'); c.setup();
  assert.deepEqual(c.json(), { model: 'opus', statusLine: ours });
});
t('broken settings are left alone', c => {
  for (const s of ['{"model":', '', '[]', 'null']) {
    c.put(s);
    assert.match(c.setup(), /nothing was changed/); assert.equal(c.text(), s);
    assert.match(c.remove(), /nothing was changed/); assert.equal(c.text(), s);
  }
  assert.ok(!existsSync(c.backup));
});
t('remove takes out only our line', c => {
  c.put('{"model":"opus"}'); c.setup();
  assert.match(c.remove(), /^Disconnected/);
  assert.deepEqual(c.json(), { model: 'opus' });
  assert.match(c.remove(), /not connected/);
});
t('remove with no settings makes none', c => { c.remove(); assert.ok(!existsSync(c.config)); });
t('a path with spaces runs as written', c => {
  const dir = join(c.root, 'My Apps'), file = join(dir, 'claude-limits.mjs');
  mkdirSync(dir); copyFileSync(script, file);
  c.go('', ['--setup'], file);
  const { command } = c.json().statusLine;
  assert.ok(command.endsWith('/My Apps/claude-limits.mjs"') && !command.includes('\\'));
  const r = spawnSync(command, { shell: true, input: JSON.stringify({ rate_limits: { five_hour } }), encoding: 'utf8', env: { ...process.env, AI_LIMITS_DIR: c.data } });
  assert.equal(r.stdout, '5h 62% left\n');
});
