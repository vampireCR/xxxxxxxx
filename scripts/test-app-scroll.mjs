import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const shell = await readFile(new URL('../applebook-tg-shell.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../applebook-tg.css', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

assert.match(shell, /h\.toggle\('tg-app-scroll',true\)/,
  'every authenticated route must enable the shared app scroll mode');
assert.match(shell, /h\.toggle\('tg-profile-scroll',p==='prof'\)/,
  'profile route marker must remain available for profile-specific behavior');
assert.match(css, /html\.tg-on\.tg-app-scroll #ct\{[^}]*overflow-y:auto/s,
  'all app screens must have a vertically scrollable content surface');
assert.match(css, /html\.tg-on\.tg-app-scroll #mn\{[^}]*height:100dvh/s,
  'shared app scroll viewport must have a bounded height');
assert.match(css, /overscroll-behavior-y:contain/,
  'profile scrolling must not unexpectedly chain to the page');
assert.match(html, /applebook-tg\.css\?v=20261230-v62/,
  'updated shared scroll CSS must bypass stale browser cache');
assert.match(html, /applebook-tg-shell\.js\?v=20261230-v62/,
  'updated route handling must bypass stale browser cache');
assert.doesNotMatch(shell, /h\.toggle\('tg-app-scroll',\s*p\s*===/ ,
  'shared scroll mode must not be restricted to a single route');
console.log('App-wide scroll regression checks passed.');
