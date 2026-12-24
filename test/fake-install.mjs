#!/usr/bin/env node
// Stands in for the companies' installers: after a moment, the tool is there.
import { chmodSync, copyFileSync } from 'node:fs';
const id = process.argv[2], to = id === 'claude' ? process.env.AI_LIMITS_CLAUDE : process.env.AI_LIMITS_GROK;
await new Promise(r => setTimeout(r, 1200));
if (process.env.FAKE_INSTALL !== 'fail') { copyFileSync(new URL(`./fake-${id}.mjs`, import.meta.url), to); chmodSync(to, 0o755); }
