# Apple Book v52 — Snow collection hotfix

- Fixed the snow profile clamp: the decorative ridge profile is no longer used as a hard minimum depth. Snow can now be collected down to a thin icy base.
- Kept a small per-point base (`MIN_SNOW`) so the ridge never looks cut through to a hard empty edge.
- Improved pointer-drag collection so the held snowball continues growing while crossing fresh snow, including down to the new base threshold.
- Added gentle mouse-hover brushing: moving the cursor over the snow surface visibly removes a small trail of loose snow without requiring a click. Click-and-drag remains the snowball-rolling interaction.
- Added throttled persistence for hover-brushed snow and small snow crumbs for tactile feedback.
- Bumped static asset query versions and Service Worker cache to v52 to prevent stale v51 snow code from being served.
- No chat, account, Supabase, E2EE, or message data formats were changed.
