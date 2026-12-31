# v48 — winter dock polish and release verification

- Snow canvas layers now attach to the document root so transforms on the app body cannot offset the snow relative to the bottom navigation.
- The snow ridge uses the measured fractional dock width and is hard-clipped to the dock bounds; its fill has a cleaner highlight/shadow gradient and restrained grain.
- Turning snow off now stops the animation loop instead of waking it twice per second. The periodic persistence wake-up no longer restarts a disabled snow animation.
- Updated local asset query versions and Service Worker cache to v48 so deployed clients fetch the corrected files.
- Repaired the static security audit so it inspects the current `supabase/applebook-fix.sql` instead of referencing a timestamped migration file absent from this archive. The audit now reports the actual remaining RLS/function-grant limitations instead of silently claiming they are solved.
- Updated deployment/security notes to identify the SQL and migration files actually present in this archive.

## Validation boundary

Node syntax checks, static security checks, static build verification and the E2EE primitive round-trip test are run for this release. No live Supabase migration, real account authorization test, production deployment, or physical mobile browser test is claimed.
