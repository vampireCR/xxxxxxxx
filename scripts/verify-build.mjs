import { readFile, access, readdir } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url).pathname;
const dist = join(root, 'dist');
const html = await readFile(join(dist, 'index.html'), 'utf8');
const sw = await readFile(join(dist, 'sw.js'), 'utf8');
const missing = [];
for (const [, attr] of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)) {
  const raw = attr.split(/[?#]/)[0];
  if (!raw || /^(?:[a-z]+:|\/\/|#|data:)/i.test(raw)) continue;
  const target = join(dist, decodeURIComponent(raw.replace(/^\.\//, '')));
  try { await access(target); } catch { missing.push(raw); }
}
const coreMatch = sw.match(/const CORE=\[(.*?)\];/s);
if (!coreMatch) throw new Error('Service Worker CORE precache was not found.');
const precache = [...coreMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
for (const asset of precache) {
  const target = join(dist, asset.replace(/^\.\//, ''));
  try { await access(target); } catch { missing.push('SW precache: ' + asset); }
}
if (!precache.includes('./applebook-tg-builtin-layouts.js')) missing.push('SW precache: ./applebook-tg-builtin-layouts.js');
if (precache.includes('./applebook-tg-layouts.js')) throw new Error('The large optional layout catalogue should load on demand, not in the initial precache.');
const tgCore = (await readFile(join(dist, 'applebook-tg.js'), 'utf8')) + (await readFile(join(root,'applebook-tg-layouts-ui.js'),'utf8'));
if (!(await readFile(join(root,'applebook-tg.js'),'utf8')).includes('20261230-v60')) throw new Error('Dynamically injected Telegram CSS cache key is stale.');
if (!tgCore.includes('ensureLayoutCatalogue') || !tgCore.includes('applebook-tg-layouts.js')) throw new Error('Lazy layout loader reference is missing.');
await access(join(dist, 'applebook-tg-layouts.js'));
if (!sw.includes('applebook-shell-v63')) throw new Error('Service Worker cache version is not v63.');
if (!precache.includes('./applebook-v63.js') || !precache.includes('./applebook-v63.css')) throw new Error('v63 feature hub assets are missing from the Service Worker precache.');
const v63 = await readFile(join(dist, 'applebook-v63.js'), 'utf8');
if (!v63.includes('window.ABv63') || !v63.includes('ab_wallet_transfer') || !v63.includes('SIGNED_OUT')) throw new Error('v63 feature hub, wallet RPC or account-cache cleanup is missing.');
const snow = await readFile(join(dist, 'applebook-snow.js'), 'utf8');
if (!snow.includes('document.documentElement.appendChild(el)') || !snow.includes('c.rect(PAD, 0, box.w, height)') || !snow.includes('function capBottom(x)') || !snow.includes('box.radius')) throw new Error('Snow canvas root positioning, rounded-corner geometry or dock-edge clipping is missing.');
if (snow.includes('setTimeout(kick, 500)')) throw new Error('Disabled snowfall must not keep waking the animation loop.');
if (!snow.includes('ridgeY') || !snow.includes('addSnow(lx') || !snow.includes('function drawMan(m)')) throw new Error('Snowfall deposition, interactive snowball mechanics or snowman drawing is missing.');
if (!snow.includes('const floor = Math.min(MIN_SNOW') || !snow.includes('function brushSnow(') || !snow.includes('e.buttons === 0')) throw new Error('Collectible snow base or desktop hover-brushing interaction is missing.');
if (!snow.includes('function accumulateSnow(dt, t)') || !snow.includes('snowfallCarry += dt') || !snow.includes('accumulateSnow(dt, t)')) throw new Error('Timed snow accumulation is missing.');
if (!snow.includes('function settleSnow(dt)') || !snow.includes('const toLeft = Math.max(0, here - left - 1.15)')) throw new Error('Snow drift relaxation physics is missing.');
if (!snow.includes('const layer = Math.random() < .28') || !snow.includes('const edgeWave = wave < .5')) throw new Error('Layered snowfall or edge-weighted accumulation is missing.');
if (!snow.includes("const inChat = document.documentElement.classList.contains('tg-chat')") || !snow.includes('const left = Math.min(box.w * .5, b.r + 2)') || !snow.includes('const phase = ((b.x - left) % (span * 2) + span * 2) % (span * 2)')) throw new Error('Snow ledge target selection or responsive reflected wall physics is missing.');
const v50Css = await readFile(join(dist, 'applebook-v50.css'), 'utf8');
if (!v50Css.includes('#tg-bar') || !v50Css.includes('.ab-chat-file-chip') || !v50Css.includes('.abx-community')) throw new Error('The v50 dock/chat/community refinement stylesheet is incomplete.');
const polishCss = await readFile(join(dist, 'applebook-polish.css'), 'utf8');
if (!polishCss.includes('html,body,#ct{max-width:100%;min-width:0;overflow-x:hidden}') || !polishCss.includes('.ab-chat-composer{max-width:calc(100vw - 12px)')) throw new Error('Final responsive overflow guardrails are missing.');
const v51Css = await readFile(join(dist, 'applebook-v51.css'), 'utf8');
if (!v51Css.includes('Winter Atelier') || !v51Css.includes('#tg-bar') || !v51Css.includes('.abx-admin')) throw new Error('The v51 visual refinement stylesheet is incomplete.');
if (!precache.includes('./applebook-v51.css')) throw new Error('The v51 stylesheet is missing from the Service Worker precache.');
const profileModule = await readFile(join(dist, 'applebook-tg-profile.js'), 'utf8');
const cloudModule = await readFile(join(dist, 'cloud.js'), 'utf8');
if (!profileModule.includes('function audioReactive(audio,visual)') || !profileModule.includes('profile-audio') || !profileModule.includes('appleBookUploadProfileAudio')) throw new Error('Profile audio upload or Web Audio reaction is missing.');
if (!profileModule.includes('function youtubeReactive(visual)') || !profileModule.includes('youtubeFx.start()')) throw new Error('YouTube playback visual sync is missing.');
if (!cloudModule.includes('window.appleBookUploadProfileAudio') || !cloudModule.includes('profile-audio-')) throw new Error('Profile audio storage hook is missing.');
const composer = await readFile(join(dist, 'applebook-chat-polish.js'), 'utf8');
if (composer.includes('id=\"ab-e2ee-btn\"') || composer.includes('id=\"ab-push-btn\"')) throw new Error('The retired lock/push buttons must not return to the chat composer.');
if (!composer.includes('window.ABChatSettings=Object.freeze({configureE2EE,toggleBrowserPush})')) throw new Error('Moved privacy controls are missing.');
if (!composer.includes('window.AppleBookShowAttachment=(f)=>showChip(wrap,f)')) throw new Error('Attachment restoration/preview UI hook is missing.');
const cloud = await readFile(join(dist, 'cloud.js'), 'utf8');
if (!cloud.includes('restoreDraft(toId, content, file)') || !cloud.includes('replaceLocalAttachment(path, localUrl, toId)')) throw new Error('Attachment failure recovery or local URL cleanup is missing.');
if (!html.includes('data-path=') || !html.includes('appleBookResignFile')) throw new Error('Message attachment path metadata or expired-image recovery is missing.');
if (!tgCore.includes('rememberChatScroll') || !tgCore.includes('lastPostRouteKey')) throw new Error('Chat scroll preservation/route animation guard is missing.');
if (tgCore.includes('setTimeout(function(){mb.scrollTop=mb.scrollHeight},30)')) throw new Error('The unconditional delayed chat scroll reset has returned.');
if (html.includes('if(mb)mb.scrollTop=mb.scrollHeight')) throw new Error('The unconditional core chat scroll reset has returned.');
const virtualList = await readFile(join(dist, 'applebook-virtual-list.js'), 'utf8');
if (!virtualList.includes('viewportOffset') || !virtualList.includes('this.pendingAnchor')) throw new Error('Variable-height virtual-list anchoring is missing.');
if (missing.length) throw new Error('Missing build assets:\n' + [...new Set(missing)].join('\n'));
const files = await readdir(dist);
if (files.some(f => /^(?:SECURITY|CHANGELOG|DEPLOYMENT|IMPLEMENTATION|AUDIT)/i.test(f))) throw new Error('Internal documentation leaked into the publish directory.');
console.log(`Build verification passed: ${precache.length} precache entries, local document references resolved, ${files.length} top-level publish entries.`);
