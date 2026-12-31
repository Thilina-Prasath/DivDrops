# DivDrops release gate

No deployment is authorized. These steps are for a future approved release. Use the existing projects. Keep automatic deploys disabled during review.

## Prepare the database

1. Audit every existing administrator and review stored snippets given the historical public registration route. Reconcile duplicate administrator email addresses with their owners. Verify a unique email index can be created. The server awaits Admin.init on startup. If auto-indexing is disabled, have the database owner provision and verify this index separately. Do not delete records as a migration shortcut.
2. Verify existing administrators can sign in on staging. Passwords longer than 72 UTF-8 bytes now require a secure reset. Keep a verified recovery administrator. Rotate the signing secret to revoke earlier sessions. Use an independent high-entropy value of at least 32 random bytes per environment.
3. Use a dedicated MongoDB database user scoped to the application database. Require TLS, restrict network access to approved service egress and store connection details only in Render secrets. Keep staging credentials distinct. Do not copy production credentials or private account records to tests.

## Backup and rollback

Before release, record both current deployment IDs, lockfiles, configuration versions and the database recovery timestamp. Take an encrypted managed snapshot and verify completion. If snapshots are unavailable, use a consistent authenticated mongodump during a write freeze, with credentials in a restricted configuration file. Restrict and encrypt the archive, record its checksum and retention date. Restore into a separate isolated database first. Check indexes, administrator access, record counts, representative source content and views. Do not proceed until a restore rehearsal succeeds.

For incidents, pause writes and view tracking, capture a fresh recovery snapshot, roll back to the last reviewed secure Render build and matching Vercel deployment. Never restore vulnerable public write routes or retired secrets. Prefer retaining the current database for code-only regressions. For corruption, restore into a new database, reconcile post-snapshot writes, validate it and obtain database owner approval before switching the connection secret. Keep the original intact. Recheck readiness, authentication, source and views before resuming traffic.

## Render

Use the backend repository root. Review render.yaml as a template against the existing service. Node 24, npm ci, npm start, platform PORT, NODE_ENV=production. Set MONGO_URI and JWT_SECRET privately. Set ALLOWED_ORIGINS to https://divdrops.vercel.app without a trailing slash. Add exact approved HTTPS origins only. Configure TRUST_PROXY_HOPS only after verifying the trusted ingress path and client address handling. Confirm separate client quotas in staging. Without proxy configuration visitors might share one quota. Use /readyz for [Render health checks](https://render.com/docs/health-checks). /healthz checks the process. Readiness reflects Mongoose connection state.

## Vercel

Use the frontend repository root with Node 24, npm ci, npm run build and dist. Set VITE_API_URL to https://tiktok-website-backend.onrender.com for production. Use a separate HTTPS API for staging. The API origin is public. No other VITE variables are needed. Keep the SPA rewrite and headers in [vercel.json](https://vercel.com/docs/project-configuration/vercel-json). Never promote the loopback Lighthouse build. Build from a clean checkout.

## Approval checklist

- [ ] Administrator and source review complete, duplicate emails resolved, unique index verified.
- [ ] Independent staging credentials, TLS, restore rehearsal and rollback targets confirmed.
- [ ] Verify hosted proxy quotas, allowed preflight, denied untrusted origins, readiness and actual response headers.
- [ ] Smoke test staging login, sign-out, all public routes and downloads on real mobile and desktop devices.
- [ ] Review dependency reports and screenshots. Confirm no debug logs or secrets in deployment artifacts.
- [ ] Obtain explicit approval for both deployments and any production database index changes.
- [ ] After authorized release verify health, direct detail refresh, robots, sitemap and static assets. Avoid synthetic tracked views on production. Monitor errors, authorization failures and readiness without logging tokens or request bodies.