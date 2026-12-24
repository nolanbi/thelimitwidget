// Runs the widget inside the Claude app, which brings its own Node.js.
// Claude talks to this file over stdin and stdout. It gets one tool, which opens the widget, and is never given your limits.
process.env.AI_LIMITS_IN_CLAUDE = '1';
const VERSION = require('./manifest.json').version;
const helper = import('./helper.mjs').catch(e => { console.error('AI limits could not start:', e.message); });
const TOOL = { name: 'open_ai_limits', title: 'Open AI limits', description: 'Opens the AI limits widget in its own window on this computer. Use it when the person asks to open or show the widget.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } };
const send = m => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
let started = false, buf = '';
async function answer(line) {
  let m; try { m = JSON.parse(line); } catch { return; }
  if (!m || m.id === undefined || !m.method) return;
  const ok = result => send({ id: m.id, result });
  if (m.method === 'initialize') return started = true, ok({ protocolVersion: m.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'ai-limits', title: 'AI limits', version: VERSION } });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: [TOOL] });
  if (m.method === 'tools/call' && m.params?.name === TOOL.name) {
    const h = await helper;
    if (h) h.showWidget();
    return ok({ content: [{ type: 'text', text: h ? 'The widget is open.' : 'The widget could not start.' }], isError: !h });
  }
  send({ id: m.id, error: { code: -32601, message: 'Method not found' } });
}
process.stdin.setEncoding?.('utf8');
process.stdin.on('data', d => { const lines = (buf += d).split('\n'); buf = lines.pop(); lines.forEach(answer); });
// The Claude app closed. Before the first message, give it a minute, because some hosts attach late.
process.stdin.on('end', () => started ? process.exit(0) : setTimeout(() => started || process.exit(0), 60_000));
