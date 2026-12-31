# Apple Book — v49 review

## Completed in this revision

- Rebuilt the snow-cap geometry around the measured dock dimensions and rounded upper corners. The snow profile reaches zero at the outermost pixels; the lower contour follows the dock's rounded edge so the cap does not create rectangular corner overhang.
- Updated the snow canvas when dock width, height or derived corner radius changes, including responsive layout changes.
- Refined snow shading and kept the cap drawing clipped to the exact measured dock width.
- Re-enabled browser zoom for accessibility.
- Bumped asset URLs and Service Worker cache version to v49.

## Existing project risks found during review

1. Static security audit still reports 108 legacy `innerHTML` assignments, 3 `insertAdjacentHTML` calls and 14 reflected URL property assignments. The runtime guard is useful defense-in-depth, but this is not proof that all DOM-XSS paths are eliminated.
2. The supplied `supabase/applebook-fix.sql` revokes execution from selected functions only; it does not implement a global public-schema function execution allowlist.
3. The SQL deliberately preserves policies on tables that already have policies. Existing policy predicates and grants must be reviewed in the actual Supabase project.
4. The archive does not include the historical timestamped migrations referenced by older notes. Only the supplied setup/repair SQL can be reviewed here.
5. No live Supabase migration, two-account authorization test, production Netlify deployment, real push delivery test, or physical mobile browser test was possible from this archive alone.

## What was not deleted

No active chat, profile, social, blog, Chronicle, E2EE, push, virtual-list or layout modules were removed. Existing features and stored data contracts were left intact.

## Recommended next work

- Run the deployment checklist against a backed-up staging Supabase project and inspect live table/function grants and RLS expressions.
- Add browser-based route and visual regression tests at 320px, 375px, tablet and desktop widths, including reduced-motion and keyboard-only operation.
- Incrementally migrate legacy HTML-string renderers to DOM construction with regression coverage before changing their behavior.
