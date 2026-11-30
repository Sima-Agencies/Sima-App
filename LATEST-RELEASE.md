# Sima Business Hub — live Site source

**Release 67 · 30 November 2026**

- Live app: https://app.simaagencies.co.za/
- Public demo: https://app.simaagencies.co.za/demo
- Source: [`app/`](app/), matched file for file to the deployed Sites source commit `3f697436c28a1d248c23ffc863590b7e96e3815e`.

This update brings the Base44-inspired Home, guided area journeys, finance and sales screens, job cards, tender workspace, brand starter, camera scanning, POS, tax preparation, lead discovery from public map listings, internal follow-up tasks, and expanded workspace search. Invoice searches now show individual saved invoices before tool links. Release 67 also adds an optional project-approval follow-up rule: a pending client proof creates one linked internal task for its version, and an approved proof creates none. The existing cPanel release in `cpanel/` is separate.

Checks on the deployed source: TypeScript, unit suite, production build, and public-demo browser checks of Leads, invoice search/navigation, and the new approval alert. The public demo uses fictional records.

External WhatsApp, Facebook, LinkedIn, OneDrive, live bank feeds, and government filing connections require service accounts or approved API access. Lead discovery currently uses public business listings; it does not scrape social networks. Internal automations create tasks when the workspace is opened or saved, or when checks are run; they do not send unattended external messages. Payment and proof-of-payment verification are not equivalent to bank confirmation. AI requires configured credentials and an authenticated workspace to verify end to end.

The live site is published through Sites; a GitHub push alone does not deploy it. This branch mirrors the deployed source for review and future development.
