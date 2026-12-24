#!/usr/bin/env node
if (process.env.FAKE_GROK === 'out') { console.error('Error: Not signed in.'); process.exit(1); }
console.log(JSON.stringify({ status: 'ok', plan: 'Super', period: 'weekly', usedPercent: 12.4, resetsAt: new Date(Date.now() + 3 * 864e5).toISOString(), partialFailure: null }));
