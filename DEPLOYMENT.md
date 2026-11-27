# Deployment

org-editor is a static single-page application. Files are stored in the browser
under `localStorage`; there is no backend, account system or multi-device sync.

This document covers the production build, the container image, static hosting,
PWA behavior and the security defaults.

## Requirements

- Node.js 22 and npm 10 or newer.
- Docker 24 or newer for the container image. CI builds the image and
  smoke-tests it; the commands below build and run it locally.
- HTTPS in production. The service worker and installable PWA require a secure
  context.

## Build and verify

```bash
npm ci
npm run quality
npm run build
npm run test:org
npm run test:e2e
```

The build output is `dist/`. It is a static tree with no runtime server
dependency.

## Container

```bash
docker build -t org-editor .
docker run --rm -p 8080:8080 org-editor
```

Open `http://localhost:8080`.

The image uses a multi-stage build: Node.js builds the app, nginx serves the
result on unprivileged port 8080. The health endpoint is:

```bash
curl -fsS http://localhost:8080/healthz
```

`docker compose up --build` runs the same service with a health check.

## Static hosting

Deploy the contents of `dist/` to any static host, including Netlify, Vercel,
Cloudflare Pages, GitHub Pages or an object store behind a CDN.

- Build command: `npm run build`
- Output directory: `dist`
- SPA fallback: rewrite unknown paths to `index.html`. The app does not use a
  client-side path router, but the fallback keeps deep links safe.
- Serve `sw.js` and `manifest.webmanifest` with revalidation and without a long
  cache. The nginx configuration sets `expires -1` for both.
- Serve hashed assets under `assets/` with a long cache. The nginx configuration
  sets one year.

When the app is hosted under a subpath, update the Vite base if needed and keep
the manifest and service worker at the same base. The current configuration uses
a relative base.

## PWA and offline behavior

- `public/manifest.webmanifest` declares the app name, theme color and icons.
- `public/sw.js` caches the app shell during install. Navigations are
  network-first; hashed assets are cache-first; the manifest is network-first.
- The service worker registers in production builds only. Development builds do
  not register it, so Vite hot reload is unaffected.
- The cache name is `org-editor-v1`. Bump it when the cached shell changes in a
  way that must invalidate old clients. The HTML is network-first, so normal
  updates reach users on the next online load.
- Files themselves are not part of the service worker cache. They live in
  `localStorage` and are independent of the network.

## Security defaults

The nginx configuration sets:

- `Content-Security-Policy` with scripts restricted to the app origin. Raw HTML
  escape hatches in Org documents cannot execute inline scripts.
- `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`,
  `X-Frame-Options` and `Cross-Origin-Opener-Policy`.
- No server tokens.
- TLS is expected at the reverse proxy or hosting platform. Terminate TLS there
  and keep the security headers from this configuration or the platform.

The app shell has no analytics, telemetry, remote fonts or third-party runtime
requests. Diagrams render locally. User documents can still reference remote
images, which the CSP allows.

## CI

`.github/workflows/ci.yml` runs:

1. Typecheck and complexity check with `npm run quality`.
2. Production build.
3. Parser regression cases.
4. Playwright end-to-end tests in Chromium.
5. Docker image build and a container smoke test against `/healthz` and the app
   HTML.

The Docker job is the authoritative check for the image and nginx
configuration.

## GitHub Pages

The repository includes `.github/workflows/pages.yml`. It runs after the CI
workflow succeeds on `main`, builds the site with the same quality, parser and
build checks, and deploys with the official Pages actions. The site URL is
<https://lobovit.github.io/org-editor/>.

### One-time setup

1. Open Settings > Pages in the repository.
2. Set Build and deployment > Source to GitHub Actions.
3. Confirm the repository is public or the plan includes GitHub Pages.

### Publish from main

Commit the changes, then run:

```bash
make publish
```

The target requires a clean `main` branch that is not behind `origin/main`. It
runs quality, parser and build checks, then pushes `main`. CI runs next, and the
Pages workflow deploys only after CI succeeds.

If there are no new commits, the target stops. Redeploy the current commit with
Actions > Pages > Run workflow.

### GitHub Pages limitations

- Pages does not support custom HTTP response headers. The nginx CSP,
  `X-Frame-Options` and cache rules do not apply, and Pages does not send HSTS.
  Use the container deployment or a host that supports headers when those
  controls are required.
- Pages does not provide SPA fallback. The app currently uses no path router, so
  this does not affect it. Add a `404.html` or hash routing before adding paths.
- The build uses a relative base. The manifest, service worker scope and offline
  shell were verified under the `/org-editor/` project path.
- Pages caching is not configurable. Service worker updates may lag; bump the
  cache version in `public/sw.js` when needed.
- Workspace data is stored per origin in `localStorage`. The Pages site and a
  container or custom domain do not share data.

## Data and SaaS scope

A static deployment is production ready for a local-first editor. It is not a
multi-user SaaS backend.

- No accounts, authentication, sharing, server storage or multi-device sync.
- Clearing browser storage removes the workspace. Users should use the Org or
  HTML export for backups.
- There is no server-side data to back up. If accounts or sync are required, add
  a backend and keep the current local-first behavior as the offline path.

## Production checklist

- Build and test the exact commit you deploy.
- Terminate TLS and redirect HTTP to HTTPS.
- Confirm `manifest.webmanifest`, `sw.js`, icons and `assets/*` return 200.
- Confirm `/healthz` returns 200 from the container or platform.
- Check the CSP in the browser console after loading a document with diagrams.
- Decide on a cache policy for `sw.js` before changing the service worker.
- Add monitoring for the health endpoint and for client error reporting if the
  hosting platform provides it.
