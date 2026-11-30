# Sima Business Hub — live Site source

**Release 68 · 30 November 2026**

- Live app: https://app.simaagencies.co.za/
- Public demo: https://app.simaagencies.co.za/demo
- Source: [`app/`](app/), matched file for file to the deployed Sites source commit `8b94aee394368193af9fc3060d2aa6ff37767107`.

This update brings the Base44-inspired Home, guided area journeys, finance and sales screens, job cards, tender workspace, brand starter, camera scanning, POS, tax preparation, lead discovery from public map listings, internal follow-up tasks, and expanded workspace search. Invoice searches now show individual saved invoices before tool links. Release 67 added an optional project-approval follow-up rule: a pending client proof creates one linked internal task for its version, and an approved proof creates none. Release 68 connects an accepted quotation to its linked Sales deal: the deal moves to Won, records the accepted amount and linked job card, and clears its obsolete follow-up date without duplicating history on retries. The existing cPanel release in `cpanel/` is separate.

Checks on the deployed source: TypeScript, unit suite, production build, and public-demo browser checks of Leads, invoice search/navigation, and the approval alert. The quote-to-Sales transition is covered by the unit suite; a signed-in customer acceptance was not exercised against production. The public demo uses fictional records.

External WhatsApp, Facebook, LinkedIn, OneDrive, live bank feeds, and government filing connections require service accounts or approved API access. Lead discovery currently uses public business listings; it does not scrape social networks. Internal automations create tasks when the workspace is opened or saved, or when checks are run; they do not send unattended external messages. Payment and proof-of-payment verification are not equivalent to bank confirmation. AI requires configured credentials and an authenticated workspace to verify end to end.

The live site is published through Sites; a GitHub push alone does not deploy it. This branch mirrors the deployed source for review and future development.
