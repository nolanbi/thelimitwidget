# AI limits widget

A small desktop widget for Windows, styled like a pocket LCD game, that shows how much of your AI subscriptions you have left.

![The widget showing four AIs](docs/widget.png)

## [Download the widget](https://github.com/nolanbi/thelimitwidget/raw/main/AI-limits.mcpb)

It installs into the free [Claude desktop app](https://claude.com/download) for Windows. There is nothing else to install, and Smart App Control stays on.

1. Download **AI-limits.mcpb** and double-click it. Claude opens.
2. Press **Install**. The widget opens by itself a few seconds later.
3. Press **Keep on top** to float it above your other apps.

The widget opens each time Claude starts, and keeps updating while Claude is running. If you close it, open <http://localhost:4737> or ask Claude to "open AI limits". Extension settings in Claude have a switch to stop it opening by itself.

If double-clicking does nothing, open Claude's settings, find **Extensions**, and drag the file in.

> **Not tested yet inside the real Claude app.** It passes its tests on Windows, which use a stand-in for it. ChatGPT's limits have been read with a real account.

## Where the numbers come from

| AI | How it updates |
|---|---|
| ChatGPT | By itself every 5 minutes, through the Codex tool that comes with the ChatGPT desktop app |
| Grok | By itself every 5 minutes if xAI's `grok` tool is installed, otherwise paste |
| Claude | By itself after each reply in Claude Code in a terminal, once connected (below), otherwise paste |
| Gemini | Press Update, then paste in your usage page. We found no official tool for this |

It updates only while the widget is open. To turn that off, open **Settings** and switch off **Update by itself**.

### Connect Claude

This needs Claude Code in a terminal and a Pro, Max or Ultra plan. If you use only the Claude desktop app, paste instead.

1. [Download the code](https://github.com/nolanbi/thelimitwidget/archive/refs/heads/main.zip) and unzip it somewhere it can stay. You also need [Node.js](https://nodejs.org).
2. In that folder, run `node claude-limits.mjs --setup`.
3. Use Claude Code in a terminal as usual. Its limits show up after the next reply.

This adds a [status line](https://code.claude.com/docs/en/statusline) to your Claude Code settings and keeps a copy of the old settings. It doesn't replace a status line you already have. If you move this folder, connect again. To undo it, run `node claude-limits.mjs --remove` in this folder.

## Privacy and account safety

- It checks when it opens, every 5 minutes while open, and when you press the button. After a failed check it waits longer, up to an hour.
- Claude's numbers come from Claude Code itself. The widget never asks Anthropic for anything, and saves only the percentages and reset times, in `.ai-limits` in your user folder.
- It never opens or reads a website for you, and never reads a login file, password or key.
- The two tools it runs are made by OpenAI and xAI, and use the sign-in you already have.
- Pasted text is read on your computer. Only the numbers are kept, in your browser.
- The helper accepts requests from the widget only, and stops when Claude closes.
- Claude is never given your limits. The extension offers it one thing: opening the widget.

Use it for yourself. OpenAI does not permit commercial or hosted use of the ChatGPT sign-in this relies on. Each company's terms apply and can change.

## Run it without the Claude app

[Download the code](https://github.com/nolanbi/thelimitwidget/archive/refs/heads/main.zip), install [Node.js](https://nodejs.org), and run `node helper.mjs --starter` in the folder. It opens the widget and makes a double-click starter, **Open AI limits**, for next time.

## Change it

Edit the files in `src/`, then run `python build.py`. Test with `node test/read.test.mjs`, `node test/helper.test.mjs`, `node test/claude.test.mjs` and `node test/extension.test.mjs`.

| Path | What it is |
|---|---|
| `AI-limits.mcpb` | The download: the widget as a Claude app extension |
| `index.html` | The widget |
| `helper.mjs` | The local helper that asks the tools |
| `claude-limits.mjs` | Saves the limits Claude Code shares |
| `states.html` | Every state on one page, with sample numbers |
| `src/`, `extension/` | Source files |
| `versions/` | Earlier versions and the first 10 style options |
| `fonts/licenses/` | Licenses for the embedded fonts |

## License

[MIT](LICENSE) for the code. The embedded fonts keep their own licenses.

Not affiliated with Anthropic, OpenAI, Google or xAI.
