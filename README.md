# AI limits widget

A small desktop widget for Windows, styled like a pocket LCD game, that shows how much of your AI subscriptions you have left.

![The widget showing five AIs](docs/widget.png)

## Start it

1. Install [Node.js](https://nodejs.org) if you don't have it.
2. Download this project and open the folder.
3. Double-click **Start AI limits**.
4. Press **Check all**.
5. Press **Keep on top** to float it above your other apps.

## Where the numbers come from

| AI | How it updates |
|---|---|
| ChatGPT | "Check all", through the Codex tool that comes with the ChatGPT desktop app |
| Grok | "Check all" if xAI's `grok` tool is installed, otherwise paste |
| Claude, Gemini, Muse | Press Update, then paste in your usage page |

## Privacy and account safety

- It checks only when you press the button. A repeat press within 30 seconds reuses the last answer.
- It never opens or reads a website for you, and never reads a login file, password or key.
- The two tools it runs are made by OpenAI and xAI, and use the sign-in you already have.
- Pasted text is read on your computer. Only the numbers are kept, in your browser.
- The helper accepts requests from the widget only, and stops after you close it.

Use it for yourself. OpenAI does not permit commercial or hosted use of the ChatGPT sign-in this relies on. Each company's terms apply and can change.

## Change it

Edit the files in `src/`, then run `python build.py`. Run `node test/read.test.mjs` to test the page reader and `node test/helper.test.mjs` to test the helper.

| Path | What it is |
|---|---|
| `index.html` | The widget |
| `helper.mjs` | The local helper that "Check all" uses |
| `states.html` | Every state on one page, with sample numbers |
| `src/` | Source files |
| `versions/` | Earlier versions and the first 10 style options |
| `fonts/licenses/` | Licenses for the embedded fonts |

## License

[MIT](LICENSE) for the code. The embedded fonts keep their own licenses.

Not affiliated with Anthropic, OpenAI, Google, xAI or Meta.
