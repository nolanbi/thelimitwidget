#!/usr/bin/env node
import readline from 'node:readline';
let ready = false; const s = m => process.stdout.write(JSON.stringify(m) + '\n'), mode = process.env.FAKE || 'ok';
if (process.argv[2] !== 'app-server') process.exit(2);
readline.createInterface({ input: process.stdin }).on('line', l => { const m = JSON.parse(l);
  if (m.method === 'initialize') s({ id: m.id, result: { userAgent: 'x' } }), s({ method: 'some/notice', params: {} });
  if (m.method === 'initialized') ready = true;
  if (m.method === 'account/rateLimits/read') { if (mode === 'hang') return; if (!ready) return s({ id: m.id, error: { message: 'Not initialized' } });
    if (mode === 'out') return s({ id: m.id, error: { message: 'authentication required' } });
    const w = Math.floor(Date.now() / 1000); s({ id: m.id, result: { rateLimits: { limitId: 'codex', primary: { usedPercent: 67, windowDurationMins: 300, resetsAt: w + 3240 }, secondary: { usedPercent: 80, windowDurationMins: 10080, resetsAt: w + 223200 } } } }); } });
