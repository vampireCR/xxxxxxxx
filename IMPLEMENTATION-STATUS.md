# Apple Book — implementation status (v49)

## v41 chat stability update

- Chat scroll resets and repeated same-route entrance animation have been corrected.
- Virtual-list anchor preservation now applies to element-scrolled chats as well as window-scrolled feeds/blog lists.
- The E2EE and browser-notification controls have been moved out of the composer into Me → Privacy & Security.


## Integrated in this source revision

- Existing E2EE mode is connected to the existing chat composer, message hydration, read receipts and Supabase Realtime. Text is stored as an encrypted envelope in `ab_e2ee_messages` without a plaintext fallback while E2EE is enabled.
- Photos, files and voice are supported as encrypted binary attachments. The app encrypts each attachment with a fresh AES-256-GCM content key, wraps that key for the conversation using the pairwise ECDH-derived key, and stores only ciphertext in the private `ab-e2ee-files` bucket. Audio is decrypted locally for playback. Legacy messages remain in their original storage format.
- P-256 ECDH identity setup, PBKDF2/AES-GCM local private-key wrapping, encrypted recovery JSON import/export, local peer fingerprint pins and identity-change blocking are implemented.
- Voice recording supports MediaRecorder codec negotiation, permission/error states, a visible recording timer, cancel, preview, size/duration limits, and media cleanup. E2EE conversations route voice through the encrypted attachment sender.
- Web Push browser registration and a Netlify server function are present. The function validates the authenticated sender and target message, constrains provider endpoints, rate-limits calls and sends content-free notifications. Service Worker push display/click handling is included.
- Virtual scrolling is integrated into direct-message history, the home feed and Blogs. The Blogs mode switch now remounts the list after changing its data set.
- The Telegram shell's CSS, icon registry, built-in layout catalogue and user layout data are separated from the primary `applebook-tg.js` file. The 120 KB optional user-layout catalogue is now loaded on demand only when the Layouts panel is opened; the main application IIFE remains coupled through shared legacy globals.
- The runtime HTML guard covers `innerHTML`, `outerHTML`, `insertAdjacentHTML`, template/ShadowRoot HTML and `Range.createContextualFragment`; it also guards reflected URL properties, Attr mutation APIs, `document.write`, iframe policy, URL filtering and event-handler filtering.
- JPEG/PNG/WebP chat uploads are decoded, resized to a maximum 1920px edge and WebP-compressed when useful. GIFs are preserved. Encrypted files have a 20 MB client-side cap and server-side bucket cap.
- The current archive supplies `supabase/applebook-fix.sql` as its single setup/repair script. It enables RLS for the tables it handles and revokes selected function executions from PUBLIC/anon. It does not include the historical migration sequence referenced by older notes, a global table-grant sweep, or a global public-function execution allowlist.
- The optional user-layout catalogue is included in build output but deliberately excluded from the initial Service Worker precache. Release cache version is maintained in `sw.js` and checked by `scripts/verify-build.mjs`.

## Boundaries to retain in mind

- This E2EE protocol is P-256 ECDH (not X25519), HKDF-SHA-256 and AES-256-GCM. It is 1:1 and does not include forward secrecy, Double Ratchet, groups, multi-device synchronization or key transparency. Fingerprints must be verified out of band. Old plaintext messages are not migrated.
- RLS and function grants are not globally hardened by the SQL included in this archive. The setup script only covers its listed tables and selected functions; existing policies on previously secured tables are preserved. Review the live Supabase schema, table grants, function grants and policy predicates before production.
- `applebook-tg.js` is smaller and has several large concerns extracted, but its remaining core IIFE is still coupled. Further extraction should be done against browser regression tests, not by splitting arbitrary source ranges.
- The sanitizer is a runtime mitigation. Legacy HTML string templates remain in source and are counted by `scripts/security-audit.mjs`; the project must continue converting templates to DOM construction and testing hostile input.
- Web Push needs a deployed Netlify function and real VAPID/Supabase environment values. GitHub Pages cannot execute the sender function.

## Supabase deployment boundary

The timestamped migrations listed in older revisions are not included in this archive. The current SQL supplied here is `supabase/applebook-fix.sql`; review it against the live schema and apply to a backed-up staging project first. See `SECURITY.md` and `DEPLOYMENT-SECURITY-CHECKLIST.md` for the limitations of this script. Do not assume it replaces the absent historical migrations.

## Checks performed for this archive

- JavaScript syntax checks for project modules and inline script blocks.
- Static security scan for dynamic-code execution patterns and service-role strings outside server files.
- Clean static-site build and local asset-reference/precache checks.
- Static review of the new policy-tightening migration and updated push lifecycle.

No live Supabase migration, production Netlify deployment, real Web Push delivery, physical iOS/Android device test, browser DOM-XSS corpus, formal penetration test, Lighthouse run or measured FPS benchmark was performed in this environment. The local Chromium headless smoke attempt did not complete, so it is not counted as a browser test.
