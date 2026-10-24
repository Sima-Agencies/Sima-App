# Sima Business Hub

**Set up your brand once. Automate the rest.**

A Sima-branded workspace for SMMEs to generate consistent business documents and marketing materials, organise assets and plan work.

## Features

| Section | Included functionality |
| --- | --- |
| Overview | Saved-record activity graphs, quote/invoice totals, upcoming tasks and progress |
| Advisory | Rules-based business check-up and a 90-day action checklist |
| Connect | Prepare and save briefs to share manually with Sima |
| Create | Invoices, quotations, receipts, flyers, social posts, posters, business cards, company profiles, CVs and project workspaces |
| Assets | Brand colours, font choice, business information, logo, reusable photos and saved creations |
| My Projects | Task owners, list/board/Gantt views, deadlines and manually recorded deliverable approvals |

Documents can be printed to PDF; visual layouts can be downloaded as SVG. The current logo and saved photos are reused when reopening creations. Brand colours and typography are snapshotted.

## Local setup

Use Node.js 24 LTS and npm. The lockfile is included.

1. Clone the repository and open its folder.
2. Run `npm ci`.
3. Run `npm run build` to generate the local Worker configuration.
4. Run `npm run db:init:local` to create the local database tables.
5. Run `npm run dev -- --port 5178`.
6. Open http://127.0.0.1:5178 and follow the local development sign-in.

The development sign-in uses a synthetic local user. Use loopback access for local testing. Production authentication comes from Sites, not this mock sign-in.

## Checks

```sh
npm run typecheck
npm run build
```

With the local development server running on port 5178, run `npm run test:workspace`. This verifies authentication, Origin validation, persistence and revision conflict handling. It restores the previous local test workspace after a successful run. Use a disposable local database for testing; an interrupted run may leave test records.

GitHub Actions runs type checking and the production build on pushes and pull requests. It does not deploy the app.

## Architecture

- React and TypeScript with Vinext/Vite and Next-compatible routing.
- Cloudflare Worker runtime and D1 storage through Drizzle.
- Zod validation and revision-based protection against overwriting concurrent edits.
- Authenticated workspaces are isolated by stable user ID.
- SQL migrations live in `drizzle/`; reusable brand/output models live in `lib/workspace.ts`.
- App screens are in `app/hub.tsx`; document rendering is in `app/hub-tools.tsx`.

## Hosting

This is application source, not a GitHub Pages static site or a WordPress plugin. The hosted version uses Sites authentication and D1 bindings. This export omits the original project ID, hosting instructions containing domain records, Git history, local data and credentials.

Read [Deployment](docs/DEPLOYMENT.md) before hosting independently. A GitHub repository alone does not provide the authentication gateway or production database. Do not expose the raw Worker with untrusted authentication headers.

## Current scope

People are task-assignment records, not invited users or shared multi-user accounts. Payments, approvals and project status are manually recorded. Connect does not submit tickets or book meetings. Advisory is rules-based. Sage, WHMCS, AI generation, payment gateways, Google Business Profile and social publishing are not connected.

## Repository handoff

See [GitHub setup](docs/GITHUB-SETUP.md) for uploading this folder or pushing it with Git. Start with a private repository while reviewing proprietary business code and brand assets. No open-source license is granted for the Sima application or branding by this export; retain the included third-party notices.

