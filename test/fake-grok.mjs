#!/usr/bin/env node
import { existsSync, writeFileSync } from 'node:fs';
const state = process.env.FAKE_STATE && process.env.FAKE_STATE + '-grok';
if (process.argv[2] === 'login') { await new Promise(r => setTimeout(r, 800)); writeFileSync(state, ''); process.exit(0); }
if (process.env.FAKE_GROK === 'out' || state && !existsSync(state)) { console.error('Error: Not signed in.'); process.exit(1); }
console.log(JSON.stringify({ status: 'ok', plan: 'Super', period: 'weekly', usedPercent: 12.4, resetsAt: new Date(Date.now() + 3 * 864e5).toISOString(), partialFailure: null }));
