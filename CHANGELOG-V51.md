# Apple Book v51 — Winter Atelier

## Visual direction
- Kept Apple Book's burgundy / plum glass identity while introducing a more coherent winter-luxe finish.
- Refined the bottom navigation into a compact glass dock with a quieter active state, clearer icon rhythm, and safer small-screen sizing.
- Added a final additive visual layer for content cards, chat headers, message bubbles, composers, attachment previews, group/channel surfaces, admin panels, and form controls.
- Preserved existing routes, component names, navigation handlers, data structures, and application flows.

## Snow interaction and geometry
- Reworked snow-ledged target selection: the visible chat composer is used only while inside an actual chat; otherwise snow attaches to the visible bottom dock. Hidden composer elements can no longer steal the snow layer.
- Kept snow, snowballs, and snowmen within the measured width of the active ledge; fixed the previous full-viewport horizontal travel bounds for snowballs.
- Corrected snowman body/head placement so the body rests on the accumulated snow and the head stacks naturally.
- Refined snowman details (wool cap, garnet scarf, coal buttons, twig arms, eye highlights, blush, carrot nose and smile).
- Added more dimensional snowball shading, contour glints, packed-snow edge shading, and delicate six-armed falling flakes.
- Retained pointer interaction, drag-to-scoop, rolling, throwing, stacking, breaking, reduced-motion handling, low-power device limits, and local persistence.
- Preserved the existing snow storage key so accumulated snow and placed snowmen are not intentionally discarded.

## Deployment and cache
- Added `applebook-v51.css` to the source build and `dist` output.
- Bumped static asset query strings and the Service Worker shell cache to v51 so clients can receive the new visual layer.

## Compatibility safeguards
- No Supabase schema, RLS policy, edge function, E2EE primitive, encrypted message format, or user data migration was changed.
- Existing attachment handling and message rendering logic were preserved; this release changes their presentation only.
