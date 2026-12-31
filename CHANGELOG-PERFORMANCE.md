# Performance optimization pass

This pass targets the static browser app and Supabase client without changing the database schema or RLS policies.

- Added UUID-keyed in-memory profile lookup to avoid repeated linear scans of `S.users`.
- Added a per-peer message index reused between message-list and conversation renders; chat history is no longer re-filtered and sorted on every open.
- Added 50-row timestamp-cursor loading for older direct-message history when the chat scroll reaches the top. The initial recent-message hydration remains unchanged, and previously loaded messages remain in memory when switching chats.
- Deduplicated concurrent single-file Signed URL requests and reused the existing signed URL cache.
- Made the Realtime channel lifecycle idempotent for the current authenticated user.
- Bumped the service-worker shell cache to v61 and the cloud module URL to v64.
- Added `test:performance` regression checks and included them in `npm run verify`.

No SQL migrations, RLS policy changes, or public-bucket changes are included.


## v62 Smart Performance & Privacy

- Memoized feed filtering/sorting by post source, view mode, user, friends, blocks and profile visibility; invalidates when post data changes.
- Cached rendered comment markup per post and indexed posts by author for faster profile rendering and achievement checks.
- Added explicit profile/view cache invalidation hooks and clears those caches on sign-out/account switch.
- Namespaced Signed URL cache entries by authenticated user, prevents late signing requests from repopulating cache after account changes, and clears cached bearer URLs on sign-out.
- Filtered direct-message Realtime events by current sender/receiver, added bounded reconnect backoff for channel failures, and pauses the presence heartbeat while the page is hidden.
- Reduced virtual-list overscan on low-memory/low-core devices and skip `setItems` work when the exact array reference is unchanged.
- Added lazy/async avatar image decoding.
- No database schema, RLS policy, or bucket visibility changes.
