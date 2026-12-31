/* Apple Book cloud persistence layer.
   Supabase is the source of truth for profiles, public content, user state,
   site settings, friendships and messages. localStorage remains only a cache. */
(function () {
  'use strict';
  const SUPABASE_URL = 'https://tzkxujrjrhyqxgzytaex.supabase.co';
  const KEY = 'sb_publishable_BrNnF8XCshRm1NmEYvQphg_hcNIJhQV';
  const db = window.supabase.createClient(SUPABASE_URL, KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: window.localStorage, storageKey: 'sb-tzkxujrjrhyqxgzytaex-auth-token' }
  });
  window.appleBookSupabase = db;
  window.appleBookCloudRefresh = () => hydrate();
  let authUser = null, channel = null, hydrating = false, ready = false;
  let persistTimer = null, persistChain = Promise.resolve(), lastPersistError = '';
  const $ = (s) => document.querySelector(s);
  const say = (s) => { if (typeof toast === 'function') toast(s); };
  const cleanUsername = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
  async function optimizeChatImage(file) {
    if (!(file instanceof File) || !['image/jpeg','image/png','image/webp'].includes(String(file.type || '').toLowerCase())) return file;
    if (file.size > 32 * 1024 * 1024) throw new Error('Image is too large to process safely (32 MB input limit).');
    let bitmap = null, image = null, objectUrl = '';
    try {
      if (typeof createImageBitmap === 'function') bitmap = await createImageBitmap(file);
      else {
        objectUrl = URL.createObjectURL(file);
        image = await new Promise((resolve, reject) => {
          const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error('The selected image could not be decoded.')); img.src = objectUrl;
        });
      }
      const width = bitmap?.width || image?.naturalWidth || 0, height = bitmap?.height || image?.naturalHeight || 0;
      if (!width || !height || width > 20000 || height > 20000) throw new Error('The selected image has invalid dimensions.');
      const scale = Math.min(1, 1920 / Math.max(width, height));
      if (scale === 1 && file.size <= 1.5 * 1024 * 1024) return file;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext('2d', { alpha: true });
      if (!context) throw new Error('Image processing is unavailable in this browser.');
      context.drawImage(bitmap || image, 0, 0, canvas.width, canvas.height);
      const compressed = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.84));
      canvas.width = 1; canvas.height = 1;
      if (!compressed || compressed.type !== 'image/webp') throw new Error('This browser could not encode the image safely.');
      if (compressed.size >= file.size && scale === 1) return file;
      const base = file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'image';
      return new File([compressed], base + '.webp', { type: 'image/webp', lastModified: Date.now() });
    } finally {
      try { bitmap?.close(); } catch (_) {}
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  }
  const ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;
  const ATTACHMENT_TYPES = new Set(['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime','audio/webm','audio/ogg','audio/mp4','audio/aac','audio/mpeg','audio/wav','application/pdf','text/plain','application/zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation']);
  const ATTACHMENT_EXTENSIONS = new Set(['jpg','jpeg','png','webp','gif','mp4','webm','mov','pdf','txt','zip','docx','xlsx','pptx','mp3','m4a','ogg','wav','aac']);
  function validateChatAttachment(file) {
    if (!(file instanceof File)) throw new Error('Choose a file before sending.');
    if (file.size < 1) throw new Error('The selected file is empty.');
    if (file.size > ATTACHMENT_MAX_BYTES) throw new Error('This file is too large. The limit is 20 MB.');
    const type = String(file.type || '').split(';')[0].toLowerCase();
    const ext = String(file.name || '').toLowerCase().split('.').pop();
    if (!ATTACHMENT_EXTENSIONS.has(ext)) throw new Error('This file format is not supported. Use an image, video, audio, PDF, TXT, ZIP, DOCX, XLSX or PPTX file.');
    if (/^(image\/svg|text\/html|application\/(xhtml|javascript)|text\/(javascript|css))$/.test(type)) throw new Error('This file type is blocked for security reasons.');
    if (type && !ATTACHMENT_TYPES.has(type)) throw new Error('This MIME type is not supported for attachments.');
    return file;
  }
  function attachmentError(error) {
    const text = String(error?.message || error || 'Unknown error');
    if (/row-level security|not authorized|permission|forbidden|jwt|unauthorized/i.test(text)) return 'Attachment access was denied. Make sure you are friends with this person and sign in again if needed.';
    if (/mime|format|type|extension/i.test(text)) return text;
    if (/size|large|too big|payload/i.test(text)) return 'The attachment exceeds the 20 MB limit.';
    if (/network|fetch|timeout|abort|offline/i.test(text)) return 'The upload timed out. Check your connection and try again.';
    if (/bucket|storage|signed|object|upload/i.test(text)) return 'Apple Book could not reach private file storage. Please try again in a moment.';
    return text;
  }
  window.appleBookAttachmentError = attachmentError;
  window.appleBookRetryAttachment = async function(path, messageId) {
    const url = await signedUrl(path, true);
    if (!url) throw new Error('The file is missing or you do not have permission to open it.');
    const message = (S.msgs || []).find(item => String(item.id) === String(messageId));
    if (message) { message.image_url = url; changeCounter++; if (openChatWith(message.to)) refreshChat(); }
    return url;
  };

  const safeAppFields = [
    'displayName','school','year','home','rel','bday','site','music','movies','quote',
    'color','cov','pic','avatarEmoji','interest','status','bio','vis','traits','fname','lname','tgUsername','nameColor','profColor','layout','layouts','favLayouts','mood','blurbs','ints','plinks','rel','song','profileGifUrl','profileGifStoragePath','profileGifStyle'
  ];
  function profileToUser(p) {
    const d = p.app_data && typeof p.app_data === 'object' ? p.app_data : {};
    return {
      _app: d, id: p.id, name: d.displayName || p.username || p.handle || 'Member',
      username: p.username || '', handle: p.handle || '', bio: p.bio || d.bio || '',
      pic: d.pic || p.avatar_url || '', color: Number(d.color ?? 210), cov: Number(d.cov ?? 210),
      role: ({ moderator: 'mod', admin: 'admin', deputy_ceo: 'head', ceo: 'ceo', owner: 'owner' })[p.role] || 'user',
      state: String(d.accountState || 'ok').toLowerCase(), verified: Number(d.verified || 0), friends: [], reqs: [],
      blocked: [], views: Number(d.views || 0), joined: p.created_at ? new Date(p.created_at).getTime() : Date.now(),
      school: d.school || '', year: d.year || '', home: d.home || '', rel: d.rel || '', bday: d.bday || '',
      site: d.site || '', music: d.music || '', movies: d.movies || '', quote: d.quote || '',
      status: p.status || d.status || '', interests: p.interest || d.interest || '', vis: d.vis || 'all', seenv: 'all', theme: d.theme || 'light', email: '', traits: Array.isArray(d.traits) ? d.traits.slice(0,16) : [], fname: d.fname || '', lname: d.lname || '', phone: '', tgUsername: d.tgUsername || '', nameColor: d.nameColor || null, profColor: d.profColor || null, saved: [], layout: d.layout || null, layouts: Array.isArray(d.layouts) ? d.layouts.slice(0,6) : [], favLayouts: Array.isArray(d.favLayouts) ? d.favLayouts.slice(0,100) : [], mood: d.mood || '', blurbs: d.blurbs || {}, ints: d.ints || {}, plinks: Array.isArray(d.plinks) ? d.plinks.slice(0,5) : [], rel: d.rel || {}, song: d.song || '', profileGifUrl: String(d.profileGifUrl || '').slice(0,2048), profileGifStoragePath: String(d.profileGifStoragePath || '').slice(0,512), profileGifStyle: ['card','banner','sticker','inline'].includes(d.profileGifStyle) ? d.profileGifStyle : 'card', blogs: [], blogLikes: [], blogComments: []
    };
  }
  const messageToLocal = (m) => ({
    id: m.id, from: m.sender_id, to: m.receiver_id, txt: m.deleted_at ? '' : (m.content || ''),
    created_at: m.created_at, t: new Date(m.created_at).getTime(), read: !!m.read_at, del: !!m.deleted_at,
    ed: !!m.edited_at, rp: m.reply_to_id || undefined, image_path: m.image_path || null
  });
  function mergeInteractions(posts, groups, events, rows) {
    (rows || []).forEach(row => {
      const d = row.data || {};
      if (row.kind === 'like') {
        const p = posts.find(x => x.id === row.object_id);
        if (p && !p.likes.includes(row.actor_id)) p.likes.push(row.actor_id);
      } else if (row.kind === 'comment') {
        const p = posts.find(x => x.id === row.object_id);
        if (p && !p.cm.some(c => c.id === d.id)) p.cm.push(d);
      } else if (row.kind === 'group_member') {
        const g = groups.find(x => x.id === row.object_id);
        if (g && !g.members.includes(row.actor_id)) g.members.push(row.actor_id);
      } else if (row.kind === 'event_going') {
        const e = events.find(x => x.id === row.object_id);
        if (e && !e.going.includes(row.actor_id)) e.going.push(row.actor_id);
      }
    });
  }
  function bootDone() { document.documentElement.classList.remove('ab-boot'); }
  const signedCache = new Map();
  const signedCacheKey = (path, userId = authUser?.id) => userId ? userId + ':' + path : '';
  const SIGN_TTL = 3600, CACHE_MS = 50 * 60 * 1000;
  const attachmentPathOk = path => typeof path === 'string' && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,180}$/i.test(path);
  async function signMany(paths) {
    const signingUser = authUser?.id;
    if (!signingUser) return;
    const need = [...new Set(paths)].filter(path => attachmentPathOk(path)).filter(path => {
      const h = signedCache.get(signedCacheKey(path, signingUser)); return !(h && h.until > Date.now());
    });
    if (!need.length) return;
    const bucket = db.storage.from('message-files');
    let unresolved = need.slice();
    try {
      const r = await bucket.createSignedUrls(need, SIGN_TTL);
      if (!r.error) {
        (r.data || []).forEach(x => {
          const path = x.path || x.name;
          if (path && x.signedUrl && authUser?.id === signingUser) { signedCache.set(signedCacheKey(path, signingUser), { url: x.signedUrl, until: Date.now() + CACHE_MS }); unresolved = unresolved.filter(p => p !== path); }
        });
      }
    } catch (e) { console.warn('Apple Book signed URL batch:', e.message || e); }
    await Promise.all(unresolved.map(async path => {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (authUser?.id !== signingUser) return;
        try {
          const r = await bucket.createSignedUrl(path, SIGN_TTL);
          if (!r.error && r.data?.signedUrl && authUser?.id === signingUser) { signedCache.set(signedCacheKey(path, signingUser), { url: r.data.signedUrl, until: Date.now() + CACHE_MS }); return; }
        } catch (_) {}
        await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1)));
      }
    }));
  }
  const signingInFlight = new Map();
  async function signedUrl(path, force) {
    if (!attachmentPathOk(path) || !authUser?.id) return '';
    const userId = authUser.id, key = signedCacheKey(path, userId);
    if (force) { signedCache.delete(key); signingInFlight.delete(key); }
    const cached = signedCache.get(key);
    if (!force && cached && cached.until > Date.now()) return cached.url;
    if (signingInFlight.has(key)) return signingInFlight.get(key);
    const task = (async () => {
      await signMany([path]);
      if (authUser?.id !== userId) return '';
      return signedCache.get(key)?.url || '';
    })();
    signingInFlight.set(key, task);
    try { return await task; }
    finally { if (signingInFlight.get(key) === task) signingInFlight.delete(key); }
  }
  window.appleBookResignFile = path => signedUrl(path, true);
  window.appleBookProfileAudioUrl = path => signedUrl(String(path || ''), true);
  window.appleBookUploadProfileAudio = async function(file, oldPath) {
    if (!authUser || !(file instanceof Blob)) throw new Error('Sign in before uploading audio.');
    const type = String(file.type || '').split(';')[0].toLowerCase();
    if (!/^audio\//.test(type)) throw new Error('Only audio files are supported.');
    if (file.size > 25 * 1024 * 1024) throw new Error('Audio files must be 25 MB or smaller.');
    const ext = ({'audio/mpeg':'mp3','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/wav':'wav','audio/x-wav':'wav','audio/ogg':'ogg','audio/webm':'webm','audio/aac':'aac','audio/flac':'flac'})[type] || 'audio';
    const path = authUser.id + '/profile-audio-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9) + '.' + ext;
    const up = await db.storage.from('message-files').upload(path, file, { upsert:false, contentType:type, cacheControl:'3600' });
    if (up.error) throw up.error;
    if (oldPath && oldPath !== path && String(oldPath).startsWith(authUser.id + '/profile-audio-')) db.storage.from('message-files').remove([oldPath]).catch(() => {});
    return path;
  };

  /* Local changes not yet accepted by the server. A refresh never erases them. */
  const pending = new Map();
  const localAttachmentUrls = new Set();
  let hydratePromise = null, hydrateAgain = false, changeCounter = 0, staleRetries = 0;
  let saved = {}, hiddenIds = new Set(), readPeers = new Map();
  function hydrate() {
    if (!authUser) return Promise.resolve(false);
    if (hydratePromise) { hydrateAgain = true; return hydratePromise; }
    hydratePromise = (async () => {
      let ok = false;
      do { hydrateAgain = false; ok = await hydrateOnce(); } while (hydrateAgain && authUser);
      return ok;
    })().finally(() => { hydratePromise = null; });
    return hydratePromise;
  }
  let hydrateTimer = null;
  function scheduleHydrate(delay) {
    clearTimeout(hydrateTimer);
    hydrateTimer = setTimeout(() => { hydrate(); }, delay || 500);
  }

  /* Re-draw without throwing away what the person is typing. */
  function softRender() {
    if (typeof R === 'undefined' || typeof render !== 'function') return;
    if (R.p === 'msgs' && R.a && $('#ab-chat-composer') && refreshChat()) return;
    const ct = $('#ct');
    // Group/channel/feature pages draw themselves asynchronously; a full render would close an open room.
    if (['groups', 'channels', 'calls', 'soul', 'diary', 'thoughts', 'future', 'interests', 'real', 'voice', 'dreams', 'noads', 'stories', 'gifts', 'legacy', 'daily'].includes(R.p) && ct?.querySelector('.abx-page')) { try { chrome(); } catch (_) {} return; }
    const keep = [];
    ct?.querySelectorAll('input[id],textarea[id],select[id]').forEach(el => {
      if (el.type === 'file') return;
      const dirty = el.type === 'checkbox' ? el.checked !== el.defaultChecked : el.tagName === 'SELECT' ? ![...el.options].some(o => o.selected && o.defaultSelected) : el.value !== el.defaultValue;
      if (dirty || el === document.activeElement) keep.push({ id: el.id, value: el.value, checked: el.checked, dirty, focus: el === document.activeElement, a: el.selectionStart, b: el.selectionEnd });
    });
    const y = window.scrollY, key = R.p + '|' + (R.a || '');
    render();
    if (key !== R.p + '|' + (R.a || '')) return;
    keep.forEach(k => {
      const el = document.getElementById(k.id); if (!el) return;
      if (k.dirty) { if (el.type === 'checkbox') el.checked = k.checked; else el.value = k.value; }
      if (k.focus) { el.focus({ preventScroll: true }); try { el.setSelectionRange(k.a, k.b); } catch (_) {} }
    });
    window.scrollTo(0, y);
  }

  /* Update only the message list: the composer, draft text and recorder stay untouched. */
  function refreshChat(forceBottom) {
    const mb = $('#mb');
    if (!mb || typeof R === 'undefined' || R.p !== 'msgs' || !R.a || typeof P === 'undefined') return false;
    const stick = forceBottom || mb.scrollHeight - mb.scrollTop - mb.clientHeight < 96;
    P.msgs();
    const rows = window.__AB_CHAT_VIRTUAL_ROWS || [];
    let holder = $('#ab-chat-virtual');
    if (rows.length) {
      mb.querySelectorAll(':scope > p.mu, :scope > .tgchat-empty').forEach(x => x.remove());
      if (!holder) { holder = document.createElement('div'); holder.id = 'ab-chat-virtual'; mb.appendChild(holder); }
    }
    if (holder) {
      if (rows.length <= 300) {
        holder.innerHTML = rows.map(r => r.html).join('');
        let prev = null;
        [...holder.children].forEach(el => {
          if (!el.classList.contains('bm')) { prev = null; return; }
          const side = el.classList.contains('me') ? 'me' : 'th';
          if (prev && prev.side === side) { el.classList.add('cont'); prev.el.classList.add('nxt'); }
          prev = { el, side };
        });
      } else window.ABVirtualViews?.refresh();
    }
    window.appleBookPaintPlayers?.();
    if (stick) { mb.scrollTop = mb.scrollHeight; requestAnimationFrame(() => { mb.scrollTop = mb.scrollHeight; }); }
    return true;
  }
  window.appleBookRefreshChat = refreshChat;

  const olderHistory = new Map();
  const HISTORY_PAGE_SIZE = 50;
  async function loadOlderChat(peer) {
    if (!authUser || !peer || !openChatWith(peer)) return false;
    let state = olderHistory.get(peer);
    if (!state) { state = { loading: false, exhausted: false }; olderHistory.set(peer, state); }
    if (state.loading || state.exhausted) return false;
    const mb = $('#mb');
    if (!mb) return false;
    const conversation = (S.msgs || []).filter(m => !m.e2ee && !m.pending && m.created_at && ((m.from === authUser.id && m.to === peer) || (m.from === peer && m.to === authUser.id)));
    const oldest = conversation.reduce((found, item) => !found || item.t < found.t ? item : found, null);
    if (!oldest) { state.exhausted = true; return false; }
    const cursor = oldest.created_at || new Date(oldest.t).toISOString();
    const beforeHeight = mb.scrollHeight, beforeTop = mb.scrollTop;
    state.loading = true;
    try {
      const meId = authUser.id;
      const { data, error } = await db.from('messages')
        .select(MSG_FIELDS)
        .or('and(sender_id.eq.' + meId + ',receiver_id.eq.' + peer + '),and(sender_id.eq.' + peer + ',receiver_id.eq.' + meId + ')')
        .lt('created_at', cursor)
        .order('created_at', { ascending: false })
        .limit(HISTORY_PAGE_SIZE);
      if (error) throw error;
      const rows = data || [];
      if (!rows.length) { state.exhausted = true; return false; }
      const existing = new Set((S.msgs || []).map(m => String(m.id)));
      const older = rows.filter(row => !existing.has(String(row.id))).map(messageToLocal);
      if (!older.length) { state.exhausted = true; return false; }
      S.msgs.push(...older);
      S.msgs.sort((a,b) => a.t-b.t || String(a.id).localeCompare(String(b.id)));
      await signMany(older.filter(m => m.image_path).map(m => m.image_path));
      older.forEach(m => { if (m.image_path) m.image_url = signedCache.get(signedCacheKey(m.image_path))?.url || ''; });
      changeCounter++;
      refreshChat(false);
      const chatIsVirtualized = conversation.length + older.length > 300;
      if (!chatIsVirtualized) requestAnimationFrame(() => {
        if (mb.isConnected && mb.scrollHeight >= beforeHeight) mb.scrollTop = beforeTop + (mb.scrollHeight - beforeHeight);
      });
      if (rows.length < HISTORY_PAGE_SIZE) state.exhausted = true;
      return true;
    } catch (error) {
      console.warn('Apple Book older chat history:', error?.message || error);
      return false;
    } finally { state.loading = false; }
  }
  document.addEventListener('scroll', event => {
    const mb = event.target;
    if (mb?.id === 'mb' && mb.scrollTop <= 64 && typeof R !== 'undefined' && R.p === 'msgs' && R.a) loadOlderChat(R.a);
  }, true);

  async function hydrateOnce() {
    if (!authUser) return false;
    try {
      const id = authUser.id;
      // Write our own unsaved changes first, so the download cannot overwrite them.
      if (persistTimer) { clearTimeout(persistTimer); persistTimer = null; queuePersist(); }
      await persistChain;
      const version = changeCounter;
      const [pr, fr, mr, stateRes, contentRes, settingsRes, interactionsRes, reactionsRes] = await Promise.all([
        db.from('profiles').select('id,username,username_normalized,handle,bio,status,role,created_at,avatar_url,avatar_emoji,interest,app_data').order('username').limit(2000),
        db.from('friendships').select('id,requester_id,recipient_id,status,created_at').or('requester_id.eq.' + id + ',recipient_id.eq.' + id),
        db.from('messages').select('id,sender_id,receiver_id,content,created_at,read_at,image_path,edited_at,deleted_at,reply_to_id,forwarded_from_id,pinned_at').or('sender_id.eq.' + id + ',receiver_id.eq.' + id).order('created_at', { ascending: false }).limit(1000),
        db.from('applebook_user_state').select('data').eq('user_id', id).maybeSingle(),
        db.from('applebook_content').select('id,kind,owner_id,data,updated_at').in('kind', ['post','group','event']).order('updated_at', { ascending: false }).limit(3000),
        db.from('applebook_site_settings').select('data').eq('id', 1).maybeSingle(),
        db.from('applebook_interactions').select('id,kind,object_id,actor_id,data').limit(10000),
        db.from('applebook_message_reactions').select('message_id,user_id,reaction').limit(5000)
      ]);
      for (const r of [pr, fr, mr, stateRes, contentRes, settingsRes, interactionsRes, reactionsRes]) if (r.error) throw r.error;
      const previousMsgs = new Map((S.msgs || []).map(m => [String(m.id), m]));
      let visibleBlogExtras = [];
      try { const { data, error } = await db.rpc('applebook_visible_blog_extras'); if (error) throw error; visibleBlogExtras = data || []; }
      catch (blogError) { console.warn('Apple Book private blog data is unavailable until the privacy migration is applied:', blogError.message || blogError); }
      if (version !== changeCounter && ready && staleRetries < 3) { staleRetries++; hydrateAgain = true; return true; }
      if (!authUser || authUser.id !== id) return false;
      staleRetries = 0; hydrating = true;
      S.users = (pr.data || []).map(profileToUser);
      visibleBlogExtras.forEach(row => { const profile = S.users.find(x => x.id === row.profile_id); if (!profile) return; profile.blogs = Array.isArray(row.blogs) ? row.blogs.slice(0, 20) : []; profile.blogLikes = Array.isArray(row.blog_likes) ? row.blog_likes.slice(-400) : []; profile.blogComments = Array.isArray(row.blog_comments) ? row.blog_comments.slice(-150) : []; });
      const meProfile = S.users.find(u => u.id === id);
      if (!meProfile) throw new Error('Profile not found. Check the SQL and that a profiles row exists for the current auth user.');
      meProfile.email = authUser.email || '';
      me = id;
      const state = stateRes.data?.data || {};
      const privateUser = { ...(state.profile || {}), ...(state.privateProfile || {}) };
      meProfile.phone = String(privateUser.phone || '').slice(0, 40);
      meProfile.saved = Array.isArray(privateUser.saved) ? privateUser.saved.slice(-300) : [];
      meProfile.blogs = Array.isArray(privateUser.blogs) ? privateUser.blogs.slice(0, 20) : meProfile.blogs;
      meProfile.blogLikes = Array.isArray(privateUser.blogLikes) ? privateUser.blogLikes.slice(-400) : meProfile.blogLikes;
      meProfile.blogComments = Array.isArray(privateUser.blogComments) ? privateUser.blogComments.slice(-150) : meProfile.blogComments;
      if (state.theme) { meProfile.theme = state.theme; document.documentElement.setAttribute('data-theme', state.theme); try { localStorage.setItem('ab2theme', state.theme); } catch (_) {} }
      ['blocked','mute','vis','seenv'].forEach(k => { if (privateUser[k] !== undefined) meProfile[k] = privateUser[k]; });
      meProfile.blocked = meProfile.blocked || [];
      (fr.data || []).forEach(f => {
        const a = S.users.find(u => u.id === f.requester_id), b = S.users.find(u => u.id === f.recipient_id);
        if (f.status === 'accepted') {
          if (a && !a.friends.includes(f.recipient_id)) a.friends.push(f.recipient_id);
          if (b && !b.friends.includes(f.requester_id)) b.friends.push(f.requester_id);
        } else if (f.status === 'pending' && f.recipient_id === id && !meProfile.reqs.includes(f.requester_id)) meProfile.reqs.push(f.requester_id);
      });
      meProfile.friends = (meProfile.friends || []).filter(friendId => !(meProfile.blocked || []).includes(friendId));
      const records = contentRes.data || [];
      const byKind = kind => records.filter(x => x.kind === kind).map(x => ({ ...x.data, id: x.id, by: x.owner_id }));
      S.posts = byKind('post').map(p => ({ ...p, likes: [], cm: [] }));
      window.ABInvalidatePostCache?.();
      S.groups = byKind('group').map(g => ({ ...g, members: [g.by] }));
      S.events = byKind('event').map(e => ({ ...e, going: [e.by] }));
      mergeInteractions(S.posts, S.groups, S.events, interactionsRes.data || []);
      S.notes = Array.isArray(state.notes) ? state.notes : [];
      S.reports = Array.isArray(state.reports) ? state.reports : [];
      S.log = Array.isArray(state.log) && meProfile.role === 'owner' ? state.log : [];
      if (settingsRes.data?.data) S.cfg = { ...S.cfg, ...settingsRes.data.data };
      S.msgs = (mr.data || []).slice().reverse().map(messageToLocal);
      // Merge end-to-end encrypted rows only after the local private key has been unlocked.
      // Ciphertext is never silently rendered as plaintext and encrypted messages never fall back to public.messages.
      if (window.ABESecureChat) {
        try {
          if (window.ABESecureChat.isUnlocked()) {
            const secureRows = await window.ABESecureChat.listAllEncrypted(300);
            for (const row of secureRows) S.msgs.push({ id: row.id, from: row.from, to: row.to, txt: row.text, t: new Date(row.createdAt).getTime(), read: !!row.readAt, e2ee: true, e2eeKind: row.kind || 'text', attachment: row.attachment || null, decryptError: !!row.decryptError });
          } else {
            const secureRows = await window.ABESecureChat.listEncryptedMetadata(300);
            for (const row of secureRows) S.msgs.push({ id: row.id, from: row.from, to: row.to, txt: '🔒 Encrypted message — unlock this chat to read', t: new Date(row.createdAt).getTime(), read: !!row.readAt, e2ee: true, locked: true });
          }
        } catch (secureError) { console.warn('Apple Book E2EE hydrate:', secureError); }
      }
      S.msgs.sort((a,b) => a.t - b.t);
      await signMany(S.msgs.filter(m => m.image_path).map(m => m.image_path));
      S.msgs.forEach(m => {
        const old = previousMsgs.get(String(m.id));
        if (m.image_path) m.image_url = (old && old.image_path === m.image_path && old.image_url) || signedCache.get(signedCacheKey(m.image_path))?.url || '';
      });
      const have = new Set(S.msgs.map(m => String(m.id)));
      pending.forEach(m => { if (!have.has(String(m.id))) S.msgs.push(m); });
      hiddenIds = new Set((state.hiddenMessageIds || []).map(String));
      S.msgs.forEach(m => { if (hiddenIds.has(String(m.id))) { m.dfm = [id]; } });
      readPeers.forEach((at, peer) => S.msgs.forEach(m => { if (m.from === peer && m.to === id && m.t <= at) m.read = true; }));
      (reactionsRes.data || []).forEach(x => { const m = S.msgs.find(z => String(z.id) === String(x.message_id)); if (m) { m.rx = m.rx || {}; m.rx[x.user_id] = x.reaction || '❤️'; } });
      ready = true; hydrating = false;
      saved = snapshot(id);
      await loadServerExtras(id, meProfile);
      if (typeof R !== 'undefined' && (R.p === 'login' || R.p === 'reg' || R.p === 'home')) R = { p: 'chats' };
      window.__abReconnect = false;
      softRender();
      bootDone();
      return true;
    } catch (e) {
      console.error('Apple Book cloud hydrate:', e);
      hydrating = false;
      bootDone();
      if (!ready) showReconnect(e);
      else say('Could not refresh data: ' + (e.message || 'network error'));
      return false;
    } finally { hydrating = false; }
  }

  /* Notices (poke, friend requests, comments) and moderation reports live in their own tables.
     If supabase/applebook-fix.sql has not been run yet, these two features stay local. */
  let reportsInCloud = false;
  async function loadServerExtras(id, meProfile) {
    try {
      const inbox = await db.from('applebook_notices').select('id,txt,go,type,created_at').eq('recipient_id', id).order('created_at', { ascending: true }).limit(100);
      if (!inbox.error && inbox.data?.length) {
        const mute = meProfile.mute || {};
        inbox.data.forEach(n => {
          const nid = 'n' + n.id;
          if (mute[n.type] || S.notes.some(x => x.id === nid)) return;
          S.notes.push({ id: nid, to: id, txt: n.txt, t: new Date(n.created_at).getTime(), read: 0, go: n.go || '' });
        });
        S.notes = S.notes.slice(-800);
        changeCounter++; queuePersist(); await persistChain;
        if (!lastPersistError) await db.from('applebook_notices').delete().in('id', inbox.data.map(n => n.id));
      }
    } catch (e) { console.warn('Apple Book notices:', e.message || e); }
    reportsInCloud = false;
    if (['mod', 'admin', 'head', 'ceo', 'owner'].includes(meProfile.role)) {
      try {
        const r = await db.from('applebook_reports').select('id,reporter_id,type,target,done,created_at').order('created_at', { ascending: true }).limit(500);
        if (!r.error) { reportsInCloud = true; S.reports = (r.data || []).map(x => ({ id: String(x.id), by: x.reporter_id, type: x.type, target: x.target, done: x.done ? 1 : 0, t: new Date(x.created_at).getTime() })); saved = snapshot(id); }
      } catch (e) { console.warn('Apple Book reports:', e.message || e); }
    }
  }

  function showReconnect(error) {
    window.__abReconnect = true;
    if (!window.__abReconnectWrapped) {
      window.__abReconnectWrapped = true;
      const login = P.login;
      P.login = () => window.__abReconnect
        ? '<div class="c" style="max-width:420px;margin:60px auto;text-align:center"><h2>No connection</h2><p>You are still signed in. Apple Book will reconnect as soon as the network is back.</p><button type="button" class="b" data-ab-retry="1">Retry now</button></div>'
        : login();
    }
    R = { p: 'login' }; render();
    say('Failed to load from Supabase: ' + (error?.message || 'network error'));
    clearTimeout(showReconnect.timer);
    showReconnect.timer = setTimeout(boot, 8000);
  }
  document.addEventListener('click', e => { if (e.target.closest?.('[data-ab-retry]')) boot(); });

  function profilePayload(u) {
    const app_data = { ...(u._app || {}) };
    safeAppFields.forEach(k => { if (u[k] !== undefined) app_data[k] = u[k]; });
    app_data.displayName = String(u.name || u.username || 'Member').slice(0, 50);
    // Account state, verification and roles are server-managed; never accept them from a profile payload.
    return {
      bio: String(u.bio || '').slice(0, 400), status: String(u.status || '').slice(0, 100),
      interest: String(u.interests || '').slice(0, 300), app_data
    };
  }
  function contentData(item, kind) {
    const d = { ...item };
    delete d.id; delete d.by;
    if (kind === 'post') { delete d.likes; delete d.cm; }
    if (kind === 'group') delete d.members;
    if (kind === 'event') delete d.going;
    return d;
  }
  async function replaceOwnedContent(kind, items, ownerId) {
    const clean = (items || []).filter(x => x && (kind === 'group' ? (x.owner || x.by) : x.by) === ownerId);
    if (clean.length) {
      const rows = clean.map(x => ({ id: String(x.id), kind, owner_id: ownerId, data: contentData(x, kind), updated_at: new Date().toISOString() }));
      const { error } = await db.from('applebook_content').upsert(rows, { onConflict: 'kind,id' });
      if (error) throw error;
    }
    const { data: existing, error: readErr } = await db.from('applebook_content').select('id').eq('owner_id', ownerId).eq('kind', kind);
    if (readErr) throw readErr;
    const keep = new Set(clean.map(x => String(x.id)));
    const stale = (existing || []).filter(x => !keep.has(String(x.id))).map(x => x.id);
    if (stale.length) {
      const { error } = await db.from('applebook_content').delete().eq('owner_id', ownerId).eq('kind', kind).in('id', stale);
      if (error) throw error;
    }
  }
  function collect(id) {
    const u = (S.users || []).find(x => x.id === id);
    if (!u) return null;
    const own = list => (list || []).filter(x => x && (x.by || x.owner) === id);
    const interactions = [];
    (S.posts || []).forEach(p => {
      if ((p.likes || []).includes(id)) interactions.push({ id: 'like:' + p.id + ':' + id, kind: 'like', object_id: String(p.id), actor_id: id, data: {} });
      (p.cm || []).filter(c => c.by === id).forEach(c => {
        if (!c.id) c.id = 'c' + Math.random().toString(36).slice(2, 10);
        interactions.push({ id: 'comment:' + p.id + ':' + c.id, kind: 'comment', object_id: String(p.id), actor_id: id, data: c });
      });
    });
    (S.groups || []).forEach(g => { if (g.by !== id && (g.members || []).includes(id)) interactions.push({ id: 'group_member:' + g.id + ':' + id, kind: 'group_member', object_id: String(g.id), actor_id: id, data: {} }); });
    (S.events || []).forEach(e => { if (e.by !== id && (e.going || []).includes(id)) interactions.push({ id: 'event_going:' + e.id + ':' + id, kind: 'event_going', object_id: String(e.id), actor_id: id, data: {} }); });
    const hidden = new Set(hiddenIds);
    (S.msgs || []).forEach(m => { if ((m.dfm || []).includes(id)) hidden.add(String(m.id)); });
    const state = {
      profile: { blocked: u.blocked || [], mute: u.mute || {}, vis: u.vis || 'all', seenv: u.seenv || 'all' },
      privateProfile: { phone: String(u.phone || '').slice(0,40), saved: (u.saved || []).slice(-300), blogs: (u.blogs || []).slice(0,20), blogLikes: (u.blogLikes || []).slice(-400), blogComments: (u.blogComments || []).slice(-150) },
      notes: (S.notes || []).filter(n => n.to === id),
      hiddenMessageIds: [...hidden],
      reports: (S.reports || []).filter(r => r.by === id),
      log: u.role === 'owner' ? (S.log || []).slice(0, 200) : [],
      theme: document.documentElement.getAttribute('data-theme') || u.theme || 'light'
    };
    return {
      u, profile: profilePayload(u), state, interactions,
      post: own(S.posts).map(x => ({ id: String(x.id), data: contentData(x, 'post') })),
      group: own(S.groups).map(x => ({ id: String(x.id), data: contentData(x, 'group') })),
      event: own(S.events).map(x => ({ id: String(x.id), data: contentData(x, 'event') })),
      settings: u.role === 'owner' ? (S.cfg || {}) : null
    };
  }
  const SECTIONS = ['profile', 'post', 'group', 'event', 'interactions', 'state', 'settings'];
  function snapshot(id) {
    const c = collect(id), out = {};
    if (c) SECTIONS.forEach(k => { out[k] = JSON.stringify(c[k]); });
    return out;
  }
  async function persistNow() {
    if (!authUser || !ready || !me) return;
    const id = authUser.id, c = collect(id);
    if (!c) return;
    const changed = k => saved[k] !== JSON.stringify(c[k]);
    const commit = (k, json) => { saved[k] = json; };
    const tasks = [];
    const run = (k, fn) => { if (!changed(k)) return; const json = JSON.stringify(c[k]); tasks.push(fn().then(() => commit(k, json))); };
    const check = r => { if (r.error) throw r.error; return r; };
    run('profile', async () => check(await db.from('profiles').update(c.profile).eq('id', id)));
    run('post', () => replaceOwnedContent('post', S.posts, id));
    run('group', () => replaceOwnedContent('group', S.groups, id));
    run('event', () => replaceOwnedContent('event', S.events, id));
    run('interactions', async () => {
      check(await db.from('applebook_interactions').delete().eq('actor_id', id));
      if (c.interactions.length) check(await db.from('applebook_interactions').insert(c.interactions));
    });
    run('state', async () => check(await db.from('applebook_user_state').upsert({ user_id: id, data: c.state, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })));
    if (c.settings) run('settings', async () => check(await db.from('applebook_site_settings').upsert({ id: 1, data: c.settings }, { onConflict: 'id' })));
    const results = await Promise.allSettled(tasks);
    const failed = results.find(r => r.status === 'rejected');
    if (failed) throw failed.reason;
    lastPersistError = '';
  }
  function queuePersist() {
    persistChain = persistChain.then(persistNow).catch(e => {
      lastPersistError = e.message || String(e);
      console.error('Apple Book cloud save:', e);
      say('Could not save to the cloud: ' + lastPersistError);
    });
    return persistChain;
  }
  function persistSoon() {
    if (!authUser || !ready || hydrating) return;
    changeCounter++;
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => { persistTimer = null; queuePersist(); }, 450);
  }
  window.appleBookCloudPersist = persistSoon;
  window.appleBookCloudFlush = async function () {
    clearTimeout(persistTimer); persistTimer = null;
    changeCounter++;
    lastPersistError = '';
    await queuePersist();
    if (lastPersistError) throw new Error(lastPersistError);
  };
  async function markRead(otherId) {
    if (!authUser || !otherId) return;
    let had = false;
    (S.msgs || []).forEach(m => { if (m.from === otherId && m.to === authUser.id && !m.read) { m.read = true; had = true; } });
    readPeers.set(otherId, Date.now());
    const { error } = await db.from('messages').update({ read_at: new Date().toISOString() })
      .eq('receiver_id', authUser.id).eq('sender_id', otherId).is('read_at', null);
    if (error) console.warn('mark read:', error.message);
    else if (had && R?.p !== 'msgs') { try { chrome(); } catch (_) {} }
  }
  async function browserPushIsEnabled() {
    try { return !!(window.ABPush && await window.ABPush.isEnabled()); } catch (_) { return false; }
  }
  async function notifyWhileHidden(title, body, tag) {
    if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    // A configured Web Push subscription owns background delivery. Keep the local
    // Notification fallback only for browsers/devices without a subscription.
    if (await browserPushIsEnabled()) return;
    try { new Notification(title, { body, tag }); } catch (_) {}
  }
  const isVoicePath = p => /\.(webm|ogg|oga|mp3|m4a|aac|wav)(?:$|\?)/i.test(String(p || ''));
  const openChatWith = peer => typeof R !== 'undefined' && R.p === 'msgs' && R.a === peer;
  async function onMessageChange(payload) {
    const type = payload.eventType, row = type === 'DELETE' ? payload.old : payload.new;
    if (!row || !authUser) return;
    changeCounter++;
    if (type === 'DELETE') { const n = S.msgs.length; S.msgs = S.msgs.filter(m => String(m.id) !== String(row.id)); if (n !== S.msgs.length) softRender(); return; }
    if (row.sender_id !== authUser.id && row.receiver_id !== authUser.id) return;
    const next = messageToLocal(row);
    if (next.image_path) next.image_url = await signedUrl(next.image_path);
    let cur = S.msgs.find(m => String(m.id) === String(next.id));
    if (!cur && row.sender_id === authUser.id) {
      // Our own insert echoed back before the insert call returned.
      cur = [...pending.values()].find(m => !m.matched && m.to === next.to && m.txt === next.txt && !!m.image_url === !!next.image_path);
      if (cur) { cur.matched = next.id; return; }
    }
    if (cur) {
      const url = cur.image_path === next.image_path && cur.image_url ? cur.image_url : next.image_url;
      Object.assign(cur, next, { image_url: url, read: next.read || cur.read });
    } else {
      if (hiddenIds.has(String(next.id))) next.dfm = [authUser.id];
      S.msgs.push(next); S.msgs.sort((a, b) => a.t - b.t);
    }
    const incoming = type === 'INSERT' && row.receiver_id === authUser.id && row.sender_id !== authUser.id;
    if (incoming && openChatWith(row.sender_id) && !document.hidden) markRead(row.sender_id);
    softRender();
    if (!incoming) return;
    const voice = isVoicePath(row.image_path);
    if (!openChatWith(row.sender_id)) say(voice ? '🎙 New voice message' : 'New message');
    if (document.hidden) {
      let voiceNotify = true; try { voiceNotify = localStorage.getItem('ab-voice-notify') !== 'off'; } catch (_) {}
      if (!voice || voiceNotify) await notifyWhileHidden('Apple Book', voice ? 'You received a voice message.' : 'You received a new message.', 'ab-msg-' + row.id);
    }
    if (voice) { try { navigator.vibrate?.([80,40,80]); } catch (_) {} }
  }
  let presence = null, presenceTimer = null, listeningFor = '', channelEpoch = 0, realtimeRetryTimer = null, realtimeRetryCount = 0;
  function markOnline() {
    if (!presence) return;
    try {
      const m = seenMap(); Object.keys(presence.presenceState()).forEach(k => { m[k] = Date.now(); });
      sessionStorage.setItem('ab2s', JSON.stringify(m));
    } catch (_) {}
  }
  function stopChannels() {
    channelEpoch++; clearTimeout(realtimeRetryTimer); realtimeRetryTimer = null; realtimeRetryCount = 0;
    if (channel) db.removeChannel(channel); channel = null;
    if (presence) db.removeChannel(presence); presence = null;
    clearInterval(presenceTimer); presenceTimer = null; listeningFor = '';
  }
  function listen() {
    if (!authUser) return;
    if (channel && listeningFor === authUser.id) return;
    stopChannels();
    const epoch = channelEpoch;
    listeningFor = authUser.id;
    const later = () => scheduleHydrate(700);
    let subscribedOnce = false;
    channel = db.channel('applebook-user-' + authUser.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ab_e2ee_messages', filter: 'receiver_id=eq.' + authUser.id }, async payload => {
        if (payload.new?.receiver_id === authUser.id) {
          await hydrate();
          const envelope = payload.new.envelope || {};
          const encryptedVoice = envelope.kind === 'attachment' && String(envelope.attachment?.mime || '').toLowerCase().startsWith('audio/');
          say(encryptedVoice ? '🎙 New encrypted voice message' : '🔒 New encrypted message');
          await notifyWhileHidden('Apple Book', 'You received a new message.', 'ab-e2ee-' + payload.new.id);
          try { if (navigator.vibrate) navigator.vibrate([45,30,45]); } catch (_) {}
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ab_e2ee_messages', filter: 'sender_id=eq.' + authUser.id }, later)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: 'sender_id=eq.' + authUser.id }, onMessageChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: 'receiver_id=eq.' + authUser.id }, onMessageChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, later)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'applebook_content' }, later)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'applebook_interactions' }, later)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'applebook_message_reactions' }, later)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'applebook_notices', filter: 'recipient_id=eq.' + authUser.id }, later)
      .subscribe(status => {
        if (epoch !== channelEpoch) return;
        if (status === 'SUBSCRIBED') { realtimeRetryCount = 0; if (subscribedOnce) scheduleHydrate(200); subscribedOnce = true; return; }
        if (['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status) && authUser?.id === listeningFor) {
          clearTimeout(realtimeRetryTimer);
          const failed = channel; channel = null; listeningFor = '';
          if (failed) db.removeChannel(failed);
          if (!document.hidden) {
            const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(realtimeRetryCount++, 5)));
            realtimeRetryTimer = setTimeout(() => {
              if (epoch !== channelEpoch || !authUser || document.hidden) return;
              listen();
            }, delay);
          }
        }
      });
    // Online status for friends (Realtime Presence, no table required).
    try {
      presence = db.channel('applebook-online', { config: { presence: { key: authUser.id } } });
      presence.on('presence', { event: 'sync' }, markOnline).subscribe(status => {
        if (status === 'SUBSCRIBED' && typeof cu === 'function' && cu()?.seenv !== 'nobody') presence.track({ at: Date.now() });
      });
      if (!document.hidden) presenceTimer = setInterval(markOnline, 45000);
    } catch (e) { console.warn('Apple Book presence:', e.message || e); }
  }
  let startedFor = '';
  async function start() {
    const id = authUser?.id;
    if (!id || startedFor === id) return hydratePromise || Promise.resolve(true);
    startedFor = id; ready = false;
    const ok = await hydrate();
    if (ok) listen(); else startedFor = '';
    return ok;
  }
  function resetSession() {
    startedFor = ''; authUser = null; ready = false; me = null; saved = {}; hiddenIds = new Set(); readPeers = new Map(); pending.clear(); olderHistory.clear(); signingInFlight.clear(); signedCache.clear();
    localAttachmentUrls.forEach(url => { try { URL.revokeObjectURL(url); } catch (_) {} }); localAttachmentUrls.clear();
    window.__abReconnect = false;
    window.ABESecureChat?.lock(); stopChannels();
    // Remove the previous account's rendered private UI immediately, before the login screen re-renders.
    document.getElementById('ct')?.replaceChildren();
    document.getElementById('hi')?.replaceChildren();
    document.getElementById('sd')?.replaceChildren();
    S.users = []; S.msgs = []; S.notes = []; S.posts = []; S.groups = []; S.events = []; S.reports = []; S.log = []; S.cfg = seed().cfg; R = { p: 'login' };
    window.ABClearViewCaches?.();
  }
  const hasStoredSession = () => { try { return !!localStorage.getItem('sb-tzkxujrjrhyqxgzytaex-auth-token'); } catch (_) { return false; } };
  async function boot() {
    clearTimeout(showReconnect.timer);
    try {
      const { data, error } = await db.auth.getSession();
      if (error) console.warn(error);
      authUser = data.session?.user || null;
      if (authUser) { await start(); return; }
      if (error && hasStoredSession()) { showReconnect(error); return; }
      resetSession(); render(); bootDone();
    } catch (e) {
      console.warn(e); bootDone();
      if (hasStoredSession()) showReconnect(e);
    }
  }
  function wake() {
    if (document.hidden) { clearInterval(presenceTimer); presenceTimer = null; return; }
    if (presence && !presenceTimer) { markOnline(); presenceTimer = setInterval(markOnline, 45000); }
    if (!navigator.onLine) return;
    if (window.__abReconnect) boot();
    else if (authUser && ready && (!channel || listeningFor !== authUser.id)) listen();
    else if (authUser && ready && Date.now() - wake.last > 5000) { wake.last = Date.now(); scheduleHydrate(150); }
  }
  wake.last = Date.now();
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  function busy(on) {
    const b = $('.ab-auth-primary'); if (b) { b.disabled = on; b.style.opacity = on ? '.65' : ''; }
  }
  const authError = m => /failed to fetch|network/i.test(m || '') ? 'No connection to the server. Check the internet and try again.' : m;
  async function cloudLogin() {
    const email = ($('#e')?.value || '').trim().toLowerCase(), password = $('#p')?.value || '', msg = $('#m');
    if (!email || !password) { if (msg) msg.textContent = 'Enter your email and password.'; return; }
    busy(true); if (msg) msg.textContent = 'Signing in…';
    try {
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) { if (msg) msg.textContent = authError(error.message); return; }
      authUser = data.user; if (msg) msg.textContent = '';
      await start();
      if (typeof touch === 'function') touch();
      if (ready) { R = { p: 'chats' }; render(); }
    } catch (e) { if (msg) msg.textContent = authError(e.message || String(e)); }
    finally { busy(false); }
  }
  const CYR = { а:'a',б:'b',в:'v',г:'g',ґ:'g',д:'d',е:'e',ё:'e',є:'ie',ж:'zh',з:'z',и:'i',і:'i',ї:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'iu',я:'ia' };
  async function cloudRegister() {
    const name = ($('#n')?.value || '').trim().slice(0, 50), email = ($('#e')?.value || '').trim().toLowerCase(), password = $('#p')?.value || '', msg = $('#m');
    let username = cleanUsername(name);
    // Names in Cyrillic or other alphabets are allowed; the technical username is derived from them.
    if (username.length < 3) username = cleanUsername(name.toLowerCase().replace(/[а-яёіїєґ]/g, c => CYR[c] ?? '')).slice(0, 14) + '_' + Math.random().toString(36).slice(2, 7);
    if (name.length < 2 || !email.includes('@')) { if (msg) msg.textContent = 'Enter your name (2+ characters) and a valid email.'; return; }
    const weak = typeof pwOk === 'function' ? pwOk(password) : (password.length < 8 ? 'Password must be at least 8 characters.' : '');
    if (weak) { if (msg) msg.textContent = weak; return; }
    if (!$('#rl')?.checked) { if (msg) msg.textContent = 'Please accept the rules.'; return; }
    const school = ($('#s')?.value || '').trim().slice(0, 100);
    const year = ($('#y')?.value || '').trim().slice(0, 30);
    const memberType = ($('#t')?.value || '').trim().slice(0, 30);
    busy(true); if (msg) msg.textContent = 'Creating your account…';
    try {
      const { data, error } = await db.auth.signUp({ email, password, options: { data: { username, display_name: name, school, year, member_type: memberType }, emailRedirectTo: location.href.split('#')[0] } });
      if (error) { if (msg) msg.textContent = authError(error.message); return; }
      if (!data.session) { if (msg) msg.textContent = 'Check your email and confirm registration, then sign in.'; return; }
      authUser = data.user; if (msg) msg.textContent = '';
      await start(); if (ready) { R = { p: 'chats' }; render(); }
    } catch (e) { if (msg) msg.textContent = authError(e.message || String(e)); }
    finally { busy(false); }
  }

  /* ---- instant sending: the bubble appears at once, the network catches up ---- */
  let textQueue = Promise.resolve(), fileQueue = Promise.resolve();
  const tmpId = () => 'tmp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const rlsText = m => /row-level security/i.test(m || '') ? 'To send messages, first add this user as a friend and wait for the request to be accepted.' : m;
  function addPending(msg) { pending.set(msg.id, msg); S.msgs.push(msg); changeCounter++; if (openChatWith(msg.to)) refreshChat(true); }
  function dropPending(msg) { pending.delete(msg.id); S.msgs = S.msgs.filter(m => m !== msg); if (openChatWith(msg.to)) refreshChat(); }
  function confirmPending(temp, row, localUrl) {
    pending.delete(temp.id);
    const real = messageToLocal(row);
    if (real.image_path) real.image_url = localUrl || signedCache.get(signedCacheKey(real.image_path))?.url || '';
    const dup = S.msgs.find(m => m !== temp && String(m.id) === String(real.id));
    if (dup) { S.msgs = S.msgs.filter(m => m !== temp); if (localUrl) dup.image_url = localUrl; }
    else { delete temp.pending; delete temp.matched; delete temp.voice; delete temp.duration; Object.assign(temp, real); }
    changeCounter++;
    if (openChatWith(real.to)) refreshChat();
  }
  const MSG_FIELDS = 'id,sender_id,receiver_id,content,created_at,read_at,image_path,edited_at,deleted_at,reply_to_id';
  async function insertMessage(payload) {
    const { data, error } = await db.from('messages').insert(payload).select(MSG_FIELDS).single();
    if (error) throw error;
    window.ABPush?.notify(data.id);
    return data;
  }
  function restoreDraft(toId, content, file) {
    if (!openChatWith(toId)) return;
    const input = $('#mt'), fileInput = $('#ab-upload-input');
    if (input && !input.value) input.value = content;
    if (file && fileInput && !fileInput.files?.length) {
      let restored = false;
      try { const transfer = new DataTransfer(); transfer.items.add(file); fileInput.files = transfer.files; restored = !!fileInput.files?.length; } catch (_) {}
      if (restored) window.AppleBookShowAttachment?.(file);
      else say('Your message text was restored. Please select the attachment again.');
    }
  }
  function replaceLocalAttachment(path, localUrl, chatId) {
    if (!path || !localUrl) return;
    signedUrl(path).then(url => {
      if (!url) return;
      const message = S.msgs.find(m => m.image_path === path && m.image_url === localUrl);
      if (message) { message.image_url = url; changeCounter++; if (openChatWith(chatId)) refreshChat(); }
      URL.revokeObjectURL(localUrl); localAttachmentUrls.delete(localUrl);
    }).catch(() => {});
  }
  function clearComposer(fileInput) {
    const input = $('#mt'); if (input) { input.value = ''; input.style.height = ''; input.focus(); }
    if (fileInput) fileInput.value = '';
    const chip = $('#ab-chat-file-chip');
    if (chip?.dataset.previewUrl) URL.revokeObjectURL(chip.dataset.previewUrl);
    chip?.remove();
    const bar = $('#ab-chat-composer')?.parentElement?.previousElementSibling;
    if (bar && bar.classList.contains('cm')) bar.remove();
  }
  async function sendMessage(toId) {
    const input = $('#mt'), content = (input?.value || '').trim().slice(0, 4000);
    const fileInput = $('#ab-upload-input');
    const file = fileInput?.files?.[0] || null;
    if (!content && !file) return;
    const secureMode = (() => { try { return localStorage.getItem('ab-e2ee-mode:' + toId) === 'on'; } catch (_) { return false; } })();
    const editing = typeof ED !== 'undefined' ? ED : null, replying = typeof RP !== 'undefined' ? RP : null;
    if (secureMode) {
      if (editing || replying) { say('Edit and reply are not supported for E2EE messages yet.'); return; }
      if (!window.ABESecureChat?.isUnlocked()) { say('Unlock your E2EE key using the lock button before sending.'); return; }
      clearComposer(fileInput);
      const job = async () => {
        try {
          let sent;
          if (file) {
            const uploadFile = await optimizeChatImage(file);
            if (uploadFile.size > 20 * 1024 * 1024) throw new Error('Maximum encrypted attachment size is 20 MB after image optimization.');
            sent = await window.ABESecureChat.sendAttachment(toId, uploadFile, { name: uploadFile.name, mime: uploadFile.type || 'application/octet-stream' });
          } else sent = await window.ABESecureChat.sendEncrypted(toId, content);
          if (sent?.id) window.ABPush?.notify(sent.id);
          await hydrate();
        } catch (e) { restoreDraft(toId, content, file); say('Encrypted message was not sent: ' + (e.message || e)); }
      };
      if (file) fileQueue = fileQueue.then(job); else textQueue = textQueue.then(job);
      return;
    }
    if (editing && file) { say('Remove the attachment or cancel editing before sending a file.'); return; }
    if (editing) {
      const msg = S.msgs.find(m => m.id === editing), before = msg?.txt;
      ED = null; RP = null;
      if (msg) { msg.txt = content; msg.ed = true; }
      changeCounter++; render();
      const { error } = await db.rpc('applebook_edit_message', { target_message_id: editing, new_content: content });
      if (error) { if (msg) msg.txt = before; say('Could not edit message: ' + error.message); refreshChat(); }
      return;
    }
    if (file) { try { validateChatAttachment(file); } catch (error) { say(attachmentError(error)); return; } }
    const localUrl = file ? URL.createObjectURL(file) : '';
    if (localUrl) localAttachmentUrls.add(localUrl);
    const temp = { id: tmpId(), from: authUser.id, to: toId, txt: content, t: Date.now(), read: false, pending: true, rp: replying || undefined };
    if (file) { temp.image_url = localUrl; temp.fileName = file.name; temp.isImage = /^image\//.test(file.type); }
    if (typeof RP !== 'undefined') RP = null;
    clearComposer(fileInput);
    addPending(temp);
    const job = async () => {
      let path = '';
      try {
        const payload = { sender_id: authUser.id, receiver_id: toId, content };
        if (replying) payload.reply_to_id = replying;
        if (file) {
          const uploadFile = await optimizeChatImage(file);
          if (uploadFile.size > ATTACHMENT_MAX_BYTES) throw new Error('Maximum file size is 20 MB after image optimization.');
          const safeName = uploadFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-90) || 'attachment';
          path = authUser.id + '/' + toId + '/' + Date.now() + '-' + safeName;
          const upload = await db.storage.from('message-files').upload(path, uploadFile, { upsert: false, contentType: uploadFile.type || 'application/octet-stream' });
          if (upload.error) throw upload.error;
          payload.image_path = path;
        }
        const row = await insertMessage(payload);
        confirmPending(temp, row, localUrl);
        if (path && localUrl) replaceLocalAttachment(path, localUrl, toId);
      } catch (e) {
        if (path) db.storage.from('message-files').remove([path]).catch(() => {});
        dropPending(temp);
        if (localUrl) { URL.revokeObjectURL(localUrl); localAttachmentUrls.delete(localUrl); }
        restoreDraft(toId, content, file);
        say('Not sent: ' + attachmentError(e) + (file ? ' The file was kept in the composer.' : ''));
      }
    };
    if (file) fileQueue = fileQueue.then(job); else textQueue = textQueue.then(job);
  }
  async function forwardMessage(toId) {
    const source = S.msgs.find(m => m.id === FW), target = S.users.find(u => u.id === toId), my = cu();
    FW = null;
    if (!source || source.del || !target || (target.blocked || []).includes(authUser.id) || (my.blocked || []).includes(toId)) { say('Cannot forward here.'); return render(); }
    if (source.e2ee) { say('Encrypted messages cannot be forwarded.'); return render(); }
    try { if (localStorage.getItem('ab-e2ee-mode:' + toId) === 'on') { say('Forwarding directly into an E2EE chat is disabled.'); return render(); } } catch (_) {}
    R = { p: 'msgs', a: toId }; render(); say('Forwarding…');
    let path = '';
    try {
      const payload = { sender_id: authUser.id, receiver_id: toId, content: source.txt || '' };
      if (source.image_path) {
        const got = await db.storage.from('message-files').download(source.image_path);
        if (got.error) throw got.error;
        path = authUser.id + '/' + toId + '/' + Date.now() + '-' + source.image_path.split('/').pop().slice(-90);
        const up = await db.storage.from('message-files').upload(path, got.data, { upsert: false, contentType: got.data.type || 'application/octet-stream' });
        if (up.error) throw up.error;
        payload.image_path = path;
      }
      const row = await insertMessage(payload);
      if (!S.msgs.some(m => m.id === row.id)) { const m = messageToLocal(row); if (m.image_path) m.image_url = await signedUrl(m.image_path); S.msgs.push(m); }
      changeCounter++; refreshChat(true); say('Forwarded.');
    } catch (e) {
      if (path) db.storage.from('message-files').remove([path]).catch(() => {});
      say('Could not forward: ' + rlsText(e.message || String(e)));
    }
  }
  // Dedicated binary voice upload: audio stays in the private message-files bucket.
  window.addEventListener('pagehide', () => { localAttachmentUrls.forEach(url => URL.revokeObjectURL(url)); localAttachmentUrls.clear(); }, { once: true });
  window.appleBookSendVoice = async function (toId, blob, duration) {
    let encryptedMode = false; try { encryptedMode = localStorage.getItem('ab-e2ee-mode:' + toId) === 'on'; } catch (_) {}
    if (!authUser || !toId || !(blob instanceof Blob)) throw new Error('Chat session is unavailable.');
    const type = String(blob.type || 'audio/webm').split(';')[0].toLowerCase();
    const ext = ({'audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/aac':'aac','audio/mpeg':'mp3','audio/wav':'wav'})[type];
    if (!ext) throw new Error('This browser produced an unsupported audio format.');
    if (blob.size < 700 || blob.size > 8 * 1024 * 1024) throw new Error('Voice message must be between 0.7 KB and 8 MB.');
    const seconds = Math.max(1, Math.min(180, Number(duration) || 1));
    if (encryptedMode) {
      if (!window.ABESecureChat?.isUnlocked()) throw new Error('Unlock your E2EE identity before sending voice messages.');
      const sent = await window.ABESecureChat.sendAttachment(toId, blob, { name: 'voice-message.' + ext, mime: type, duration: seconds });
      if (sent?.id) window.ABPush?.notify(sent.id);
      await hydrate();
      return true;
    }
    const localUrl = URL.createObjectURL(blob);
    const content = 'Voice message · ' + seconds + 's';
    const temp = { id: tmpId(), from: authUser.id, to: toId, txt: content, t: Date.now(), read: false, pending: true, voice: true, duration: seconds, image_url: localUrl };
    addPending(temp);
    const path = authUser.id + '/' + toId + '/voice-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10) + '.' + ext;
    try {
      const up = await db.storage.from('message-files').upload(path, blob, { upsert:false, contentType:type, cacheControl:'3600' });
      if (up.error) throw up.error;
      const row = await insertMessage({ sender_id: authUser.id, receiver_id: toId, content, image_path: path });
      confirmPending(temp, row, localUrl);
      return true;
    } catch (error) {
      db.storage.from('message-files').remove([path]).catch(() => {});
      dropPending(temp); URL.revokeObjectURL(localUrl);
      throw new Error(rlsText(error.message || String(error)));
    }
  };
  async function setRankCloud(targetId) {
    const select = $('#rk' + targetId), requested = select ? select.value : '';
    const roleMap = { user: 'member', mod: 'moderator', admin: 'admin', head: 'deputy_ceo', ceo: 'ceo' }, dbRole = roleMap[requested];
    if (!authUser || !dbRole) { say('Could not determine the user or the new rank.'); return; }
    const { error } = await db.rpc('applebook_set_profile_role', { target_user_id: targetId, requested_role: dbRole });
    if (error) { console.error('Rank update failed:', error); say('Could not change rank: ' + error.message); return; }
    await hydrate(); say('Rank saved to Supabase.'); if (typeof ad === 'function') ad(); else render();
  }
  async function setRankDirect(targetId, dbRole) {
    const { error } = await db.rpc('applebook_set_profile_role', { target_user_id: targetId, requested_role: dbRole });
    if (error) { say('Could not change rank: ' + error.message); return; }
    await hydrate(); if (typeof ad === 'function') ad(); else render();
  }
  async function changePassword() {
    const password = ($('#np')?.value || '');
    if (typeof pwOk === 'function' && pwOk(password)) { say(pwOk(password)); return; }
    const { error } = await db.auth.updateUser({ password });
    if (error) { say('Could not change password: ' + error.message); return; }
    $('#np').value = ''; say('Password updated in Supabase Auth.');
  }
  async function unfriend(id) {
    const { error } = await db.from('friendships').delete()
      .or('and(requester_id.eq.' + authUser.id + ',recipient_id.eq.' + id + '),and(requester_id.eq.' + id + ',recipient_id.eq.' + authUser.id + ')');
    if (error) { say('Could not remove friendship: ' + error.message); return; }
    await hydrate();
  }
  async function staffState(targetId, state) {
    const { error } = await db.rpc('applebook_staff_set_account_state', { target_user_id: targetId, requested_state: state });
    if (error) { say('Could not change account state: ' + error.message); return; }
    await hydrate(); if (typeof ad === 'function') ad(); else render();
  }
  async function staffVerified(targetId, value) {
    const { error } = await db.rpc('applebook_staff_set_verified', { target_user_id: targetId, requested_value: !!value });
    if (error) { say('Could not change the badge: ' + error.message); return; }
    await hydrate(); if (typeof ad === 'function') ad(); else render();
  }
  async function callAdminFunction(action, targetId) {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError || !sessionData.session) { say('Session expired. Please sign in again.'); return null; }
    const { data, error } = await db.functions.invoke('applebook-admin', {
      body: { action, target_user_id: targetId || null }
    });
    if (error) { say('Server operation failed: ' + error.message + '. Check that the applebook-admin function is deployed.'); return null; }
    if (data && data.error) { say(data.error); return null; }
    return data;
  }
  async function deleteAccount(targetId, isSelf) {
    const result = await callAdminFunction('delete_user', targetId);
    if (!result) return;
    say(isSelf ? 'Account deleted.' : 'The user’s account was deleted.');
    if (isSelf) {
      await db.auth.signOut(); resetSession(); render();
    } else {
      await hydrate(); if (typeof ad === 'function') ad(); else render();
    }
  }
  async function resetUserPassword(targetId) {
    const result = await callAdminFunction('reset_password', targetId);
    if (!result || !result.action_link) return;
    try { await navigator.clipboard.writeText(result.action_link); } catch (_) {}
    window.prompt('Password recovery link (copy it and send it to the user):', result.action_link);
  }
  async function moderateContent(targetId, kind, action) {
    const { error } = await db.rpc('applebook_moderate_content', {
      target_content_id: String(targetId), target_kind: kind, requested_action: action
    });
    if (error) { say('Moderation failed: ' + error.message); return; }
    await hydrate(); if (typeof ad === 'function') ad(); else render();
  }
  async function broadcastAnnouncement() {
    const body = ($('#bc')?.value || '').trim();
    if (!body) { say('Enter the announcement text.'); return; }
    const { error } = await db.rpc('applebook_broadcast', { announcement_body: body });
    if (error) { say('Announcement was not sent: ' + error.message); return; }
    $('#bc').value = ''; say('Announcement sent.');
  }
  async function deleteMessage(messageId) {
    const { error } = await db.rpc('applebook_delete_message', { target_message_id: messageId });
    if (error) { say('Could not delete message: ' + error.message); return; }
    await hydrate(); if (typeof render === 'function') render();
  }
  async function toggleMessageReaction(messageId) {
    const { data, error } = await db.from('applebook_message_reactions').select('message_id').eq('message_id', messageId).eq('user_id', authUser.id).maybeSingle();
    if (error) { say(error.message); return; }
    const result = data
      ? await db.from('applebook_message_reactions').delete().eq('message_id', messageId).eq('user_id', authUser.id)
      : await db.from('applebook_message_reactions').insert({ message_id: messageId, user_id: authUser.id, reaction: '❤️' });
    if (result.error) { say(result.error.message); return; }
    await hydrate(); if (typeof render === 'function') render();
  }
  function sendNotice(to, txt, go, type) {
    if (!authUser) return;
    if (to === 'owner') to = (S.users.find(u => u.role === 'owner') || {}).id;
    if (!to || to === authUser.id || type === 'msg') return;
    db.from('applebook_notices').insert({ recipient_id: to, sender_id: authUser.id, txt: String(txt).slice(0, 200), go: String(go || '').slice(0, 80), type: String(type || '').slice(0, 20) })
      .then(({ error }) => { if (error) console.warn('Apple Book notice:', error.message); });
  }
  const localNote = window.note;
  window.note = function (to, txt, go, type) {
    if (to === me) return localNote.apply(this, arguments);
    sendNotice(to, txt, go, type);
  };
  async function sendReport(type, target) {
    const { error } = await db.from('applebook_reports').insert({ reporter_id: authUser.id, type, target: String(target) });
    if (error) { console.warn('Apple Book report:', error.message); say('Report was not delivered: ' + error.message); return; }
    say('Report sent to the moderators.');
    sendNotice('owner', 'New ' + type + ' report.', 'admin', 'report');
    scheduleHydrate(300);
  }
  async function closeReport(reportId) {
    const report = S.reports.find(r => r.id === reportId);
    if (report) report.done = 1;
    if (typeof ad === 'function') ad();
    const { error } = await db.from('applebook_reports').update({ done: true }).eq('id', reportId);
    if (error) say('Could not close the report: ' + error.message);
  }
  async function addFriend(id) {
    const { error } = await db.from('friendships').insert({ requester_id: authUser.id, recipient_id: id, status: 'pending' });
    if (error) { say(error.code === '23505' ? 'A request already exists.' : error.message); return; }
    say('Request sent.'); sendNotice(id, (cu()?.name || 'Someone') + ' sent you a friend request.', 'friends', 'friend'); await hydrate();
  }
  async function answerFriend(id, status) {
    const { error } = await db.from('friendships').update({ status }).eq('requester_id', id).eq('recipient_id', authUser.id).eq('status', 'pending');
    if (error) { say(error.message); return; }
    if (status === 'accepted') sendNotice(id, (cu()?.name || 'Someone') + ' accepted your friend request.', 'prof:' + authUser.id, 'friend');
    await hydrate();
  }
  async function searchPeopleRemote(term) {
    const q = String(term || '').trim().slice(0, 80);
    if (!authUser || !q) return;
    const pattern = '%' + q.replace(/[%,]/g, ' ').replace(/_/g, ' ') + '%';
    const fields = 'id,username,username_normalized,handle,bio,status,role,created_at,avatar_url,avatar_emoji,interest,app_data';
    const requests = await Promise.all([
      db.from('profiles').select(fields).ilike('username', pattern).limit(100),
      db.from('profiles').select(fields).ilike('username_normalized', pattern).limit(100),
      db.from('profiles').select(fields).ilike('handle', pattern).limit(100),
      db.from('profiles').select(fields).filter('app_data->>displayName', 'ilike', pattern).limit(100)
    ]);
    const failed = requests.find(r => r.error);
    if (failed) { say('Cloud user search failed: ' + failed.error.message); return; }
    const found = new Map();
    requests.forEach(r => (r.data || []).forEach(row => found.set(row.id, profileToUser(row))));
    found.forEach(user => {
      const i = (S.users || []).findIndex(x => x.id === user.id);
      if (i >= 0) S.users[i] = { ...S.users[i], ...user };
      else S.users.push(user);
    });
    window.ABInvalidateProfileCache?.();
    if (R && R.p === 'search' && String(R.a || '').trim() === q && typeof render === 'function') render();
  }
  const originalA = window.A;
  window.A = function (action, x, y) {
    if (!authUser && action !== 'go' && action !== 'login' && action !== 'reg') return;
    if (action === 'login') return cloudLogin();
    if (action === 'reg') return cloudRegister();
    if (action === 'go' && x === 'search') { const result = originalA.apply(this, arguments); searchPeopleRemote(y).catch(e => say('Search error: ' + (e.message || e))); return result; }
    if (action === 'out') {
      (async () => {
        try { await window.ABPush?.signOutCleanup?.(); }
        catch (pushError) { say(pushError.message || 'Browser notification cleanup failed.'); }
        window.ABESecureChat?.lock();
        try { await window.appleBookCloudFlush(); } catch (_) {}
        // 'local' signs out this device only; the account stays signed in on your other devices.
        const { error: signOutError } = await db.auth.signOut({ scope: 'local' });
        if (signOutError) { say('Could not sign out: ' + signOutError.message); return; }
        resetSession(); render();
      })();
      return;
    }
    if (action === 'send') return sendMessage(x);
    if (action === 'fwdto') return forwardMessage(x);
    if (action === 'rep') return sendReport(x, y);
    if (action === 'rdone' && reportsInCloud) return closeReport(x);
    if (action === 'mdelall') return deleteMessage(x);
    if (action === 'mrx') return toggleMessageReaction(x);
    if (action === 'delp') {
      const p = (S.posts || []).find(z => z.id === x);
      if (p && p.by !== authUser.id) return moderateContent(x, 'post', 'delete');
    }
    if (action === 'appr') return moderateContent(x, 'post', 'approve');
    if (action === 'delg') return moderateContent(x, 'group', 'delete');
    if (action === 'dele') return moderateContent(x, 'event', 'delete');
    if (action === 'bcast') return broadcastAnnouncement();
    if (action === 'setrank') return setRankCloud(x);
    if (action === 'modr') { const target = S.users.find(z => z.id === x); return setRankDirect(x, target && target.role === 'mod' ? 'member' : 'moderator'); }
    if (action === 'pw') return changePassword();
    if (action === 'unf') return unfriend(x);
    if (action === 'block') {
      const wasBlocked = !!(cu() && (cu().blocked || []).includes(x));
      const result = originalA.apply(this, arguments);
      if (!wasBlocked) {
        db.from('friendships').delete().or('and(requester_id.eq.' + authUser.id + ',recipient_id.eq.' + x + '),and(requester_id.eq.' + x + ',recipient_id.eq.' + authUser.id + ')')
          .then(({ error }) => { if (error) say('User blocked locally, but the friendship could not be removed: ' + error.message); return hydrate(); });
      }
      return result;
    }
    if (action === 'delme') {
      if (CF !== 'del') return originalA.apply(this, arguments);
      if (S.users.find(z => z.id === authUser.id)?.role === 'owner') { say('The owner cannot delete this account from the interface.'); return; }
      CF = null; return deleteAccount(authUser.id, true);
    }
    if (action === 'deluser') {
      if (CF !== 'd' + x) return originalA.apply(this, arguments);
      CF = null; return deleteAccount(x, false);
    }
    if (action === 'rpw') return resetUserPassword(x);
    if (action === 'wipe') { say('Full data wipe is disabled to avoid accidentally erasing the cloud database.'); return; }
    if (action === 'ban') return staffState(x, 'banned');
    if (action === 'susp') return staffState(x, 'suspended');
    if (action === 'unban') return staffState(x, 'ok');
    if (action === 'ver') { const u = S.users.find(z => z.id === x); return staffVerified(x, !(u && u.verified)); }
    if (action === 'addf') return addFriend(x);
    if (action === 'acc') return answerFriend(x, 'accepted');
    if (action === 'dec') return answerFriend(x, 'rejected');
    if (action === 'theme') {
      const result = originalA.apply(this, arguments);
      const theme = document.documentElement.getAttribute('data-theme') || 'light';
      const current = (S.users || []).find(z => z.id === authUser.id);
      if (current) current.theme = theme;
      persistSoon();
      window.appleBookCloudFlush().then(() => say('Theme saved.')).catch(e => say('Could not save theme: ' + (e.message || e)));
      return result;
    }
    if (action === 'go' && x === 'msgs' && y) { markRead(y); if (window.ABESecureChat?.isUnlocked()) { window.ABESecureChat.markRead(y).catch(e => console.warn('E2EE read receipt:', e)); scheduleHydrate(50); } }
    const result = originalA.apply(this, arguments);
    if (['saveset','banner','words','regtog','block','rmpic','mute'].includes(action)) {
      window.appleBookCloudFlush().then(() => {
        if (action === 'saveset') say('Profile saved to the cloud.');
      }).catch(e => say('Change was not saved to the cloud: ' + (e.message || e)));
    }
    return result;
  };
  window.doLogin = cloudLogin; window.doReg = cloudRegister;
  db.auth.onAuthStateChange((event, session) => {
    const nextUser = session?.user || null;
    if (nextUser) {
      // Token refreshes and tab focus repeat this event; only a different account reloads data.
      if (authUser?.id === nextUser.id) { authUser = nextUser; return; }
      if (authUser) resetSession();
      authUser = nextUser;
      setTimeout(start, 0);
    } else if (event === 'SIGNED_OUT' && authUser) { resetSession(); setTimeout(() => render(), 0); }
  });
  boot();
})();
