// Stands in for the Claude app: runs the extension in Electron's own Node.js, not an installed one.
const { app, utilityProcess } = require('electron');
if (process.parentPort) {
  require(process.argv[2]);
  process.parentPort.on('message', e => process.stdin.emit('data', Buffer.from(e.data)));
} else app.whenReady().then(() => {
  const child = utilityProcess.fork(__filename, [process.argv[2]], { stdio: 'pipe' });
  child.stdout.pipe(process.stdout); child.stderr.pipe(process.stderr);
  process.stdin.on('data', d => child.postMessage(d.toString()));
});
