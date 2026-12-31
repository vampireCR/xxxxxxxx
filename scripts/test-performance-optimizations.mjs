import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const cloud = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
const virtual = await readFile(new URL('../applebook-virtual-integration.js', import.meta.url), 'utf8');
const virtualList = await readFile(new URL('../applebook-virtual-list.js', import.meta.url), 'utf8');

assert.match(html, /function messagesByPeer\(userId\)/,
  'direct-message history must be grouped and cached by peer');
assert.match(html, /userLookupMap=new Map\(\)/,
  'profile lookup must use a UUID map rather than repeated array scans');
assert.match(html, /peerMessages\.get\(to\)/,
  'chat rendering must reuse the per-peer message index');
assert.doesNotMatch(html, /var l=all\.filter\(function\(m\)\{return m\.from===to\|\|m\.to===to\}\)\.sort/,
  'chat rendering must not filter and sort the full message array on every open');
assert.match(cloud, /const HISTORY_PAGE_SIZE = 50/,
  'older chat history must load in bounded cursor pages');
assert.match(cloud, /\.lt\('created_at', cursor\)/,
  'older history must use a timestamp cursor rather than OFFSET');
assert.match(cloud, /const signingInFlight = new Map\(\)/,
  'simultaneous signed URL requests for one path must be deduplicated');
assert.match(cloud, /if \(channel && listeningFor === authUser\.id\) return/,
  'Realtime listeners must not be duplicated for the same authenticated user');
assert.match(virtual, /new window\.ABVirtualList/,
  'virtualized views must remain wired into the app');
assert.match(html, /function postCommentsHtml\(post\)/,
  'comment markup must be memoized per post');
assert.match(html, /function postsByAuthor\(userId\)/,
  'profile post lists must be indexed by author');
assert.match(html, /function getFeedItems\(user\)/,
  'feed filtering and sorting must reuse a stable cache');
assert.match(html, /window\.ABClearViewCaches=function\(\)/,
  'view caches must have an explicit logout cleanup hook');
assert.match(cloud, /signedCache\.clear\(\)/,
  'signed URL bearer-token cache must be cleared on logout/account switch');
assert.match(cloud, /getElementById\('ct'\)\?\.replaceChildren\(\)/,
  'previous account private DOM must be cleared immediately during session reset');
assert.match(cloud, /signedCacheKey = \(path, userId = authUser\?\.id\)/,
  'signed URL cache entries must be namespaced to the authenticated user');
assert.match(cloud, /table: 'messages', filter: 'sender_id=eq.'/,
  'Realtime message events must be filtered to the current sender');
assert.match(cloud, /table: 'messages', filter: 'receiver_id=eq.'/ ,
  'Realtime message events must be filtered to the current receiver');
assert.match(cloud, /realtimeRetryCount\+\+/,
  'Realtime channel failures must use bounded exponential reconnect backoff');
assert.match(cloud, /S\.log = \[\]; S\.cfg = seed\(\)\.cfg/ ,
  'account reset must clear owner-only in-memory state as well as user data');
assert.match(cloud, /if \(document.hidden\) \{ clearInterval\(presenceTimer\)/,
  'presence heartbeat must pause while the tab is hidden');
assert.match(virtual, /feedOverscan = lowMemory \? 2 : 4/,
  'feed overscan must adapt to lower-memory mobile devices');
assert.match(virtualList, /if \(items === this.items\) return;/,
  'virtual list must skip work when the item array is unchanged');
console.log('Performance regression checks passed: profile lookup, per-chat history index, cursor pagination, cached feed/comments, logout cache isolation, filtered Realtime, mobile overscan and Signed URL dedupe.');
