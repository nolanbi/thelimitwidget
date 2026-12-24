# AI limits widget

A small desktop widget for Windows, styled like a pocket LCD game, that shows how much of your AI subscriptions you have left.

![The widget showing four AIs](docs/widget.png)

## [Download the widget (zip)](https://github.com/nolanbi/thelimitwidget/archive/refs/heads/main.zip)

> **Not tested yet with real accounts, or on a PC with Smart App Control on.** It starts on Windows and passes its tests, which use stand-ins for the AI tools.

## Start it

1. Install [Node.js](https://nodejs.org) if you don't have it.
2. Unzip the download and open the folder.
3. Click the folder's address bar, type `cmd` and press Enter.
4. Type `node helper.mjs --starter` and press Enter. The widget opens. Minimize the black window, but keep it open.
5. The numbers fill in and then update every 5 minutes. **Check all** updates them right away.
6. Press **Keep on top** to float it above your other apps.

Next time, double-click **Open AI limits** in the same folder. Step 4 made it for you.

If Windows blocks the Node.js installer, download the **Standalone Binary (zip)** from [nodejs.org](https://nodejs.org/en/download) instead, and copy its `node.exe` into the widget folder. You don't need to turn off Smart App Control.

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

1. Open `cmd` in the widget folder, as above, and run `node claude-limits.mjs --setup`.
2. Use Claude Code in a terminal as usual. Its limits show up after the next reply.

This adds a [status line](https://code.claude.com/docs/en/statusline) to your Claude Code settings and keeps a copy of the old settings. It doesn't replace a status line you already have. If you move this folder, connect again. To undo it, run `node claude-limits.mjs --remove` in this folder.

## Privacy and account safety

- It checks when it opens, every 5 minutes while open, and when you press the button. After a failed check it waits longer, up to an hour.
- Claude's numbers come from Claude Code itself. The widget never asks Anthropic for anything, and saves only the percentages and reset times, in `.ai-limits` in your user folder.
- It never opens or reads a website for you, and never reads a login file, password or key.
- The two tools it runs are made by OpenAI and xAI, and use the sign-in you already have.
- Pasted text is read on your computer. Only the numbers are kept, in your browser.
- The helper accepts requests from the widget only, and stops after you close it.

Use it for yourself. OpenAI does not permit commercial or hosted use of the ChatGPT sign-in this relies on. Each company's terms apply and can change.

## Change it

Edit the files in `src/`, then run `python build.py`. Test with `node test/read.test.mjs`, `node test/helper.test.mjs` and `node test/claude.test.mjs`.

| Path | What it is |
|---|---|
| `index.html` | The widget |
| `helper.mjs` | The local helper that asks the tools |
| `claude-limits.mjs` | Saves the limits Claude Code shares |
| `states.html` | Every state on one page, with sample numbers |
| `src/` | Source files |
| `versions/` | Earlier versions and the first 10 style options |
| `fonts/licenses/` | Licenses for the embedded fonts |

## License

[MIT](LICENSE) for the code. The embedded fonts keep their own licenses.

Not affiliated with Anthropic, OpenAI, Google or xAI.
