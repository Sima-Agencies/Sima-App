> **Standalone release:** The complete independent application is in [`cpanel/`](cpanel/README.md). It uses native Sima email sign-in and private SQLite/file storage, with the business and administration interfaces preserved. This is the release intended for cPanel. The root and `public-profiles/` remain the legacy hosted source for migration reference. Deployment validation is still in progress; a GitHub push does not switch the live domain.
# Sima Business Hub

Set up your brand once. Automate the rest.

A business workspace for branded documents and daily work, with a separate client–Sima delivery space. Keep the Sima interface identity while applying each customer's own brand to their outputs.

## Included workflows

- Overview: saved-record activity charts, open quotes, invoice balances, upcoming business tasks and Sima projects awaiting client action.
- Create: invoice studio, quotations, receipts, flyers, social posts, posters, business cards, company profiles, CVs and business project workspaces.
- Invoice studio: customer/item details, reusable previous items, item duplication/reordering, three templates, colour/font/logo-placement controls, reusable default template, terms and payment details, exact decimal line rounding, discounts/tax, partial-payment records, PDF printing, duplication and voiding. Issued invoice content is locked on the server.
- Sharing: email/WhatsApp message preparation and customer-restricted invoice links. Links require sign-in, expire after seven days and can be revoked. Payment and delivery statuses are not inferred from opening another app.
- My Projects: separate business tasks and Sima delivery projects. Sima projects have project lead/team records, milestones/Gantt, conversations, internal staff notes, versioned proofs, client reviews, approved deliverables, scope-change requests and a separate record of Sima charges.
- Connect: creates a service-request project and conversation. Meeting dates need separate agreement.
- Assets: brand details, reusable photos, creations, approved Sima deliverables and labelled external Google Drive/OneDrive folder links.
- Shared business access: owner-managed grants to verified sign-in emails. Editor, viewer and Sima collaborator roles are checked on the server. Sima access covers all delivery projects in that business but excludes the client's sales records. Task owner names are independent from account access.
- Luleka Farming demo: select from the workspace switcher or open `/?workspace=demo`. Includes the supplied logo, sample customers, produce invoice/deposit, quote, farm tasks and a sample Sima brand-launch project. Each signed-in user's demo is stored separately from their real business data. External sharing is disabled in the demo.

## Access and persistence

Sites provides verified identity through its gateway. D1 stores per-business workspace records, access grants, invoice sharing records and AI rate limits. Legacy user-owned workspaces retain their existing keys; shared access resolves through an email grant rather than a self-selected role. Writes use a validated byte-limited payload and revision checks.

The existing deployment remains owner-private. A workspace grant does not grant permission to open the hosted Site; the owner must deliberately grant the person Site access as well. This release does not expand that hosting audience.

Invoice links are not public bearer links. The recipient signs in using the invoice's customer email, or holds business editor/viewer access. The Site access policy also applies. A restricted Site can prevent a customer opening the link; PDF sharing is available through the user's own messaging tools.

Internal notes are filtered out of client responses and preserved when business data is saved. Client approval captures the version, reviewer and time. Existing approved versions are retained when a new proof version is submitted.

## Development and checks

Use Node.js 24 and `npm ci`. Build with `npm run build`. Apply all SQL files in `drizzle/` to the local D1 instance; hosted migrations are applied during Sites publication. Run the local preview using `npm run dev -- --port 5178` and its loopback-only development sign-in.

- `npm run typecheck`
- `npm run test:unit`
- With local preview running: `npm run test:workspace`
- With local preview and migrations: `npm run test:collaboration`

The collaboration test inserts uniquely named disposable local fixtures and removes them in `finally`. It verifies role isolation, hidden internal notes, revision conflicts, locked issued invoices, partial payments, approvals, restricted links and revocation. Never run local fixture tests against a production database.

## External services and current boundaries

Email and WhatsApp sharing open a prepared message for the user to review and send. A transactional email provider, WhatsApp Business delivery, automated reminders and bank/payment verification are not connected. PDFs use the browser's Print / Save PDF facility. Charges under My account with Sima are manually recorded commercial references, not a payment processor or full accounting ledger.

Cloud folders are external shortcuts with the provider's permissions; files are not synced or copied. Sima proofs use file/review URLs. This release does not include arbitrary file uploads, cloud OAuth, accounting integrations or a multi-client staff workload report. Shared workspaces can be selected individually.

