# Existing workspace refinement

This is an additive presentation and interaction refinement of the existing app. No record schemas, authentication routes, permission rules, financial calculations, private uploads, or database migrations are replaced.

## Existing route and feature map

| Surface | Route / view | Existing capabilities retained |
| --- | --- | --- |
| Entry and identity | /, /login, /signup | Native sessions, existing account flow, Google/ChatGPT identity integration |
| Real workspace | /business?view=... | Business-owned data, role checks, revision-aware persistence |
| Public demonstration | /demo?view=... | Fictional Luleka data and read-only action gates |
| Home | view=home | Priorities, cash trend with hover/focus/touch values, sales pipeline, active projects, readiness |
| Finance | view=finance; view=create financial tabs | Quotes, invoices, receipts, financial capture, products, stock, POS, bank review, tax preparation, expenses |
| Sales | view=crm | Deals, pipeline, contacts, enquiries, activity history, marketing, customer journey |
| Create | view=create; brand/assets/website views | Existing design and document editors, brand media, files, domain and service records |
| Operations | operations/tasks/projects views | Team, tasks, dependencies, timelines, signatures, email summaries, operating records |
| Grow | view=growth | Tenders, application preparation, support directory, market questions, saved opportunities |
| Identity and support | profile/desk/connect/connections views | Business profile, provider links, service requests, SIMA handovers and conversations |
| Admin | /admin | Overview, SMMEs, groups, requests, connection queue, files, readiness, accounts, users, domains, CRM and audit trail |
| Public responses | /enquiry/:token; /invoice/:token | Existing shareable enquiry and invoice routes |
| App APIs | /api/workspace, /api/vault, /api/finance/scan, /api/tender-pack, /api/tenders, /api/tenders/assist and existing admin/auth/collaboration APIs | Existing handlers and server authorization retained; tender AI receives additional owned evidence metadata |

## Prepared changes

- Shared Finance and Sales metric component, with common layout, icon position, typography and four muted tones. Home, admin and tender metric containers follow the same spacing and shape.
- Ready to Create uses the requested #d6fa28, which is lime green. Purple, lilac, DM Sans and Manrope remain the visual foundation.
- Compact category boards, readable shared controls, responsive action rows, focus states, reduced-motion support and matching dark surfaces.
- Sales quick lead choices: manual person and need; existing quotation; or sharing the current enquiry form. Existing advanced deal controls remain.
- Barcode/SKU lookup in POS, camera scanning and manual/USB entry. Uses native BarcodeDetector when available and loads pinned @zxing/browser from esm.sh when needed. Camera data is decoded in the browser. Close/unmount stops camera tracks. SKU must be saved on the product. Checkout, stock validation and receipt logic remain the existing implementations.
- Capture-first document workflow: camera/upload, then expense, proof comparison, editable recorded fields, signing, or private original upload. Original receipt tools remain in an expandable section. Editing fields does not alter the source PDF/image; proof comparison is not bank verification.
- Removes the shared floating SIMA image from every Business Profile and contains the admin support photograph within its own card.
- Tender preparation compares owned evidence metadata with common preparation needs, routes missing company profiles to the existing creator, selects up to 20 private files and uses the existing protected ZIP endpoint. AI reviews include evidence metadata and profile availability; no unverified certification or bank status is inferred.

## Verification and remaining work

Prepared through the GitHub connector while the execution environment was unavailable. Source review has been performed; local build, live browser QA, camera testing and deployment have not been performed.

The dedicated workspace-refinement workflow runs typecheck, the existing unit suite and the production build from the repository's app/ directory. Review its result before merging. The existing root workflow is corrected to run the workspace package under app/. The separate public-profiles job runs only when that package exists in this repository. The initial dedicated workspace run passed type checking, unit checks and production build; the workflow-path correction is validated in the following run.

Before release, check real and demo workspaces; owner/editor/viewer/SIMA permissions; narrow screens at 390px/768px/desktop; keyboard chart navigation; dark inputs, menus and tables; camera denial/stop/scan on Android and iOS; duplicate SKU and insufficient stock; quotation lead import; private uploads and signing; tender pack file ownership; notifications and admin sections. Test the connected AI path once a provider key is configured.

Remaining scope: complete the per-screen visual audit in a running app; verify and refine all routes and interactions against the user's reference; perform deployment through the existing Sites source workflow. This branch is not a verified production release.

## Resumed validation

The editing environment became available and the prepared changes were restored into the existing Sites checkout. Local type checks and the unit suite passed. Browser QA covered Home, Finance, Sales, Operations, Create, Grow, Business Profile, Help Desk, Notifications, Assets and Web in the public demo; shared metric alignment, desktop overflow and both theme states were checked. The Finance overview now puts its primary actions and summary first, with secondary receivables and pricing tools folded into expandable sections. Feature photographs follow the working tools. POS dark labels and profile contact contrast were corrected after browser inspection. Business Profile renders its own identity without the floating SIMA decoration.

Limits: the remote browser cannot exercise a physical Android/iOS camera or supply the owner's authenticated admin session. Barcode capture and private upload/signing/ZIP operations require device/account checks; those are not claimed as fully verified. The provider key is still required for AI generation. The eTender upstream outage is independent of the UI and cached data remains available.
