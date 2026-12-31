/* Apple Book — refined private chat composer, Duck sticker pack and mobile polish. */
(function(){'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stickers=[['🦆','Duck hello'],['🦆','Duck approved'],['🦆','Duck panic'],['🦆','Duck mode'],['🦆','Duck genius'],['🦆','Duck nope'],['🦆','Duck sleepy'],['🦆','Duck victory'],['🦆','Duck what?'],['🦆','Duck love'],['🦆','Duck loading'],['🦆','Duck bye']];
function css(){if($('#ab-chat-polish-css'))return;const s=document.createElement('style');s.id='ab-chat-polish-css';s.textContent=`
#mb{max-height:58vh!important;padding:16px 12px!important;background:linear-gradient(180deg,transparent,rgba(143,41,71,.025))}
.bm{max-width:min(78%,520px);width:max-content;min-width:74px;padding:10px 13px!important;border-radius:18px!important;margin:7px 0!important;line-height:1.48;box-shadow:0 2px 8px #2410180d;overflow-wrap:anywhere;position:relative;animation:abBubbleIn .18s ease-out}
.bm.me{margin-left:auto!important;border-bottom-right-radius:6px!important;background:linear-gradient(145deg,var(--ab-accent,#8f2947),var(--ab-accent-2,#702039))!important;color:#fff!important}.bm.th{margin-right:auto!important;border-bottom-left-radius:6px!important;background:var(--sd)!important;color:var(--tx)!important}
.bm small{display:block;text-align:right;font-size:10px;opacity:.68;margin-top:5px}
.ab-chat-composer{position:relative;display:flex;align-items:flex-end;gap:8px;padding:10px;margin-top:10px;border:1px solid var(--ln);border-radius:23px;background:var(--cd);box-shadow:0 5px 22px #25121b12}
.ab-chat-tools{display:flex;gap:5px;align-items:center}.ab-chat-icon{width:42px;height:42px;border:0;border-radius:15px;background:var(--sd);color:var(--tx);display:grid;place-items:center;cursor:pointer;transition:transform .16s,background .16s,box-shadow .16s;flex:none}.ab-chat-icon:hover{transform:translateY(-2px);background:#f5e5eb;box-shadow:0 4px 12px #7a294733}.ab-chat-icon svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#mt.ab-chat-textarea{flex:1;min-width:0;max-height:120px;min-height:42px;resize:none;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;padding:10px 6px!important;margin:0!important;font:14px/1.4 system-ui;color:var(--tx)}
.ab-chat-send{width:44px;height:44px;border:0;border-radius:16px;background:linear-gradient(145deg,var(--ab-accent,#8f2947),var(--ab-accent-2,#702039));color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 4px 12px rgba(92,26,51,.24);transition:transform .16s}.ab-chat-send:hover{transform:scale(1.06)}.ab-chat-send svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ab-mic-icon{position:relative}.ab-mic-icon.recording{background:#c65d68!important;color:#fff}.ab-mic-icon.recording svg{animation:none}.ab-mic-time{position:absolute;bottom:-17px;left:50%;transform:translateX(-50%);font-size:10px;font-weight:700;white-space:nowrap;color:var(--mu)}.ab-mic-icon.recording{animation:ab-mic-pulse 1.3s ease-in-out infinite}.ab-mic-cancel{border:1px solid var(--ln);background:var(--sd);color:var(--tx);border-radius:12px;padding:8px 10px;font:600 11px system-ui}.ab-mic-cancel:focus-visible{outline:3px solid var(--ab-accent,#a94b65);outline-offset:2px}@keyframes ab-mic-pulse{0%,100%{box-shadow:0 0 0 0 #c65d6855}50%{box-shadow:0 0 0 7px #c65d6800}}
.abx-voice-msg{display:flex;align-items:center;gap:8px}.abx-voice-msg audio{height:34px;max-width:220px}
.ab-chat-pop{position:absolute;bottom:calc(100% + 10px);left:8px;z-index:30;width:min(330px,calc(100vw - 42px));padding:12px;border:1px solid var(--ln);border-radius:19px;background:var(--cd);box-shadow:0 14px 42px #160b1230;display:none}.ab-chat-pop.open{display:block;animation:abBubbleIn .16s ease-out}.ab-sticker-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.ab-sticker{border:1px solid transparent;border-radius:13px;background:var(--sd);padding:9px 4px;cursor:pointer;color:var(--tx);min-height:72px}.ab-sticker:hover{border-color:var(--ab-accent,#a94b65);background:color-mix(in srgb,var(--ab-accent,#8f2947) 8%,white)}.ab-sticker span{display:block;font-size:28px;line-height:1.2}.ab-sticker small{font-size:10px;opacity:.7}
.ab-attach-menu{position:absolute;bottom:calc(100% + 9px);left:8px;z-index:31;background:var(--cd);border:1px solid var(--ln);box-shadow:0 14px 42px #160b1230;border-radius:17px;padding:7px;width:205px;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(8px) scale(.97);transform-origin:bottom left;transition:opacity .18s ease,transform .2s cubic-bezier(.2,.8,.2,1),visibility .18s}.ab-attach-menu.open{display:grid;gap:4px;opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0) scale(1)}.ab-attach-menu button{display:flex;align-items:center;gap:7px;border:0;background:transparent;color:var(--tx);text-align:left;padding:11px;border-radius:11px;cursor:pointer;font:600 13px system-ui}.ab-attach-menu button svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.ab-attach-menu button:hover{background:var(--sd)}
.ab-msg-image{display:block;width:auto;max-width:min(320px,100%);max-height:320px;min-width:120px;object-fit:contain;border-radius:14px;margin:3px 0 7px;background:#00000014}.ab-ticks{display:inline-flex;gap:-4px;color:#b7bec9;transition:color .25s,filter .25s}.ab-ticks.read{color:var(--ab-accent,#a94b65);filter:drop-shadow(0 0 4px rgba(143,41,71,.45)) drop-shadow(0 0 8px rgba(143,41,71,.22))}.ab-chat-file-chip{font-size:11px;color:var(--mu);padding:0 8px 4px}.ab-duck-sticker{display:flex;align-items:center;gap:9px;font-size:34px;padding:8px 4px}.abx-sent-sticker{display:flex;align-items:center;gap:9px;font-size:34px;padding:7px 3px}.abx-sent-sticker b{font-size:13px}.abx-community,.abx-card .b{transition:transform .16s,box-shadow .16s,background .16s;border-radius:13px}.abx-community:hover,.abx-card .b:hover{transform:translateY(-1px);box-shadow:0 5px 14px #32101c14}.abx-card input,.abx-card textarea{border-radius:13px!important;padding:11px!important}.ab-duck-sticker b{font-size:13px}
@media(max-width:600px){#mn{padding:0 6px!important}.c{padding:10px!important}.ab-chat-composer{gap:5px;padding:7px;border-radius:20px}.ab-chat-icon{width:39px;height:39px;border-radius:14px}.ab-chat-send{width:41px;height:41px}.bm{max-width:86%}#mb{max-height:62vh!important;padding:12px 5px!important}}
@supports(padding:max(0px)){.ab-chat-composer{padding-bottom:max(8px,env(safe-area-inset-bottom))}}
/* Keep photo bubbles tightly fitted to each image's own aspect ratio. */
.bm:has(.ab-msg-image){width:fit-content!important;min-width:0!important;max-width:min(80%,380px)!important;padding:4px!important}
.ab-msg-image{display:block!important;width:auto!important;height:auto!important;min-width:0!important;max-width:100%!important;max-height:420px!important;object-fit:contain!important;margin:0!important;border-radius:11px!important;background:transparent!important}
.ab-ticks{color:#aeb3ba!important}
.ab-ticks.read{color:var(--ab-accent,#a94b65)!important;filter:drop-shadow(0 0 4px rgba(143,41,71,.45)) drop-shadow(0 0 8px rgba(143,41,71,.22))!important}
@media(max-width:600px){.bm:has(.ab-msg-image){max-width:min(84%,calc(100vw - 72px))!important}.ab-msg-image{max-height:min(55vh,420px)!important}}
/* Unified Apple Book chat states */
#mb{overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--ab-accent,#a94b65) transparent}
.bm{border:1px solid rgba(143,41,71,.08);transition:transform .16s ease,box-shadow .16s ease,opacity .16s ease}
.bm.me{border-color:rgba(255,255,255,.12)}
.bm.cont{margin-top:3px!important}
.bm.nxt{margin-bottom:3px!important}
.bm[ data-message-state="sending" ]{opacity:.72}
.bm[ data-message-state="failed" ]{outline:1px solid #c43c50}
.bm .abx-attachment-card{display:flex;align-items:center;gap:10px;max-width:100%;padding:10px;border-radius:13px;background:var(--sd);border:1px solid var(--ln);overflow:hidden}
.bm .abx-attachment-card img{width:42px;height:42px;object-fit:cover;border-radius:9px;flex:none}
.bm .abx-attachment-card a,.bm .abx-attachment-card span{min-width:0;overflow-wrap:anywhere}
.bm audio{display:block;max-width:min(260px,100%);height:36px}
.bm video{display:block;max-width:100%;max-height:300px;border-radius:12px}
.ab-attachment-missing{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:var(--mu,#8c8790);font-size:13px;padding:8px 10px;border:1px solid var(--ln,#ded9df);border-radius:10px;background:color-mix(in srgb,var(--bg,#fff) 88%,#8d2338)}
.ab-attachment-missing button{border:1px solid var(--ac,#8d2338);border-radius:999px;background:transparent;color:var(--ac,#8d2338);padding:4px 10px;cursor:pointer;font:inherit}
.ab-msg-video{display:block;max-width:100%;width:min(420px,100%);max-height:360px;border-radius:12px;background:#111}
.bm a{overflow-wrap:anywhere}
.ab-chat-composer{border-color:var(--ab-line,var(--ln));background:var(--ab-paper,var(--cd));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.ab-chat-icon:focus-visible,.ab-chat-send:focus-visible,.ab-sticker:focus-visible{outline:3px solid var(--ab-accent,#a94b65);outline-offset:2px}
.ab-chat-file-chip{max-width:100%;overflow-wrap:anywhere}.ab-voice-preview{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:10px;margin:8px 0;border:1px solid var(--ln);border-radius:16px;background:var(--cd)}.ab-voice-preview audio{width:min(260px,100%);height:34px}.ab-voice-preview span{font-size:12px;color:var(--mu)}.ab-voice-preview button{border:1px solid var(--ln);border-radius:12px;padding:8px 12px;background:var(--sd);color:var(--tx);cursor:pointer}

.ab-vm{display:flex;align-items:center;gap:10px;min-width:210px;max-width:100%}.ab-vm-play{width:40px;height:40px;flex:none;border:0;border-radius:50%;background:#ffffff2b;color:inherit;cursor:pointer;font-size:14px}.bm.th .ab-vm-play,.ab-voice-preview .ab-vm-play{background:var(--ab-accent,#8f2947);color:#fff}.ab-vm-bar{flex:1;height:22px;position:relative;cursor:pointer}.ab-vm-bar:before,.ab-vm-bar i{content:'';position:absolute;left:0;top:9px;height:4px;border-radius:4px;background:currentColor}.ab-vm-bar:before{right:0;opacity:.28}.ab-vm-time{font-size:11px;font-variant-numeric:tabular-nums;opacity:.8}
.ab-voice-preview .ab-vm{flex:1 1 220px}.ab-voice-preview .ab-voice-send{background:var(--ab-accent,#8f2947);color:#fff}.ab-mic-cancel{width:32px;height:32px;padding:0}.ab-file-link{color:inherit;text-decoration:underline;overflow-wrap:anywhere}.ab-sending{font-size:10px;opacity:.75}
@media(prefers-reduced-motion:reduce){.bm,.ab-chat-icon,.ab-chat-send{animation:none!important;transition:none!important}}

`;document.head.appendChild(s)}
function icon(name){const paths={clip:'<path d="m21 11.5-8.9 8.9a5.5 5.5 0 0 1-7.8-7.8l9.2-9.2a3.7 3.7 0 0 1 5.2 5.2l-9.2 9.2a1.9 1.9 0 0 1-2.7-2.7l8.3-8.3"/>',sticker:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M14 3v7h7M8 14s1.2 2 4 2 4-2 4-2"/>',send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',mic:'<path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',stop:'<rect x="7" y="7" width="10" height="10" rx="2"/>'};return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>'}
function closePops(){document.querySelectorAll('.ab-chat-pop,.ab-attach-menu').forEach(x=>x.classList.remove('open'));const k=$('#ab-sticker-btn');if(k)k.innerHTML=icon('sticker')}
function insertSticker(emoji,label){const t=$('#mt');if(!t)return;sendNow(t,'[['+'ABSTICKER:'+emoji+'|'+label+']]');closePops();}
function sendNow(t,text){const draft=t.value;t.value=text;$('#ab-send-btn')?.click();setTimeout(()=>{const live=$('#mt');if(live&&!live.value)live.value=draft},0)}
function notifySecure(message){if(typeof window.toast==='function')window.toast(message);else alert(message)}
async function configureE2EE(peerId){
 const peer=String(peerId||'');if(!peer)throw new Error('Choose a contact first.');
 if(!window.ABESecureChat)throw new Error('Encryption module is unavailable.');
 const secureKey='ab-e2ee-mode:'+peer;
 let on=false;try{on=localStorage.getItem(secureKey)==='on'}catch(_){}
 if(on&&window.ABESecureChat.isUnlocked()){
  if(!confirm('Turn off E2EE for this conversation? New messages will be sent unencrypted.'))return false;
  try{localStorage.removeItem(secureKey)}catch(_){}
  notifySecure('E2EE disabled for this conversation.');return true;
 }
 const pass=prompt('Enter your E2EE passphrase (minimum 12 characters). Keep it private.');if(!pass)return false;
 let result;const hasLocal=await window.ABESecureChat.hasLocalKey();
 if(hasLocal)result=await window.ABESecureChat.init(pass);
 else{
  const restore=confirm('Restore an existing E2EE identity from its recovery JSON file? Choose Cancel only if this is a new identity. Creating a new identity can make older encrypted messages unreadable.');
  if(restore){const picker=document.createElement('input');picker.type='file';picker.accept='application/json,.json';const selected=await new Promise(resolve=>{picker.onchange=()=>resolve(picker.files?.[0]||null);picker.click()});if(!selected)return false;result=await window.ABESecureChat.restoreRecovery(selected,pass)}
  else result=await window.ABESecureChat.init(pass);
 }
 const fp=await window.ABESecureChat.fingerprint();let peerFp='Unavailable — the other person must enable E2EE first.';
 try{peerFp=await window.ABESecureChat.fingerprint(peer)}catch(_){}
 if(peerFp.startsWith('Unavailable')){notifySecure(peerFp+' Encryption has not been enabled for this conversation yet.');return false;}
 if(!await window.ABESecureChat.isPeerTrusted(peer)){
  const confirmed=prompt('Verify this contact fingerprint through a separate trusted channel, then paste the full 64-character SHA-256 fingerprint here.\n\nContact fingerprint:\n'+peerFp);
  if(!confirmed){notifySecure('E2EE setup paused until the contact fingerprint is verified.');return false;}
  await window.ABESecureChat.trustPeer(peer,confirmed);
 }
 try{localStorage.setItem(secureKey,'on')}catch(_){throw new Error('This browser could not save the encryption preference.')}
 const recoveryPrompt=result.created||result.restored||confirm('Download a fresh encrypted recovery file for this identity? Store it offline; anyone with the file and passphrase can restore your E2EE identity.');
 if(recoveryPrompt){const blob=await window.ABESecureChat.exportRecovery(pass),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='applebook-e2ee-recovery.json';a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
 alert((result.created?'E2EE key created.':result.restored?'E2EE key restored.':'E2EE key unlocked.')+'\n\nYour fingerprint: '+fp+'\nContact fingerprint: '+peerFp+'\n\nFingerprint verified and pinned on this device. New text and supported attachments in this conversation will be encrypted. Existing messages remain in their original format.');
 if(window.appleBookCloudRefresh)await window.appleBookCloudRefresh();
 await window.ABESecureChat.markRead(peer).catch(()=>{});return true;
}
async function toggleBrowserPush(){
 if(!window.ABPush)throw new Error('Push module is unavailable.');
 if(!window.ABPush.isConfigured())throw new Error('Server push is not configured on this hosting. Use in-app notifications or deploy the Netlify function with VAPID keys.');
 if(await window.ABPush.isEnabled()){await window.ABPush.disable();notifySecure('Browser notifications disabled on this device.');return false;}
 await window.ABPush.enable();notifySecure('Browser notifications enabled on this device.');return true;
}
window.ABChatSettings=Object.freeze({configureE2EE,toggleBrowserPush});
function decorate(){const mb=$('#mb'),mt=$('#mt');if(!mb||!mt||$('#ab-chat-composer'))return;css();mb.setAttribute('role','log');mb.setAttribute('aria-live','polite');mb.setAttribute('aria-relevant','additions text');const old=mt.parentElement;old.style.display='block';old.style.width='100%';old.style.marginTop='8px';old.querySelectorAll('button').forEach(b=>{if(/^(send|send)$/i.test((b.textContent||'').trim()))b.remove()});document.querySelectorAll('.abx-sticker-toolbar').forEach(x=>x.remove());const wrap=document.createElement('div');wrap.className='ab-chat-composer';wrap.id='ab-chat-composer';
const stickerPop=document.createElement('div');stickerPop.className='ab-chat-pop';stickerPop.id='ab-sticker-pop';stickerPop.innerHTML='<div style="font-weight:750;margin:2px 2px 10px">Duck · Apple Book stickers</div><div class="ab-sticker-grid">'+stickers.map(([e,n])=>'<button class="ab-sticker" type="button" data-sticker="'+esc(e)+'" data-label="'+esc(n)+'"><span>'+e+'</span><small>'+esc(n)+'</small></button>').join('')+'</div>';
const attach=document.createElement('div');attach.className='ab-attach-menu';attach.id='ab-attach-menu';attach.innerHTML='<button type="button" data-action="photo">'+icon('photo')+'　Photo</button><button type="button" data-action="file">'+icon('file')+'　File</button><button type="button" data-action="place">'+icon('pin')+'　Location</button>';
const tools=document.createElement('div');tools.className='ab-chat-tools';tools.innerHTML='<button type="button" class="ab-chat-icon" id="ab-attach-btn" aria-label="Attachments">'+icon('clip')+'</button><button type="button" class="ab-chat-icon" id="ab-sticker-btn" aria-label="Stickers">'+icon('sticker')+'</button><button type="button" class="ab-chat-icon ab-mic-icon" id="ab-mic-btn" aria-label="Voice message">'+icon('mic')+'<span class="ab-mic-time" hidden></span></button>';
const send=document.createElement('button');send.type='button';send.className='ab-chat-send';send.id='ab-send-btn';send.setAttribute('aria-label','Send');send.innerHTML=icon('send');
mt.id='mt';mt.classList.add('ab-chat-textarea');mt.placeholder='Message';mt.rows=1;old.replaceChild(wrap,mt);wrap.append(attach,stickerPop,tools,mt,send);
const file=document.createElement('input');file.type='file';file.id='ab-upload-input';file.hidden=true;wrap.append(file);
$('#ab-attach-btn').onclick=()=>{stickerPop.classList.remove('open');attach.classList.toggle('open')};$('#ab-sticker-btn').onclick=()=>{attach.classList.remove('open');stickerPop.classList.toggle('open');$('#ab-sticker-btn').innerHTML=stickerPop.classList.contains('open')?'<span style="font-size:20px;font-weight:700">⌨</span>':icon('sticker')};
attach.querySelectorAll('button').forEach(b=>b.onclick=()=>{const a=b.dataset.action;closePops();if(a==='photo'){file.accept='image/*';file.click()}else if(a==='file'){file.accept='*/*';file.click()}else{const place=prompt('Enter a city or approximate place (do not send a home address).');if(place&&place.trim()){sendNow(mt,'📍 '+place.trim().slice(0,120))}}});
file.onchange=()=>{const chosen=file.files&&file.files[0];if(!chosen)return;if(chosen.size>32*1024*1024){file.value='';notify('Files larger than 32 MB cannot be attached.');return}showChip(wrap,chosen)};
function showChip(w,f){let c=$('#ab-chat-file-chip');if(!c){c=document.createElement('div');c.id='ab-chat-file-chip';c.className='ab-chat-file-chip';w.before(c)}if(c.dataset.previewUrl)URL.revokeObjectURL(c.dataset.previewUrl);c.replaceChildren();const image=String(f.type||'').startsWith('image/')&&!/svg/i.test(f.type);if(image){try{const preview=URL.createObjectURL(f),img=document.createElement('img');c.dataset.previewUrl=preview;img.src=preview;img.alt='';img.loading='lazy';c.append(img)}catch(_){}}const meta=document.createElement('span');meta.className='ab-chat-file-meta';meta.textContent=f.name+' · '+(f.size<1048576?(f.size/1024).toFixed(0)+' KB':(f.size/1048576).toFixed(1)+' MB');c.append(meta);const remove=document.createElement('button');remove.type='button';remove.className='ab-chat-file-remove';remove.setAttribute('aria-label','Remove attachment');remove.textContent='×';remove.onclick=()=>{file.value='';if(c.dataset.previewUrl)URL.revokeObjectURL(c.dataset.previewUrl);c.remove()};c.append(remove)}
window.AppleBookShowAttachment=(f)=>showChip(wrap,f);
send.onclick=()=>{if(!file.files.length&&!mt.value.trim())return;if(!window.R?.a){if(typeof window.toast==='function')window.toast('No recipient selected. Reopen the chat.');return}if(typeof window.A!=='function'){if(typeof window.toast==='function')window.toast('The sending module did not load. Refresh the page.');return}send.disabled=true;send.style.opacity='.65';Promise.resolve().then(()=>window.A('send',window.R.a)).catch(e=>{console.error('Apple Book send:',e);if(typeof window.toast==='function')window.toast('Could not send message: '+(e?.message||e))}).finally(()=>{send.disabled=false;send.style.opacity='1'})};
stickerPop.querySelectorAll('[data-sticker]').forEach(b=>b.onclick=()=>insertSticker(b.dataset.sticker,b.dataset.label));
$('#ab-mic-btn').onclick=micClick;send.addEventListener('pointerdown',e=>e.preventDefault());mt.removeAttribute('onkeydown');
mt.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send.click()}});mt.addEventListener('input',()=>{mt.style.height='42px';mt.style.height=Math.min(mt.scrollHeight,120)+'px'});
}
function enhanceBubbles(){document.querySelectorAll('#mb .bm').forEach(b=>{if(b.dataset.polished)return;b.dataset.polished='1';const raw=b.innerHTML;const stk=raw.match(/\[\[ABSTICKER:([^|]+)\|([^\]]+)\]\]/);const voice=raw.match(/\[\[ABVOICE:(\d{1,4})\|([A-Za-z0-9+/=]+)\]\]/);if(stk)b.innerHTML='<div class="ab-duck-sticker"><span>'+esc(stk[1])+'</span><b>'+esc(stk[2])+'</b></div>'+raw.replace(/\[\[ABSTICKER:[^\]]+\]\]/,'');else if(voice){const dur=parseInt(voice[1],10)||0,mm=Math.floor(dur/60),ss=String(dur%60).padStart(2,'0');b.innerHTML='<div class="abx-voice-msg">'+icon('mic')+'<audio controls preload="none" src="data:audio/webm;base64,'+voice[2]+'"></audio><small style="opacity:.65">'+mm+':'+ss+'</small></div>'+raw.replace(/\[\[ABVOICE:[^\]]+\]\]/,'');}});}
/* ---------- voice messages ----------
   All recorder state lives here, not in the DOM: the chat may be re-drawn at any moment. */
