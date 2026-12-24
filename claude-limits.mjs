// Claude Code runs this as its status line and hands it your limits. It saves those numbers and nothing else.
// Connect with --setup, undo with --remove. No network, and it never reads sign-in files.
import { constants, copyFileSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const COMMAND = `node "${fileURLToPath(import.meta.url).replaceAll('\\', '/')}"`;
const say = s => process.stdout.write(s + '\n');
process.stdout.on('error', () => {});

function replaceFile(path, text) {
  const tmp = `${path}.${process.pid}.tmp`;
  try { writeFileSync(tmp, text); renameSync(tmp, path); } catch (e) { rmSync(tmp, { force: true }); throw e; }
}

async function statusLine() {
  let line = '';
  try {
    let raw = '';
    if (!process.stdin.isTTY) for await (const d of process.stdin.setEncoding('utf8')) raw += d;
    const limits = JSON.parse(raw.replace(/^\uFEFF/, ''))?.rate_limits;
    const read = w => Number.isFinite(w?.used_percentage) && Number.isFinite(w?.resets_at) ? [w.used_percentage, w.resets_at] : undefined;
    const five = read(limits?.five_hour), week = read(limits?.seven_day);
    const left = w => Math.round(Math.min(100, Math.max(0, 100 - w[0]))) + '% left';
    line = [five && `5h ${left(five)}`, week && `week ${left(week)}`].filter(Boolean).join(' · ');
    if (five || week) {
      const dir = process.env.AI_LIMITS_DIR || join(homedir(), '.ai-limits');
      mkdirSync(dir, { recursive: true });
      replaceFile(join(dir, 'claude.json'), JSON.stringify({ t: Date.now(), five, week }));
    }
  } catch {}
  say(line);
}

function connect(remove) {
  const dir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), file = join(dir, 'settings.json');
  let raw = null, settings = {};
  try { raw = readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (raw !== null) {
    try { settings = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch { settings = null; }
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return say(`Couldn't read ${file} as JSON, so nothing was changed. Fix that file and try again.`);
  }
  const now = settings.statusLine, ours = now?.command === COMMAND;
  if (remove) {
    if (!ours) return say('AI limits is not connected to Claude Code. Nothing was changed.');
    delete settings.statusLine;
  } else {
    if (ours) return say('Claude Code is already connected. Numbers appear after the next reply in Claude Code in a terminal.');
    if (now != null) return say(`Claude Code already has a different status line, so nothing was changed.\nTo use this one instead, set the statusLine command in ${file} to:\n${COMMAND}`);
    settings.statusLine = { type: 'command', command: COMMAND };
  }
  mkdirSync(dir, { recursive: true });
  if (raw !== null) {
    try { copyFileSync(file, file + '.before-ai-limits', constants.COPYFILE_EXCL); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  replaceFile(raw === null ? file : realpathSync(file), JSON.stringify(settings, null, 2) + '\n'); // realpath keeps a linked settings file linked
  say(remove ? 'Disconnected. Claude Code no longer shares its limits.' : 'Connected. Numbers appear after the next reply in Claude Code in a terminal.');
}

const mode = process.argv[2];
if (mode === '--setup' || mode === '--remove') {
  try { connect(mode === '--remove'); } catch (e) { say(`Couldn't change Claude Code's settings: ${e.message}`); }
} else await statusLine();
