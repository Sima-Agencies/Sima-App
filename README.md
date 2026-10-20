# Sima One

A connected, authenticated workspace for Sima clients: brand identity, template-based creative assets, customers, quotations, delivery checklists, invoices and digital service records.

## Working flows

- Save a business identity and upload a logo. New designs and documents reuse that identity.
- Create and edit customers and draft quotations.
- Record a quote as accepted to create one linked job with a delivery checklist.
- Add delivery steps and record task progress.
- Create an invoice from the agreed quote, edit its due date/payment details and manually record payment status.
- Print quotations/invoices to PDF and download creative templates as SVG.
- Export workspace data as JSON.

## Storage and access

The Sites platform supplies authenticated identity. The server uses the stable user ID to isolate each workspace in D1. Anonymous reads/writes are rejected. Writes require a matching Origin, validated bounded data and the current record revision. An outdated revision returns 409 instead of overwriting newer work.

The Site remains owner-only under its existing access policy. Selecting a role does not grant access; no self-selected staff permissions are implemented.

## Development

Node >=22.13. The Sites plugin manages install/build/package/publish. The portable development server supports loopback-only mock sign-in at /signin-with-chatgpt?return_to=/.

After building, apply drizzle/0000_absent_korath.sql to the local D1 instance using the starter migration instructions. Hosted migrations are applied by Sites deployment.

Run `node scripts/verify-workspace.mjs` with the development server on 127.0.0.1:5178. This local-only check verifies authentication, Origin checks, input validation, persistence and revision conflicts; it resets the local mock user's workspace.

## External services

No Sage, WHMCS, AI generation, payment gateway, Google Business Profile or social publishing account is connected. These require each provider's credentials, product eligibility and commercial setup. Template generation works without an external AI provider. Sima help prepares a request brief and links to the contact page; it does not claim to submit a ticket.
