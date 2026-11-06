# Business Home expansion — preservation map

Existing source is retained. No routes, tables, authentication handlers, integrations or tools removed. Private businessDetails is optional on existing workspace JSON; old records load unchanged. Existing brand remains the canonical identity used by document generators. Issued invoice snapshots remain locked. Public profile uses its existing explicit whitelist and approval.

| Existing area | New home | Preservation |
|---|---|---|
| Overview, activity graph, financial totals, recent creations | Home | Existing dashboard retained |
| Invoice Studio, quotations, receipts, customers | Finance | Links to existing editors and calculations |
| Creative studio, signature, media and brand kit | Brand | Existing tools retained |
| WebsiteDesk, services and renewals | Web | Existing view retained |
| Projects, Gantt, team records | Operations | Existing project tools retained |
| MyTasksDashboard, AI task suggestions | Persistent Tasks | Existing assignment and status logic retained |
| ComplianceDesk, tender ZIP | Compliance | Existing records and downloads retained |
| Advisory, business connections | Connect and Integrations | Existing tools retained |
| AssetLibrary, VaultPanel, cloud links, approved assets | Assets | Existing private access controls retained |
| ClientProjects, collaboration, briefs | SIMA Desk | Existing role-checked actions retained |
| ProfileEditor, reviews, public profile | Profile | Publishing remains separate from private record |
| Admin directory, groups, records, domain checks, audit | Sima Admin | Unchanged |
| Authentication, invoice shares, public demo | Existing routes | Unchanged |

## Existing route inventory
- app/admin/page.tsx
- app/api/admin/business/route.ts
- app/api/admin/connections/route.ts
- app/api/admin/domain/route.ts
- app/api/admin/files/route.ts
- app/api/admin/groups/route.ts
- app/api/admin/route.ts
- app/api/ai/chat/route.ts
- app/api/ai/task-assistant/route.ts
- app/api/auth/logout/route.ts
- app/api/auth/request/route.ts
- app/api/auth/verify/route.ts
- app/api/business-access/route.ts
- app/api/collaboration/route.ts
- app/api/connections/route.ts
- app/api/health/route.ts
- app/api/invoice-share/route.ts
- app/api/logo/[slug]/route.ts
- app/api/profile/route.ts
- app/api/records/route.ts
- app/api/reviews/route.ts
- app/api/tender-pack/route.ts
- app/api/vault/route.ts
- app/api/vault/[id]/route.ts
- app/api/workspace/route.ts
- app/demo/page.tsx
- app/invoice/[token]/page.tsx
- app/login/page.tsx
- app/logout/page.tsx
- app/p/[slug]/page.tsx
- app/page.tsx

## Still to implement and verify
Expanded finance records; source-linked task metadata; automation scheduler and audit; unified notifications; expanded asset version metadata; opportunity applications; onboarding; OAuth mailbox connectors; provider agreements; expanded AI context. These are not represented as live integrations. Hosting remains blocked on native SQLite compatibility. Do not cut over DNS until staging and authentication pass.

Implemented follow-up: opt-in internal automation rules on workspace saves and manual checks; source-linked reminder tasks with duplicate prevention; derived in-app alerts. Background scheduling, external delivery and immutable automation audit remain outstanding. Expansion is local and not published. Existing cPanel staging source/configuration unchanged in this turn. Current cPanel session recovered 29 October.

30 October: cPanel work deferred at user request. Added expense, purchase-order, credit-note supporting records, meetings, notes/procedures, suppliers and opportunity application tracking, with customer/project relationships. Home adds deferred setup guidance, stage, profile completion, meeting/deadline summaries, signals and automation status. Existing dashboard remains. Banking/mission/services/history populate new documents. Existing issued invoice snapshots preserved. New features remain local pending visual and deployment verification.

5 November 2026 — Client service intake and approved structured imports
- New administrator-only /api/admin/intake creates a separate business workspace, owner access for the client email, SIMA project access, a service conversation and a shareable workspace link. It sends no email and changes no existing client workspace.
- Admin SMME directory includes Add SIMA client for logo, domain, website, design, marketing, advisory or other services.
- Integrations includes preview/approval for company/tax JSON and other-income CSV. Providers are not falsely marked connected; same-file income duplicates are skipped. Cross-file overlap requires user review. Original document extraction and live provider imports remain outstanding.
- Preserved client privacy on workspace PUT: internal SIMA messages remain in storage and are redacted from client save responses.
- Production build, TypeScript, unit checks and isolated standalone security tests passed, including admin-only intake, owner access, duplicate intake and unrelated-user isolation.
- No cPanel or DNS changes in this work. Full vision remains in progress.


Business functions follow-up — 5 November 2026
- Primary Create, CRM, Analysis & performance and Business Profile navigation added; Web renamed Web & Domain. All previous sections remain accessible.
- CRM reuses existing contacts and adds optional crmDeals workspace records: pipeline/list/contact/follow-up views, stages, values, source, notes, recorded activities, quotation/project links and source-linked tasks. Older workspace saves preserve CRM records.
- Performance uses saved income/expense, CRM, task, approval and document activity records. No invented web traffic or bank metrics.
- Connect provider directory links to Yowza, SEDFA, NYDA and Innovator Trust; explicit save to opportunity tracker, with no automatic applications. Official provider websites checked 5 November 2026.
- Web & Domain includes MSHosting portal and SIMA support links. API synchronisation requires authorised credentials; no provider integration falsely represented as connected.
- Unit and CRM relationship tests passed. Broader CRM capabilities such as mailbox sync, campaign sending, live enquiry capture and external reporting remain to implement.

- Business Profile cross-links to CRM enquiry recording, public profile link sharing, Assets and Connect. Sharing uses the existing explicitly published URL.


Shared category boards and public parity — 5 November 2026
- Every sidebar category renders CategoryBoard before its tools; existing actions and child tools retained.
- PublicHubPreview now renders the same Hub component in explicit publicDemo mode. It creates only publicDemoWorkspace fictional data, sets viewer permissions and skips workspace/private vault/profile/connection reads. No private workspace is loaded for an anonymous visitor.
- Public actions requiring private storage, publishing, AI or account changes remain behind sign-in. Existing legacy public renderer retained for reference.
- Local browser checks visited all eleven primary pages and verified their matching top board, with no browser errors. TypeScript and existing unit checks passed.