Advisory uses rules and checklists. Optional Gemini endpoints require `GEMINI_API_KEY` in the server secret store. Without it the UI explicitly reports that AI is not connected. Keys, local data and runtime state are excluded from source. No emails, WhatsApp messages, payments or collaborator invitations are sent as part of the demonstration.

## Deployment

The supported existing Site is published through the Sites workflow. GitHub stores source and runs checks; a push alone does not publish the app. Independent hosting needs an authenticated gateway/session implementation and D1. Do not trust identity headers from the public internet. The sanitised GitHub handoff omits the live Site identifier and all local records.

## Business readiness upgrade (26 October 2026)

Business Profile publishes an explicit whitelist of selected company information to the separate public-profiles service. Contacts and brand-kit downloads are optional. Publishing requires the workspace owner and explicit confirmation; private files, invoices and compliance records are excluded. Public feedback requires sign-in and consent, is limited to one review per account/business, and is labelled signed-in rather than verified purchase. Moderation retains records and audit reasons.

Assets includes a private PDF/image vault, reusable photos and email-signature generation. Compliance stores document records, review dates, notes and selected-file ZIP packs, with educational links to official portals. It does not issue documents, retrieve government records, verify current compliance or submit tenders. Website & domain stores service/renewal records; it does not change DNS or verify SSL.

The Sima Admin page uses a server-configured verified administrator email, not a selected workspace role. It provides actual seen-user counts, business summaries, requests, account suspension/restore, project-status overrides and review moderation with audit trails. It does not expose private compliance files.

Hosting needs D1 DB and private R2 BUCKET. Configure PROFILE_SERVICE_URL, matching secret PROFILE_PUBLISH_KEY in both sites, and SIMA_ADMIN_EMAIL on the private Hub. Keep credentials in runtime settings, never source. The public-profiles app has its own D1 database and public audience; the Hub remains private. Run scripts/verify-holistic.mjs with both local previews and test-only matching keys to check the cross-site workflow.

## Sima operations desk (27 October 2026)

`/admin` now shares the client Hub shell and Sima identity. It includes a paginated SMME directory, active-owner counts (30 days), user records, service requests and conversations, project proofs, brand/document/funding preparation checklists, aggregate sales balances, Sima charge balances, domain records, public DNS lookups, review moderation and audit records. Company registration outcomes are manual evidence reviews, requiring a registration number, source URL and note. DNS is queried through Google Public DNS; WHOIS/RDAP opens the registry/ICANN lookup. These do not establish domain ownership or CIPC compliance automatically.

The directory is paginated at 25 businesses. Global business, active and signed-in-user counts cover all stored workspaces; readiness/activity/billing summaries describe the displayed page. A real growth/impact metric would require period snapshots and reconciled outcomes; saved invoice activity is labelled accordingly. Demo businesses are excluded from totals.

Vault files stay private by default. Only the business owner can explicitly share a non-sensitive file with Sima; revocation is checked on each admin download. Files currently attached to compliance records are blocked even if a stale sharing policy exists. Sima can deliver non-sensitive PDF/image files to a business vault and add client-visible support records, visible under Assets > Documents. Internal records stay in administration. Administrators cannot download unshared compliance, tax, banking or identity files. The platform cannot infer sensitivity from arbitrary file contents, so owners must classify shared deliverables responsibly.

New local regression check: with the Hub preview running and a test admin configured, run `node --experimental-strip-types scripts/verify-admin.mjs`. Fixtures are local and removed afterward. Existing collaboration checks remain unchanged. Runtime audience and administrator identity are unchanged by this release.

## ESD / incubator grouping and presentations

Administration includes a read-only 8-SMME demonstration mode (`/admin?demo=1`). All sample businesses, financial figures, document indicators and programme associations are fictional and excluded from live storage/totals. Named NYDA, Innovator Trust, Siyakha and SEDFA scenarios do not claim partnerships or real beneficiaries. Demo file indicators are illustrative; no government documents are supplied or downloadable.

Live Groups & partners records cover client portfolios, incubators, ESD corporates, development agencies and programmes. An SMME may hold several relationships at once; each has a role and Active/Referred/Graduated/Paused stage. Parent programmes support organisational structure with cycle rejection. Group creation, edits and relationship changes are audited. Groups do not create partner login privileges or expand access to private files. Member preparation summaries describe available directory records; they are not official programme outcomes. A scoped partner portal and data-sharing agreements remain separate future work.
