# AI limits widget

A small desktop widget for Windows, styled like a pocket LCD game, that shows how much of your AI subscriptions you have used.

<img src="docs/widget-main.png" width="340" alt="The widget with real numbers: use Claude next, at 69% for the week. ChatGPT is high at 88% with 1 reset to use, and Grok is used up">

## [Download the widget](https://github.com/nolanbi/thelimitwidget/raw/main/AI-limits.mcpb)

It runs inside the free [Claude desktop app](https://claude.com/download) for Windows, so install that first if you don't have it. Smart App Control can stay on.

1. **Double-click the file you downloaded**, `AI-limits.mcpb`. Claude opens. Press **Install**.
2. **The widget opens.** ChatGPT fills in by itself if you have its desktop app.
3. **Press Connect** next to Claude and Grok, and sign in when your browser opens. You do this once.

After that it updates by itself. **Check all** updates everything right away, and **Keep on top** floats it above your other apps.

<img src="docs/connect.png" width="320" alt="The Connect card for Claude, with two steps: install and sign in">

<details>
<summary>Double-clicking does nothing, or Windows asks which app to use</summary>

In Claude, open **Settings > Desktop app** and press **Manage** next to **Extensions**. Drag the file into that window, then press **Install**. If there is no Extensions row, your organization has turned extensions off.
</details>

<details>
<summary>The widget closed. How do I get it back?</summary>

Open <http://localhost:4737> while Claude is running, or ask Claude to "open AI limits". It also opens each time Claude starts. You can turn that off in the extension's settings. Opening it again replaces the window you already have, so they don't pile up.
</details>

## What it looks like

Real numbers from real Claude, ChatGPT and Grok accounts, on December 24, 2026.

| Make the window short for a compact view | Hide any AI in Settings |
|---|---|
| <img src="docs/widget-compact.png" width="340" alt="The compact view: use Claude next, at 69%, ChatGPT high at 88% with 1 reset, Grok used up"> | <img src="docs/widget-settings.png" width="340" alt="Settings, with a switch for each AI and one for updating by itself"> |

## What connects

| AI | What Connect does | Updates |
|---|---|---|
| ChatGPT | Uses the ChatGPT desktop app | Every 5 minutes |
| Claude | Installs [Claude Code](https://code.claude.com/docs/en/setup), about 300 MB, and opens its sign-in. Needs a paid plan | Every 10 minutes |
| Grok | Installs [Grok Build](https://docs.grok.com/build/overview), about 1.7 GB, and opens its sign-in. Choose **Continue with Grok** | Every 5 minutes |
| Gemini | **Can't connect.** There is no official way for a widget to read it | When you paste its numbers in |

**Use next:** the top spot shows the AI with the most room. Each AI is ranked by its fullest limit, because that's the one that would stop you. An AI at 5% for its 5-hour limit but 88% for its week counts as 88%.

**Resets you can use:** if ChatGPT has given you a limit reset, the widget shows how many you have and when the first one ends. It never uses one for you. Claude Code and Grok Build don't share theirs, so check [Claude's usage page](https://claude.ai/settings/usage) for Claude's.

You never have to use Claude Code or Grok Build. Nothing is installed until you press Connect. Checking Claude doesn't use any of your plan. The sign-ins expire now and then, and the widget says so when they do.

It updates only while the widget is open. In **Settings** you can hide an AI or turn automatic updates off.

**What has been tested:** Connect, Check all and automatic updates with real ChatGPT, Claude and Grok accounts, on a Windows 11 PC that uses Smart App Control. That PC [runs it without the Claude app](#run-it-without-the-claude-app). Installing it inside the Claude app has only been tested with a stand-in.

## Privacy and account safety

- It checks when it opens, every few minutes while open, and when you press the button. After a failed check it waits longer, up to an hour.
- It never reads a website, login file, password or key. When you press Connect, the company's own tool opens its own sign-in page.
- The tools it runs are made by OpenAI, Anthropic and xAI, and come from their official installers.
- Pasted text is read on your computer. Only the numbers are kept, in your browser.
- The helper accepts requests from the widget only, and stops when Claude closes.
- Claude is never given your limits. The extension offers it one thing: opening the widget.

Use it for yourself. OpenAI does not permit commercial or hosted use of the ChatGPT sign-in this relies on. Each company's terms apply and can change.

## Run it without the Claude app

[Download the code](https://github.com/nolanbi/thelimitwidget/archive/refs/heads/main.zip), install [Node.js](https://nodejs.org), and run `node helper.mjs --starter` in the folder. It opens the widget and makes a double-click starter, **Open AI limits**, for next time.

## Change it

Edit the files in `src/`, then run `python build.py`. Test with `node test/read.test.mjs`, `node test/helper.test.mjs` and `node test/extension.test.mjs`.

| Path | What it is |
|---|---|
| `AI-limits.mcpb` | The download: the widget as a Claude app extension |
| `index.html` | The widget |
| `helper.mjs` | The local helper that asks the tools |
| `states.html` | Every state on one page, with sample numbers |
| `src/`, `extension/` | Source files |
| `versions/` | Earlier versions and the first 10 style options |
| `fonts/licenses/` | Licenses for the embedded fonts |

## License

[MIT](LICENSE) for the code. The embedded fonts keep their own licenses.

Not affiliated with Anthropic, OpenAI, Google or xAI.
