#!/usr/bin/env node
// A stand-in for Windows' reg.exe, kept in one file. Names are "key|value".
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const [, , verb, key, ...rest] = process.argv, file = process.env.FAKE_REG, all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const arg = f => rest[rest.indexOf(f) + 1], name = key + '|' + arg('/v');
if (process.env.FAKE_REG_NO && verb !== 'query') process.exit(1);
if (verb === 'add') all[name] = [arg('/t'), arg('/d')];
else if (!(name in all)) process.exit(1);
else if (verb === 'delete') delete all[name];
else console.log(`\n${key}\n    ${arg('/v')}    ${all[name].join('    ')}\n`);
writeFileSync(file, JSON.stringify(all));
