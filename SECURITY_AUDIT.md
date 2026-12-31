# DivDrops security review

Scope covers the local Express and React repositories, disposable MongoDB, cached public components and production builds. No active probing of deployed services. Production account integrity, provider settings, remote logs, backups and historical exposure remain unverified.

| Surface | Control and residual risk |
| --- | --- |
| GET /, /healthz, /readyz | Minimal JSON. Process status and connection state only. No credentials or stack traces. |
| GET /ui/all | Public metadata projection. Optional numeric pagination. No source in list. Unpaginated compatibility path remains. |
| GET /ui/:id | ObjectId format validation, public field projection. Explicit track=true increments a counter. All current components are public. Session deduplication is client-side and counts are unsuitable for billing. |
| POST /admin/login | String credentials, bounded input, generic invalid credentials message, bcrypt and 10 requests per minute per IP. Existing account timing can differ. |
| POST /admin/register | Bearer administrator required. Minimum 12 characters and maximum 72 UTF-8 bytes. New hashes cost 12. Unique exact-email index and 409 for duplicates. Case variants remain distinct for compatibility. |
| GET /admin/all, POST /admin/add, PUT /admin/update/:id, DELETE /admin/delete/:id | HS256 JWT with one-hour issuance, strict bearer scheme and current Admin lookup. All administrators manage the full library. No per-owner boundary exists. Object IDs validated, request fields allowlisted and update validators enabled. Duplicate component titles are permitted. |

## Controls and limitations

- No arbitrary query objects are passed to login. UI writes accept strings only and exclude counters, identifiers and database operators. JSON payloads are limited to 512 KiB. Public fields must stay separate from any future paid or private content.
- The API sets nosniff and no-store by default. Only the public metadata list opts into brief caching. CORS uses exact origins. It is a browser read policy, not an authentication mechanism. The global quota is 180 requests per IP per minute per process, excluding health checks and CORS preflight. Shared limits and verified reverse proxy configuration are required before scaling.
- The signing secret has a 32-byte startup minimum. Generate random credentials and separate environments. The browser clears legacy persistent credentials, uses sessionStorage and supports sign-out. Script access remains possible in a compromised application origin. Sign-out clears the local session only. Consider short server-managed sessions, HttpOnly cookies with CSRF controls and MFA. See [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- Titles and descriptions use React text rendering. The highlighter uses Prism-generated markup. Component code runs only in a script-only opaque sandbox with restrictive preview CSP. Status messages are checked against the frame and allowed values. Keep submissions curated. A guest can navigate itself or consume CPU. External assets may differ. ZIP contents become executable outside the sandbox. Review source before opening. Vercel headers limit embedding, permissions, forms and object loading. Parent script CSP remains limited because srcdoc inherits policy.
- No new production secrets are included. The Vite API URL is public by design. Server configuration is read only on startup. Reject credential-bearing frontend URLs. Environment variants and private key files are ignored. Existing repository history and deployed systems cannot be certified secret-free by a local scan.

## Dependency review

npm audit across both lockfiles initially returned 68 frontend findings (10 low, 14 moderate, 39 high, 5 critical) and 9 backend findings (4 moderate, 2 high, 3 critical). Removed unused react-scripts and react-syntax-highlighter. Updated packages within declared ranges. Follow-up reports returned zero findings in each application. Counts include transitive packages and do not establish exploitability. QA-only tooling installed separately is outside these two lockfiles. ESLint 9 emitted an end-of-support warning. Schedule its major upgrade separately.