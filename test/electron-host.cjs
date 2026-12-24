// Stands in for the Claude app: runs the packed extension in Electron's own Node.js, not an installed one.
const { app, utilityProcess } = require('electron');
if (process.parentPort) {
  require(process.argv[2]);
  process.parentPort.on('message', e => process.stdin.emit('data', Buffer.from(e.data)));
} else app.whenReady().then(async () => {
  const pause = ms => new Promise(r => setTimeout(r, ms)), log = s => require('node:fs').appendFileSync('electron.log', s + '\n');
  let out = ''; const child = utilityProcess.fork(__filename, [process.argv[2]], { stdio: 'pipe' });
  child.stdout.on('data', d => out += d); child.stderr.on('data', d => log('stderr ' + d)); child.on('exit', c => log('exit ' + c));
  const ask = async (id, method, params) => { child.postMessage(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    for (let i = 0; i < 100; i++) { const m = out.split('\n').filter(l => l[0] === '{').map(l => { try { return JSON.parse(l); } catch { return {}; } }).find(m => m.id === id); if (m) return m; await pause(100); } throw new Error('no answer to ' + method); };
  try {
    await pause(1500);
    if ((await ask(1, 'initialize', {})).result.serverInfo.name !== 'ai-limits') throw new Error('wrong name'); log('ok answers');
    if ((await ask(2, 'tools/call', { name: 'open_ai_limits' })).result.isError) throw new Error('did not open'); log('ok opens');
    const html = await (await fetch('http://localhost:4798/')).text(); if (!html.includes('AI limits')) throw new Error('no page'); log('ok serves the widget');
    await pause(5000); log('PASS'); app.exit(0);
  } catch (e) { log('FAIL ' + e.message + ' out=' + out.slice(0, 500)); app.exit(1); }
});
