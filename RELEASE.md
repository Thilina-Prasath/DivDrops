# DivDrops release notes

Both repositories began clean. The baseline served a Vite shell with a generic title, broken favicon, icon cards, title-only filtering, no preview or footer, and a single large bundle. Public admin writes and registration, a JWT fallback, unrestricted CORS, arbitrary update fields and estimated visitor totals were the most urgent findings.

## Run locally

Use Node 24 and npm. In Tiktok_website_Backend run `npm ci`, set MONGO_URI to a development MongoDB database and JWT_SECRET to a strong random server-only secret. Run `npm start` (PORT defaults to 5000). Use an existing trusted development admin. Registration now requires an authenticated administrator. Run `node verify.cjs` for HTTP rejection checks without MongoDB.

In Tiktok_website_Frontend run `npm ci --legacy-peer-deps`. Override the existing remote API locally with VITE_API_URL=http://localhost:5000 in .env.local. Run `npm run dev`. Avoid pointing local development at production since opening details records views. Run `npm run lint`, `npm run build`, then `npm run preview`.

With Chrome installed, run `node catalog.mjs` against the intended public API to refresh static JPEGs, technology flags, ignored test cache and sitemap. Review images and removed IDs before release. Rebuild, then run `node verify.mjs` using the cached responses. No view tracking is requested during generation. New entries show a playground link until refreshed. Featured sorting gives priority to wallet, pencil and dispatch titles. Categories derive from titles unless specified. Most Viewed uses actual views. Latest is the default.

## Deployment checklist

1. Audit existing admin accounts and component content given historical public registration and writes. Rotate JWT_SECRET before release. Review backups and test successful authenticated operations on staging. Never expose server secrets via VITE variables.
2. Keep the existing Express host. Use npm ci and npm start with MONGO_URI and JWT_SECRET. ALLOWED_ORIGINS is a comma-separated list of exact frontend origins. Defaults include the DivDrops Vercel origin and local Vite ports. Configure TRUST_PROXY_HOPS only after verifying the hosting proxy chain, otherwise users may share an IP quota. Limits are in memory per process, 180 requests and 10 login attempts per minute per IP. Use shared limits before scaling.
3. Release frontend and API together. Configure Vercel with the frontend root, install using npm ci --legacy-peer-deps, build with npm run build and publish dist. Set VITE_API_URL to the HTTPS API origin without /api. Preserve vercel.json rewrites. Test direct /ui/:id refresh, static previews, robots and sitemap. Submit sitemap after release. SPA metadata updates require JS. Social crawlers may only see homepage tags and invalid URLs can return HTTP 200. Consider build-time detail prerendering next.
4. MongoDB changes are additive. Optional description and category, optional CSS and JS with empty defaults, and a createdAt index. Verify index creation if autoIndex is disabled. No data backfill. /ui/all supports optional page and limit up to 100 per page. Client filters all metadata and renders 12 cards at a time. Use server filters as inventory grows.

## Preview boundaries

The sandbox grants scripts only, with an opaque origin. CSP denies connections, nested frames and remote assets, limits images and fonts, and denies base URLs and form actions. Messages are restricted to the active window, opaque origin and two status strings. Scripts run during parsing before DOMContentLoaded. Run and Reset remount the frame. Switching tabs preserves it. No edited code is saved. Downloads contain current edits and preserve external references. Network fonts and icons can differ from the preview.

This is for curated snippets. CSP and sandbox do not guarantee zero network traffic, prevent all self-navigation, stop CPU loops or enforce resource quotas. The startup timeout is advisory. A guest can spoof its own status. The file assembler targets conventional style.css and script.js tags. Complex modules or malformed markup need review. Never enter real credentials or payment information. Keep public submissions disabled pending dedicated origin isolation and moderation. Existing admin tokens remain in localStorage. Consider HttpOnly sessions with CSRF protection.

## Inventory

Frontend changes cover index.html, package.json and lock, src/App.jsx, App.css, main.jsx, components/{Navbar,UICard,CodeBlock}.jsx, pages/{Homepage,UIDetailPage,AdminPage,Adminlogin}.jsx and services/api.js. Removed StatsBar.jsx. Added src/source.js, src/catalog.json, public/previews/*.jpg, public/robots.txt, public/sitemap.xml, catalog.mjs, verify.mjs, RELEASE.md and ROADMAP.md. fflate packages ZIPs and Prism highlights code. playwright-core and Prettier support QA and formatting.

Backend changes cover index.js, Controller/{AdminController,UIController}.js, Routes.js/{adminRoutes,uiRoutes}.js and models/UIModel.js. Added security.js and verify.cjs. No new backend packages.

## Measurements

Baseline initial JavaScript was 947.57 kB (331.50 kB gzip). The new entry and three preloaded modules total 291.35 kB (98.40 kB gzip). Excludes thumbnails and lazy chunks. No Lighthouse or real-user timing measurements. Browser tests use Chrome viewport emulation, intercepted data and locally served ZIP contents. They cannot establish real-device usability, full WCAG compliance, successful database writes or production reliability.