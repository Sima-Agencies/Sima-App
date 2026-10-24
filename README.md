# Sima Business Hub

A brand-led business workspace: set up your identity once and reuse it across documents, marketing and daily work. Navigation: Overview, Advisory, Connect, Create, Assets and My Projects.

## Working flows

- Save a business identity and upload a logo. New designs and documents reuse that identity.
- Create and edit customers and draft quotations.
- Record a quote as accepted to create one linked job with a delivery checklist.
- Add delivery steps and record task progress.
- Create an invoice from the agreed quote, edit its due date/payment details and manually record payment status.
- Print quotations/invoices to PDF and download creative templates as SVG.
- Export workspace data as JSON.
- Create standalone invoices, receipts from paid invoices, flyers, posters, social posts, business cards, company profiles and CVs under Create.
- Save reusable photos in Assets and select them for marketing layouts. Save and reopen creations from the library.
- Create project workspaces with task owners, dates, list/board/Gantt views and deliverable approval records.
- See quote/invoice activity graphs and task progress based on saved records.
- Use a rules-based business check-up and 90-day plan, and prepare a brief to share with Sima.

## Storage and access

The Sites platform supplies authenticated identity. The server uses the stable user ID to isolate each workspace in D1. Anonymous reads/writes are rejected. Writes require a matching Origin, validated bounded data and the current record revision. An outdated revision returns 409 instead of overwriting newer work.

The Site remains owner-only under its existing access policy. Selecting a role does not grant access; no self-selected staff permissions are implemented.

People are assignment records inside the account's workspace. They are not user invitations or shared multi-user workspaces. Briefs and approvals are manually recorded; Connect does not send requests or book meetings. Payment states are manually recorded. The advisory plan is rules-based, not an AI service. Saved creations snapshot brand colours and typography and resolve the current logo and selected saved photo when reopened.

## Development

Node >=22.13. The Sites plugin manages install/build/package/publish. The portable development server supports loopback-only mock sign-in at /signin-with-chatgpt?return_to=/.

After building, apply drizzle/0000_absent_korath.sql to the local D1 instance using the starter migration instructions. Hosted migrations are applied by Sites deployment.

Run `npm run test:unit` for task-batch, date and request checks. With the development server on 127.0.0.1:5178, run `node scripts/verify-regressions.mjs` for authentication, Origin checks, saved task batches, validation and concurrent-save checks. This restores the previous local mock workspace after the test.

## External services

No Sage, WHMCS, payment gateway, Google Business Profile or social publishing account is connected. Gemini chat and task suggestions have authenticated server endpoints, bounded input and a persistent per-user limit of ten requests per minute. Set GEMINI_API_KEY as a Sites runtime secret to enable them; GEMINI_MODEL is an optional server setting. Without the key, the UI clearly shows that AI is not connected. Provider failures return errors, never fabricated AI results. Task suggestions require review and save as a single batch. Template generation works without an external AI provider. Sima help prepares a request brief and links to the contact page; it does not claim to submit a ticket.

The Gemini transport follows the official REST generateContent API: https://ai.google.dev/api/generate-content. Keys and provider errors are never returned to clients. The client's selected help mode changes the server's fixed prompt style; it cannot select an arbitrary model or replace the server instruction.