const V={state:'idle',chat:'',rec:null,stream:null,chunks:[],start:0,timer:null,cancel:false,blob:null,url:'',duration:0,token:0};
let activeChatId='';
const notify=m=>{if(typeof window.toast==='function')window.toast(m);else console.warn('Apple Book voice:',m)};
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function stopTracks(){if(V.stream){V.stream.getTracks().forEach(t=>t.stop());V.stream=null}}
function dropBlob(){if(V.url){if(player.key===V.url)stopPlayer();URL.revokeObjectURL(V.url)}V.url='';V.blob=null;V.duration=0}
function resetVoice(){
  V.token++;clearInterval(V.timer);V.timer=null;
  const rec=V.rec;V.rec=null;if(rec&&rec.state!=='inactive'){try{rec.stop()}catch(_){}}
  stopTracks();V.chunks=[];dropBlob();V.state='idle';V.cancel=false;paintVoice();
}
function paintVoice(){
  const btn=$('#ab-mic-btn');
  document.querySelectorAll('.ab-mic-cancel').forEach(x=>x.remove());
  const oldBox=$('#ab-voice-preview');
  const here=V.state!=='idle'&&window.R?.p==='msgs'&&String(window.R.a||'')===V.chat;
  if(oldBox&&!(here&&V.state==='preview'&&oldBox.dataset.url===V.url))oldBox.remove();
  if(!btn)return;
  const rec=here&&V.state==='recording',busy=here&&(V.state==='starting'||V.state==='processing');
  btn.classList.toggle('recording',rec);btn.disabled=busy;btn.style.opacity=busy?'.55':'';
  btn.innerHTML=icon(rec?'stop':'mic')+(rec?'<span class="ab-mic-time">'+clock((Date.now()-V.start)/1000)+'</span>':'');
  btn.setAttribute('aria-label',rec?'Stop recording':'Voice message');
  if(rec){const c=document.createElement('button');c.type='button';c.className='ab-mic-cancel';c.textContent='✕';c.title='Cancel recording';c.setAttribute('aria-label','Cancel voice recording');c.onclick=()=>{V.cancel=true;stopRecording()};btn.insertAdjacentElement('afterend',c)}
  if(here&&V.state==='preview'&&!$('#ab-voice-preview')){
    const composer=$('#ab-chat-composer');if(!composer)return;
    const box=document.createElement('div');box.id='ab-voice-preview';box.className='ab-voice-preview';box.dataset.url=V.url;
    box.innerHTML='<div class="ab-vm" data-dur="'+V.duration+'"><button type="button" class="ab-vm-play" aria-label="Play preview">▶</button><span class="ab-vm-bar"><i></i></span><span class="ab-vm-time">'+clock(V.duration)+'</span></div>';
    box.firstChild.dataset.src=V.url;
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=resetVoice;
    const send=document.createElement('button');send.type='button';send.textContent='Send voice';send.className='ab-voice-send';send.onclick=sendVoice;
    box.append(cancel,send);composer.before(box);
  }
}
async function sendVoice(){
  if(V.state!=='preview')return;
  if(typeof window.appleBookSendVoice!=='function'){notify('Cloud voice messaging is unavailable.');return}
  const chat=V.chat,blob=V.blob,duration=V.duration;
  stopPlayer();V.state='idle';if(V.url)URL.revokeObjectURL(V.url);V.url='';V.blob=null;paintVoice();
  try{await window.appleBookSendVoice(chat,blob,duration)}
  catch(e){
    notify('Voice message was not sent: '+(e.message||e));
    if(V.state==='idle'&&window.R?.p==='msgs'&&String(window.R.a||'')===chat){V.chat=chat;V.blob=blob;V.duration=duration;V.url=URL.createObjectURL(blob);V.state='preview';paintVoice()}
  }
}
function wavFrom(samples,rate,gain){
  const buf=new ArrayBuffer(44+samples.length*2),v=new DataView(buf),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+samples.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++){const x=Math.max(-1,Math.min(1,samples[i]*gain));v.setInt16(44+i*2,x*32767,true)}
  return new Blob([buf],{type:'audio/wav'});
}
/* Returns a louder copy of quiet recordings; reports recordings with no sound at all.
   If the browser cannot analyse the file, the original is sent unchanged. */
