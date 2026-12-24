#!/usr/bin/env node
// The shapes are from the types in Anthropic's Agent SDK (SDKUsageReport). The numbers are made up.
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
const a = process.argv.slice(2), mode = process.env.FAKE_CLAUDE || 'ok', say = o => console.log(JSON.stringify(o));
if (a[0] === '--version') { console.log(mode === 'old' ? '2.1.80 (Claude Code)' : '2.1.358 (Claude Code)'); process.exit(0); }
// With FAKE_STATE, the sign-in is a file, so Connect can be tested from start to finish.
const state = process.env.FAKE_STATE && process.env.FAKE_STATE + '-claude', signedIn = state ? existsSync(state) : mode !== 'out';
if (a[0] === 'auth' && a[1] === 'login') {
  console.log('Opening browser to sign in');
  if (process.env.FAKE_LOGIN === 'hang') await new Promise(r => setTimeout(r, 60_000));
  await new Promise(r => setTimeout(r, 1500));
  if (process.env.FAKE_LOGIN === 'fail') process.exit(1);
  writeFileSync(state, ''); process.exit(0);
}
if (a[0] === 'auth') { say({ loggedIn: signedIn }); process.exit(0); }
if (a[0] !== '-p' || a[1] !== '/usage') process.exit(2);
if (process.env.FAKE_LOG) appendFileSync(process.env.FAKE_LOG, 'c');
const row = (kind, percent, h, scope = null) => ({ kind, group: kind === 'session' ? 'session' : 'weekly', percent, resets_at: new Date(Date.now() + h * 36e5).toISOString(), scope, severity: 'normal', is_active: false });
say({ type: 'system', subtype: 'init' });
say({ type: 'assistant', message: { model: '<synthetic>', content: [{ type: 'text', text: 'Current session' }] }, usage_report: { session: {}, rate_limits: mode === 'ok' && signedIn ? { limits: [row('session', 23.4, 2), row('weekly_scoped', 90, 90, { model: { display_name: 'Fable' } }), row('weekly_all', 41, 90)] } : null } });
say({ type: 'result', subtype: 'success', num_turns: mode === 'paid' ? 1 : 0, total_cost_usd: mode === 'paid' ? 0.01 : 0, local_command: 'usage' });
