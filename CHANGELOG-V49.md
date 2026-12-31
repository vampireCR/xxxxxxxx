# v49 — rounded snow cap and accessibility polish

- Reworked the snow cap to follow the navigation dock's rounded upper corners. Snow tapers to zero at both ends and its lower edge follows the dock corner curve, preventing rectangular spill beyond rounded edges.
- Snow geometry now responds to dock width, height and corner radius changes; the canvas backing size is updated only when its measured geometry changes.
- Improved the snow surface gradient and reduced decorative shading so the cap reads as soft, clean snow rather than a flat white strip.
- Restored browser pinch-zoom by removing the viewport settings that disabled user scaling.
- Bumped local asset cache keys and the Service Worker shell cache to v49.

## Validation boundary

Node syntax checks, static security checks, build-reference checks and the E2EE primitive round-trip test are run for this release. Live Supabase authorization, production hosting headers, push delivery, and physical-device browser/FPS checks still require the deployed environment.

### SQL hotfix — generated `username_normalized` column
- Removed `username_normalized` from both profile INSERT statements (new-user trigger and legacy-account backfill); PostgreSQL computes generated values itself.
- Declared the column as `GENERATED ALWAYS AS (lower(username)) STORED` for fresh installations and when the column is missing. Existing generated-column definitions are left untouched.
- Changed `abfix_new_user` to `CREATE OR REPLACE FUNCTION` so rerunning the setup script repairs an already-installed older trigger function instead of silently keeping the broken body.
