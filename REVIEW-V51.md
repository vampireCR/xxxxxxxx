# Apple Book v51 — review and verification

## Scope
This release is an additive visual refinement and a targeted correction to the interactive snow geometry. Existing application logic, Supabase integration, authentication, messaging, attachment storage, E2EE, navigation, group/channel operations, admin permissions, and notification handlers remain in place.

## Static verification
- `node --check` passed for the modified snow module.
- Full project JavaScript syntax check is run by `npm run check`.
- Security audit is run by `npm run audit:security`.
- Static build is run by `npm run build`.
- Build output consistency is checked by `node scripts/verify-build.mjs`.
- E2EE primitive round-trip suite is run by `npm run test:crypto`.

## Important limitations
- A real browser/device visual pass and touch-interaction pass are still required; static checks cannot prove exact rendering across Safari/iOS/Android.
- Supabase live uploads, signed URL refresh, RLS, production notifications, and deployed E2EE flows were not exercised against the user's live backend in this environment.
- The uploaded reference video was inspected as a visual guide. The new snowman is an original interpretation, not a frame-for-frame copy.

## Deployment note
Deploy the full repository contents (including `applebook-v51.css`, updated `applebook-snow.js`, `index.html`, `scripts/build-site.mjs`, and `sw.js`). The Service Worker cache name changed to `applebook-shell-v51` to avoid serving the previous shell indefinitely.