async function improve(blob){
  const AC=window.AudioContext||window.webkitAudioContext,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!AC||!OAC)return{blob};
  let ctx;
  try{
    ctx=new AC();
    const data=await blob.arrayBuffer();
    const audio=await Promise.race([new Promise((ok,no)=>{const p=ctx.decodeAudioData(data,ok,no);p?.catch?.(no)}),new Promise((_,no)=>setTimeout(()=>no(new Error('decode timeout')),6000))]);
    let peak=0;for(let c=0;c<audio.numberOfChannels;c++){const d=audio.getChannelData(c);for(let i=0;i<d.length;i++){const a=d[i]<0?-d[i]:d[i];if(a>peak)peak=a}}
    if(peak<0.002)return{silent:true};
    if(peak>=0.45||audio.duration>181)return{blob,duration:audio.duration};
    const off=new OAC(1,Math.ceil(audio.duration*16000),16000),src=off.createBufferSource();src.buffer=audio;src.connect(off.destination);src.start();
    const low=await off.startRendering();
    return{blob:wavFrom(low.getChannelData(0),16000,Math.min(6,0.9/peak)),duration:audio.duration};
  }catch(e){console.warn('Apple Book voice analysis skipped:',e.message||e);return{blob}}
  finally{try{ctx?.close()}catch(_){}}
}
function stopRecording(){
  clearInterval(V.timer);V.timer=null;
  if(V.rec&&V.rec.state!=='inactive'){V.state='processing';paintVoice();try{V.rec.stop()}catch(_){resetVoice()}}
}
async function startRecording(){
  if(!window.isSecureContext){notify('Microphone recording requires HTTPS.');return}
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){notify('Audio recording is not supported by this browser.');return}
  const chat=String(window.R?.a||'');if(!chat)return;
  stopPlayer();V.state='starting';V.chat=chat;V.cancel=false;const token=++V.token;paintVoice();
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}
  catch(e){if(token===V.token){V.state='idle';paintVoice();notify(e.name==='NotAllowedError'?'Microphone permission was denied. Enable it in site settings.':e.name==='NotFoundError'?'No microphone was found.':'Could not access the microphone. Close other apps that use it.')}return}
  if(token!==V.token){stream.getTracks().forEach(t=>t.stop());return}
  V.stream=stream;
  // AAC in MP4 plays on every phone, so it is preferred over WebM.
  const mime=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t))||'';
  let rec;
  try{rec=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:64000}:{audioBitsPerSecond:64000})}
  catch(_){try{rec=new MediaRecorder(stream)}catch(e){resetVoice();notify('This browser cannot start audio recording.');return}}
  const chunks=[];V.rec=rec;
  rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
  rec.onerror=()=>{if(token===V.token){resetVoice();notify('Recording failed. Please try again.')}};
  rec.onstop=async()=>{
    if(token!==V.token)return;
    const seconds=(Date.now()-V.start)/1000,type=String(rec.mimeType||chunks[0]?.type||mime||'audio/webm').split(';')[0];
    V.rec=null;clearInterval(V.timer);stopTracks();
    if(V.cancel){V.state='idle';paintVoice();return}
    const raw=new Blob(chunks,{type});
    if(seconds<0.8||raw.size<700){V.state='idle';paintVoice();notify(seconds<0.8?'Hold on a little longer: the recording was too short.':'No sound was recorded. Check that the microphone is not muted.');return}
    V.state='processing';paintVoice();
    const out=await improve(raw);
    if(token!==V.token)return;
    if(out.silent){V.state='idle';paintVoice();notify('No sound was recorded. Check that the microphone is not muted.');return}
    if(out.blob.size>8*1024*1024){V.state='idle';paintVoice();notify('Recording exceeds the 8 MB limit.');return}
    V.blob=out.blob;V.duration=Math.max(1,Math.min(180,Math.round(out.duration||seconds)));V.url=URL.createObjectURL(out.blob);V.state='preview';paintVoice();
  };
  try{rec.start(1000)}catch(e){resetVoice();notify('Could not start recording.');return}
  V.start=Date.now();V.state='recording';
  stream.getAudioTracks()[0]?.addEventListener('ended',()=>{if(token===V.token)stopRecording()});
  V.timer=setInterval(()=>{const sec=(Date.now()-V.start)/1000;const el=$('#ab-mic-btn .ab-mic-time');if(el)el.textContent=clock(sec);if(sec>=180)stopRecording()},250);
  paintVoice();
}
function micClick(){
  if(V.state==='recording'){stopRecording();return}
  if(V.state==='preview'){notify('Send or cancel the recorded message first.');return}
  if(V.state==='idle')startRecording();
}

