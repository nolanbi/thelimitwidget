# Changelog

## v3.9 (2026-12-24)
- New switch in Settings: "Open when I start my PC". It needs no admin rights, and Task Manager lists it under Startup apps
- After the computer sleeps, the widget keeps working and checks again within half a minute. Before, it could stop until you reopened it
- Removed the count of limit resets you have ready to use

## v3.8 (2026-12-24)
- Any number of open widget windows keep updating. Before, six or more made them all stop
- Opening the widget again replaces the window that's already open, unless you're in the middle of something in it

## v3.7 (2026-12-24)
- The top spot now says "Use next" instead of "Least used", and names the limit its number comes from. Each AI is ranked by its fullest limit
- When a limit resets, that AI is checked again right away, so it isn't passed over

## v3.6.2 (2026-12-24)
- After an update, an open widget waits for its helper before switching over, so it can't get stuck on Chrome's error page

## v3.6.1 (2026-12-24)
- Resets show right after an update, instead of at the next check
- An older widget left open no longer hides them

## v3.6 (2026-12-24)
- Shows how many limit resets you have ready to use, and when the first one ends. Only ChatGPT's tool shares this so far. The widget never uses a reset

## v3.5 (2026-12-24)
- Shows how much you have used instead of how much is left. Bars fill up as you use an AI, and a spent limit reads 100%
- The top spot shows the least used AI. "High" marks a limit that is 85% used or more

## v3.4.1 (2026-12-24)
- A widget left open during an update switches to the new version by itself
- Grok's sign-in hint names both companies its page may show
- Real screenshots on the GitHub page

## v3.4 (2026-12-24)
- Connect button for Claude and Grok. It installs the company's own tool, opens its sign-in in your browser, and the numbers appear. No typing
- Connect appears as soon as the widget opens, and again if a sign-in expires
- Gemini says plainly that it can't connect, and can be hidden or pasted in
- Simpler download page

## v3.3 (2026-12-24)
- Installs with a double-click as a Claude desktop app extension. No Node.js install and no typing
- Claude updates by itself every 10 minutes through Claude Code, with nothing to keep open. This replaces the status line
- Opens when Claude starts, or when you ask Claude to open it
- Opens at the right size when Chrome is already running

## v3.2.1 (2026-12-24)
- Starts with Smart App Control on. Windows blocks downloaded `.cmd` files, so the download no longer has any
- `node helper.mjs --starter` opens the widget and makes a double-click starter on your own PC

## v3.2 (2026-12-24)
- Updates by itself every 5 minutes while open. Turn it off in Settings
- Claude can update by itself through Claude Code in a terminal ("Connect Claude Code")
- Muse is hidden for now
- Closing the floating window no longer stops the countdowns

## v3.1 (2026-12-24)
- Reads Claude's new usage page, which shows "38%" without the word "used"
- Muse no longer mistakes extra tokens for the weekly limit
- Limits for a single model, credits and usage history are no longer mistaken for the main limits
- Added tests for the helper, and an MIT license

## v3 (2026-12-24)
- Real numbers. "Check all" reads ChatGPT through OpenAI's Codex tool, and Grok through xAI's tool if it is installed
- Claude, Gemini and Muse are updated by pasting in the usage page
- Pasted numbers show their age and are marked "Old" after 5 hours or once a limit resets
- "Keep on top" floats the widget above other apps
- ChatGPT shows a 5-hour limit again

## v2.2 (2026-12-24)
- Added a settings menu to show or hide each AI
- The layout grows to fill the space when fewer AIs are shown
- ChatGPT now shows a weekly limit only, to match the Pro plan

## v2.1 (2026-12-24)
- The dog moves at random: wags, sits, naps, blinks, tilts its head and hops

## v2 (2026-12-24)
- Pocket LCD design with a black background, sideways meters and one color per AI
- Added every state, a compact view and a light version

## v1 (2026-12-24)
- Ten style options
