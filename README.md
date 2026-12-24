# AI limits widget

A small desktop widget, styled like a pocket LCD game, that shows how much of your AI subscriptions you have left.

![The widget in its main and compact sizes](docs/widget.png)

**Status:** design preview. The numbers are samples, and "Check all" is a demo until real readings are connected.

## What it does

- Shows percent left and a reset countdown for Claude, ChatGPT, Gemini, Grok and Meta Muse
- Names the AI with the most left, judged by the lower of its limits
- Settings menu to choose which AIs are shown
- Main view (320 x 400) and compact view (280 x 120), in black and light
- Works with a keyboard and respects reduced motion
- A little dog that wags, sits, naps, blinks, tilts its head and hops

## Try it

Download `index.html` and open it in a browser. It is one file and needs nothing else.

## Change it

1. Edit `src/widget.html`.
2. Run `python build.py` to write a new `index.html`.

## Files

| Path | What it is |
|---|---|
| `index.html` | The current version, with every state on one page |
| `src/` | The source and embedded fonts |
| `versions/` | Earlier versions and the first 10 style options |
| `fonts/licenses/` | Licenses for the embedded fonts |

Not affiliated with Anthropic, OpenAI, Google, xAI or Meta.
