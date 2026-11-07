# Connected workspace structure — 7 November 2026

This is a presentation reorganisation of the existing application, not a rewrite. No database tables, records, permission rules or API routes are replaced. The complete supplied expansion review is retained in `product-restructuring-review-20261107.md` as the phased product brief; this release implements the structural phase and does not claim its future integrations or modules are complete.

## Every existing view remains accessible

| Existing view / function | New entrance | Preserved behaviour |
| --- | --- | --- |
| home | Home | Financial summaries, tasks, graphs, SIMA updates, services and readiness board |
| performance | Home → Analysis & performance | Recorded finance, pipeline and delivery graphs |
| finance | Manage → Finance & accounting | Summary, records, pricing and document shortcuts |
| crm | Manage → Customers & sales | Contacts, CRM, lead forms, pipeline and follow-ups |
| projects | Manage → Projects & timeline | List, Board, Gantt, people and deliverables; SIMA projects through SIMA Desk |
| tasks | Manage → Tasks | Cross-project task dashboard, priorities, assignments and quick creation |
| operations | Manage → Team & operations | People, HR records, meetings and operating records |
| create | Global Create / Build → Create studio | All existing design/document tools; invoice studio, quotes, receipts, customer forms and project creation |
| assets | Build → Files & assets | Brand kit, uploads, documents, creations, photos, signatures, digital services, secure vault and cloud links |
| brand | Build → Brand kit & design | Existing creative and brand shortcuts |
| website | Build → Web & domain | Hosting CTA, renewal records, website support tickets and digital services |
| compliance | Protect | Existing compliance evidence, preparation scores, tender packs and import fallback |
| growth | Grow → Opportunities & support | Organisation directory, saved application records, marketplace links and support |
| advisory | Grow → Business advisory | Existing check-up, plans, goals and completion controls |
| profile | My Business → Business identity & profile | Identity, logo, cover, public profile, sharing and profile links |
| connections | My Business → Connected apps & imports | Authorised-provider requests, statuses and manual import fallback |
| automations | My Business → Automatic reminders | Existing internal rules and history; no new unattended delivery claimed |
| desk / connect | Global SIMA Desk | Existing service-request form, collaboration, approvals, messages and handovers |
| search | Header Search | Permission-scoped record/tool search |
| notifications | Header Notifications | Existing business signals and source links |
| settings / workspace access | Sidebar account / existing workspace controls | Same settings, export, invitations, access and workspace switch |
| admin | Existing Sima Admin link | Administrator application and all existing administration tools unchanged |

## Resolving overlap

- Home answers what needs attention. Manage contains the working records and operations.
- My Business is the sole identity/profile destination; daily operations are labelled Team & operations.
- Grow is exclusively opportunities and support. Connected apps are under My Business. Protect names compliance explicitly.
- Create starts a new output; Files & assets retrieves existing work. Both are reachable through Build without duplicating file storage.
- Quotations/invoices/receipts opened through the existing creation component retain Manage breadcrumbs.

## Navigation and compatibility

Six primary areas, expandable desktop groups, permanent Create/SIMA Desk and five-item mobile bottom navigation (Home, Manage, Create, Grow, Profile). The header menu opens all six areas; Protect remains in the menu and Home readiness action. Existing view keys remain supported in `?view=` links. Navigation preserves `workspace`, updates browser history and restores Back/Forward. `?tab=` supports document and asset entry points. No new private data is exposed in the public demo.

## Remaining product phases

Advanced marketing publishing, marketplace moderation, statutory submissions, live banking/CIPC connections, mailbox OAuth, advanced HR/payroll and additional financial modules remain subject to provider configuration and subsequent implementation. Existing connected quote → project → invoice behaviour is retained; no fabricated live integrations or claims of full future-feature completion.
