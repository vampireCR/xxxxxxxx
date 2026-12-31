# Apple Book v49 — deployment checklist

## 1. Supabase: backup and staging first

This archive contains one current setup/repair script: `supabase/applebook-fix.sql`. The historical timestamped migration files listed in older revisions are **not present in this archive**. Do not try to apply that old list from this ZIP, and do not assume this single repair script is equivalent to the missing migrations.

Before running the supplied SQL, back up the live project and test it on a staging Supabase project. Review the full script and compare its table definitions, triggers, grants, Storage policies and RLS rules with the live schema. The script enables RLS on the tables it handles and creates its own policies only when the table had no policies at the start of the script. Existing policies are deliberately preserved, so they must be inspected rather than assumed safe.

The supplied script revokes `PUBLIC`/`anon` execution from a selected set of functions; it does **not** implement a global public-schema function execution allowlist. It also does not establish that every existing table grant or policy predicate is correct. Inspect live table grants, function grants, RLS policy expressions, views and Storage bucket flags before production. Test with two separate accounts, including negative access cases (one account must not read or modify another account's private messages, files, profile settings or encrypted keys).

## 2. Netlify Web Push

Deploy the site using `netlify.toml` and deploy `netlify/functions/push-send.mjs`. Set these environment variables only in Netlify:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (for example `mailto:security@example.com`)
- `SITE_ORIGIN` (exact HTTPS origin, no trailing slash)

Set the matching public VAPID key in the `ab-vapid-public-key` meta element in `index.html`. Never place the private VAPID key or Supabase service-role key in the repository/client bundle. Test enable, disable, user switching, push delivery, expired endpoint cleanup, and rate limiting on supported browsers.

GitHub Pages cannot run the trusted push sender. Static hosting and Supabase may continue to serve the app, but real remote Web Push requires a serverless/edge sender.

## 3. Static hosting and headers

The root `_headers` and `netlify.toml` are for hosts that support response-header configuration; GitHub Pages does not apply them. Verify actual deployed headers in DevTools. The current policy retains legacy inline allowances and is not a nonce-only CSP. Do not claim the meta CSP can enforce `frame-ancestors`.

For a production deployment, prefer Netlify/Cloudflare Pages with edge filtering or a controlled reverse proxy. To expose only TCP 443, configure firewall/security-group rules on infrastructure you control; GitHub Pages ports are not configurable by this application.

## 4. Browser smoke test

- Desktop and narrow mobile widths (320 px and up), keyboard focus, tab navigation and reduced-motion setting.
- Record, cancel, preview and send voice; verify playback for standard and E2EE chats.
- Verify E2EE fingerprints out of band before sending; test recovery export/import on a second browser profile.
- Open long chat history, feed and Blogs and confirm virtualization preserves scroll and card actions.
- Test offline shell, reconnect, stale assets and Service Worker update from the previously deployed cache to v49.
- Check browser console for uncaught errors, denied requests and Supabase RLS failures.

## 5. Rollback

Keep the prior ZIP and a Supabase backup. If a migration causes a feature failure, stop further migrations and restore staging before production. Do not manually delete E2EE key bundles or ciphertext objects: user recovery depends on preserving the corresponding data.
