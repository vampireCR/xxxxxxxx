# Apple Book

Static browser application with Supabase-backed accounts/data, a Netlify Web Push function, and an optional winter visual layer.

## Requirements

- Node.js 20 or newer for the project checks and build script.
- A Supabase project configured for the app before cloud sign-in, persistence, encrypted messages or Storage features can work.
- Netlify (or a compatible trusted serverless host) for remote Web Push delivery. GitHub Pages cannot execute the included sender function.

## Local development

Run the full static checks and build:

```sh
npm run verify
```

Serve the generated site locally:

```sh
python3 -m http.server 8000 --directory dist
```

Then open `http://localhost:8000`. Some cloud functions require the deployed Supabase project and will not be fully testable with a local static server.

## Supabase

The current archive contains `supabase/applebook-fix.sql`. Review it against the live schema and apply it to a backed-up staging project first. Historical timestamped migration files mentioned in older changelogs are not included in this archive. The supplied SQL preserves existing policies on tables that already have policies and does not implement a global public-function execution allowlist. See `SECURITY.md` and `DEPLOYMENT-SECURITY-CHECKLIST.md` before production use.

## Deployment

The Netlify build command is `node scripts/build-site.mjs` and the publish directory is `dist`. Configure the server-only variables documented in `SECURITY.md` before enabling remote push delivery. Verify the actual response headers on the deployed host; GitHub Pages does not apply the supplied `_headers` file.

## Release notes

- `CHANGELOG-PERFORMANCE.md` — v61/v62 performance and privacy improvements.
- `CHANGELOG-V53.md` — latest pre-performance feature release notes.
- `SECURITY.md` and `DEPLOYMENT-SECURITY-CHECKLIST.md` — security and production deployment review.
