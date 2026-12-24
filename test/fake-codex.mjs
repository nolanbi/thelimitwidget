#!/usr/bin/env node
import readline from 'node:readline';
import { appendFileSync } from 'node:fs';
let ready = false; const s = m => process.stdout.write(JSON.stringify(m) + '\n'), mode = process.env.FAKE || 'ok';
if (process.argv[2] !== 'app-server') process.exit(2);
readline.createInterface({ input: process.stdin }).on('line', l => { const m = JSON.parse(l);
  if (m.method === 'initialize') s({ id: m.id, result: { userAgent: 'x' } }), s({ method: 'some/notice', params: {} });
  if (m.method === 'initialized') ready = true;
  if (m.method === 'account/rateLimits/read') { if (process.env.FAKE_LOG) appendFileSync(process.env.FAKE_LOG, '.'); if (mode === 'hang') return; if (!ready) return s({ id: m.id, error: { message: 'Not initialized' } });
    if (mode === 'out') return s({ id: m.id, error: { message: 'authentication required' } });
    const w = Math.floor(Date.now() / 1000); s({ id: m.id, result: { rateLimits: { limitId: 'codex', primary: { usedPercent: 28, windowDurationMins: 300, resetsAt: w + (process.env.FAKE_SOON ? 2 : 2460) }, secondary: { usedPercent: 45, windowDurationMins: 10080, resetsAt: w + 277200 } },
      rateLimitResetCredits: process.env.FAKE_RESETS ? { availableCount: 2, credits: process.env.FAKE_RESETS === 'count' ? null : [[9, 'available'], [5, 'available'], [1, 'redeemed']].map(([d, status], i) => ({ id: 'made-up-' + i, resetType: 'codexRateLimits', status, grantedAt: w, expiresAt: w + d * 86400 })) } : { availableCount: 0, credits: [] } } }); }
  if (/consume/.test(m.method) && process.env.FAKE_LOG) appendFileSync(process.env.FAKE_LOG, 'USED A RESET'); });
