# AppleBook v63 — Social Platform Foundation

## Included in this candidate
- Added AppleBook+ feature hub integrated into the existing shell.
- Added expiring 24-hour stories with private `story-media` storage and friend-scoped read policy.
- Added per-user status, pinned chats, best-friend lists, and private bookmarks.
- Added polls with options and one-vote-per-poll schema.
- Added read-only achievement catalog and user award records.
- Added private wallet accounts/ledger and a server-side, balance-locked transfer RPC. Client-side balance mutation is revoked.
- Added participant-scoped call session/signaling tables as a WebRTC foundation.
- Added stateless AI Edge Function that only processes text explicitly submitted by the signed-in user; it does not query private chats or E2EE data.
- Added session-bound UI cleanup on sign-out/account switch and a v63 service-worker cache namespace.

## Important implementation boundaries
- This is a staging candidate, not a production deployment.
- The existing legacy application data model is not automatically migrated into the new feature tables.
- QR sharing currently exposes a copyable profile URL; a first-party QR renderer is still required for an in-app QR image.
- One-to-one calls have signaling schema only; the client-side SDP/ICE call lifecycle and a production TURN service must be configured before calling is enabled for users.
- Group calls require an SFU media service and are not implemented by P2P signaling tables.
- AI requires deploying `supabase/functions/applebook-ai` and setting `OPENAI_API_KEY`, `OPENAI_MODEL`, and `APPLEBOOK_AI_ORIGIN` secrets. It intentionally cannot access chat history automatically.
- Wallet starts at zero. A trusted server-side reward-awarding workflow and catalog UI must be configured before points are granted. Transfers are atomic and cannot mint points.
- Profile themes, story reactions/viewer UI, group moderation UI, and profile statistics dashboards are schema/product follow-ups, not claimed as complete in this candidate.

## Deployment
1. Deploy to a separate staging site and separate Supabase project.
2. Review and apply `supabase/migrations/20261231_v63_social_platform.sql` to staging only.
3. Deploy the AI Edge Function only after setting secrets; otherwise AI correctly reports that it is not configured.
4. Configure TURN credentials and implement/enable the call client before enabling call controls to end users.
5. Run `npm run verify` and execute `STAGING-TEST-PLAN-RU.md`.
6. Do not replace production v61/v62 until two-account/two-device tests pass.
