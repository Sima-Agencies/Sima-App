# Sima Business Hub — standalone cPanel release

The full client and Sima administration application, with Sima email sign-in, private persistent storage and public business profiles. No hosted identity gateway is required. Root `/` and `/demo` are public; saved work requires a verified Sima account. `/admin` additionally requires the server-configured administrator email.

## Included

Overview, My Tasks, Advisory, Connect, Create, invoice design and calculations, quotations and receipts, flyers, social posts, business cards, company profiles, CVs, project workspaces, boards and Gantt, team assignment records, client–Sima conversations, proofs and approvals, approved asset handover, private document and image uploads, logo and cover uploads, asset categories, cloud-folder shortcuts, compliance records and tender packs, website/domain records, public profiles and feedback, and connection-pilot requests.

Administration retains the directory, users, accounts, requests, messages, shared-file delivery, records, readiness metrics, DNS lookup, moderation, audit records, multi-group relationships and the eight-business demonstration.

## Runtime

- Node.js 20.20.2 or newer. Install dependencies on the target Linux host so the SQLite driver matches the host.
- SQLite with WAL and transactional writes, in `SIMA_DATA_DIR`, outside the public document root.
- Private files also remain in `SIMA_DATA_DIR`. The server checks business access on each download.
- Configure `APP_ORIGIN` and `SIMA_ADMIN_EMAIL` in the server environment or a private `.env` file. Never commit `.env`, databases, uploads, migration snapshots or sessions.
- Email sign-in uses a one-time, 15-minute link with explicit confirmation. Session tokens are random, stored as hashes and delivered in Secure, HttpOnly, host-only cookies. Only verified email sessions can open saved work.
- cPanel sendmail is the default delivery path. Authenticated SMTP is supported through private environment variables. Verify delivery before launch.

## Build and cPanel setup

1. `npm ci` and `npm run build` in a compatible build environment, or build on the server if resources allow.
2. Upload source, `public`, `server`, `scripts`, `drizzle`, package files, configuration and the complete production `.next` output. Exclude `node_modules`, caches, local data and credentials.
3. Create a production Node.js application with startup file `server.cjs`. Its application root must be private and separate from its public document root.
4. Install production dependencies through cPanel. Start/restart the app. Schema migrations run at startup.
5. Check `/api/health`, public demo, email delivery, verified business access, administrator access, private-file permissions, profile publishing and feedback before changing production DNS.

## Migration and rollback

The owner-approved platform export is imported using `node scripts/import-platform.cjs /private/path/platform.json`. The script validates the table/column allowlist, imports in a transaction, records a snapshot hash, preserves existing user IDs and rewrites published profile links to `/p/…` on `APP_ORIGIN`. Verified sign-in emails reconnect to their existing user IDs. A duplicate legacy email requires administrator reconciliation instead of guessing an owner.

For first startup, a private `SIMA_DATA_DIR/platform-import.json` is imported automatically and renamed after completion. Never place that file in a public directory or repository. Take a database/files backup before importing into a populated deployment. Keep the original hosting available during validation, and retain the previous DNS record for rollback.

Public profiles and reviews now share this app’s database and native sessions. Do not leave an external profile-service secret or hosted sign-in URL in the production configuration.

## Checks

`npm run typecheck` and `npm test` run schema, money-calculation, task and demo checks. With a local production-mode server at 127.0.0.1:5184 and `SIMA_ADMIN_EMAIL=sima-admin@example.test`, run `npm run test:standalone`. It creates and removes disposable local fixtures to check anonymous access, identity spoofing, business isolation, administrator permissions, private files, categories, public profiles, feedback and session revocation. Never run fixture tests against production.

## External-service boundaries

The existing automation-pilot features remain requests and assisted workflows until provider approvals are obtained. CIPC, SARS, Yoco, banks and cloud OAuth are not live simply because the app is independently hosted. AI requires a configured Gemini key. Email/WhatsApp document sharing prepares messages for the user; payment records do not automatically verify bank settlement. These limitations are reflected in the interface.

## Operation

Back up the SQLite database using its backup API and back up the private files directory together. Keep backups private, test restores, monitor disk space and review server logs. Rotate SMTP/API credentials in the server environment, update dependencies through a tested release, and restart the cPanel app after a release. The source repository is a code backup, not a backup of customer records.