/* One shared player: it keeps playing while the chat is re-drawn. */
const player={audio:new Audio(),key:'',retried:false};
const keyOf=el=>el.dataset.path||el.dataset.src||'';
window.appleBookPaintPlayers=()=>paintPlayers();
function paintPlayers(){
  const a=player.audio;
  document.querySelectorAll('.ab-vm').forEach(el=>{
    const mine=!!player.key&&keyOf(el)===player.key,dur=+el.dataset.dur||(isFinite(a.duration)&&mine?a.duration:0),pos=mine?a.currentTime:0;
    const btn=el.querySelector('.ab-vm-play'),bar=el.querySelector('.ab-vm-bar i'),time=el.querySelector('.ab-vm-time');
    const label=mine&&!a.paused?'❚❚':'▶';if(btn&&btn.textContent!==label)btn.textContent=label;
    if(bar)bar.style.width=(dur?Math.min(100,pos/dur*100):0)+'%';
    if(time)time.textContent=clock(mine&&pos?pos:dur);
  });
}
function stopPlayer(){player.audio.pause();player.audio.removeAttribute('src');player.key='';paintPlayers()}
function playFrom(el){
  const a=player.audio,key=keyOf(el);
  if(player.key===key){if(a.paused)a.play().catch(playFailed);else a.pause();return}
  player.key=key;player.retried=false;player.path=el.dataset.path||'';a.src=el.dataset.src;a.volume=1;a.play().catch(playFailed);paintPlayers();
}
async function playFailed(e){
  if(e&&e.name==='AbortError')return;
  if(!player.retried&&player.path&&window.appleBookResignFile){
    // The temporary download link may have expired.
    player.retried=true;const key=player.key,url=await window.appleBookResignFile(player.path);
    if(url&&player.key===key){player.audio.src=url;player.audio.play().catch(playFailed);return}
  }
  stopPlayer();notify('This voice message could not be played. Check the connection and try again.');
}
['play','pause','timeupdate','loadedmetadata'].forEach(n=>player.audio.addEventListener(n,paintPlayers));
player.audio.addEventListener('ended',()=>{player.audio.currentTime=0;paintPlayers()});
player.audio.addEventListener('error',()=>{if(player.key&&player.audio.getAttribute('src'))playFailed()});
document.addEventListener('click',ev=>{
  const box=ev.target.closest?.('.ab-vm');if(!box)return;
  ev.preventDefault();ev.stopPropagation();
  const bar=ev.target.closest('.ab-vm-bar');
  if(bar&&player.key===keyOf(box)){const r=bar.getBoundingClientRect(),d=+box.dataset.dur||player.audio.duration;if(isFinite(d))player.audio.currentTime=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width))*d;return}
  playFrom(box);
},true);

