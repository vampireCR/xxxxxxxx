# Apple Book v52 — Review

## Fixed

The previous `addSnow()` used `limit[i]` as the lower clamp for both positive and negative snow changes. `limit` is the decorative starting ridge profile, so after the first scoop the snow could not be removed below that profile. This made repeated collection stop prematurely.

The new lower bound is a very thin per-point icy base (`min(1.15px, profile * 0.08)`). The same profile remains available for the shape and initial depth, but it no longer blocks collection. The scoop threshold now matches the actual thin base.

Desktop pointer hover now brushes away loose snow in a short trail. This is separate from pointer-down/drag, which continues to roll the removed snow into a ball. Brush persistence is throttled to avoid writing localStorage on every pointer event.

## Validation

- JavaScript syntax checks: run via `npm run verify`.
- Security audit: run via `npm run verify`.
- Static build and build verification: run via `npm run verify`.
- E2EE primitive tests: run via `npm run verify`.
- Snow physics regression test: repeated collection, second snowball, thin base and snowfall replenishment.
- Real browser pointer/touch testing is still recommended on the target phone; no live production Supabase changes were made.
