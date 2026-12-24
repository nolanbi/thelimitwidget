// Stands in for the Claude app: runs the extension in Electron's own Node.js, not an installed one.
const { app, utilityProcess } = require('electron');
if (process.parentPort) {
  const { PassThrough } = require('node:stream'), input = new PassThrough();
  Object.defineProperty(process, 'stdin', { value: input });
  process.parentPort.on('message', e => input.write(e.data));
  require(process.argv[2]);
} else app.whenReady().then(() => {
  const child = utilityProcess.fork(__filename, [process.argv[2]], { stdio: 'pipe' });
  child.stdout.pipe(process.stdout); child.stderr.pipe(process.stderr);
  process.stdin.on('data', d => child.postMessage(d.toString()));
});