const encryptedObjectUrls=new Set();
document.addEventListener('click',async ev=>{
 const button=ev.target.closest('[data-e2ee-attachment]');if(!button)return;
 ev.preventDefault();ev.stopPropagation();
 if(button.dataset.loading==='1')return;
 const secure=window.ABESecureChat;if(!secure?.isUnlocked()){notifySecure('Unlock your E2EE identity before opening this attachment.');return;}
 button.dataset.loading='1';const prior=button.textContent;button.textContent='Decrypting securely…';button.disabled=true;
 try{
  const result=await secure.downloadAttachment(button.dataset.e2eeAttachment);
  const url=URL.createObjectURL(result.blob);encryptedObjectUrls.add(url);
  if(result.mime.startsWith('audio/')){
   let audio=button.parentElement.querySelector('audio.ab-e2ee-audio');
   if(!audio){audio=document.createElement('audio');audio.className='ab-e2ee-audio';audio.controls=true;audio.preload='metadata';button.insertAdjacentElement('afterend',audio);}
   audio.src=url;audio.load();button.textContent='Encrypted voice message · '+result.name;
  }else{
   const a=document.createElement('a');a.href=url;a.download=result.name;a.rel='noopener noreferrer';a.textContent='Download decrypted file · '+result.name;a.className='ab-e2ee-download';button.replaceWith(a);
  }
 }catch(error){button.textContent=prior;button.disabled=false;notifySecure('Could not decrypt attachment: '+(error.message||error));}
 finally{delete button.dataset.loading;}
},true);
window.addEventListener('pagehide',()=>{encryptedObjectUrls.forEach(url=>URL.revokeObjectURL(url));encryptedObjectUrls.clear();},{once:true});
function run(){
  const current=window.R?.p==='msgs'&&window.R?.a?String(window.R.a):'';
  if(current!==activeChatId){resetVoice();stopPlayer();encryptedObjectUrls.forEach(url=>URL.revokeObjectURL(url));encryptedObjectUrls.clear();activeChatId=current}
  if(!$('#mb')){closePops();return}
  decorate();enhanceBubbles();paintVoice();paintPlayers();
}
const oldRender=window.render;if(typeof oldRender==='function'){window.render=function(){const r=oldRender.apply(this,arguments);requestAnimationFrame(run);return r}}
document.addEventListener('click',e=>{if(!e.target.closest('#ab-chat-composer'))closePops()});
window.addEventListener('pagehide',()=>{resetVoice();stopPlayer();});
window.addEventListener('load',()=>setTimeout(run,100));
})();
