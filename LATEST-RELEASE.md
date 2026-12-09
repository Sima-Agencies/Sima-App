# SIMA Business Hub — live Site source

**Release 84 · 9 December 2026**

- Live app: https://app.simaagencies.co.za/
- Verified booking page: https://app.simaagencies.co.za/book/33ae2e22-9189-47cf-9fb6-47d6ff73a86cf74fc163-3863-4eed-81c9-b35ffa5e0702
- Source: [`app/`](app/), matching the deployed Sites source commit `426afa6a0dfd152911b2bbd1f37037a254279fcf`.

Public booking now guides a client through day, available time, service, details and a confirmation receipt. The receipt can be downloaded as HTML and printed or saved as PDF. Email and WhatsApp actions open a prepared message for the client to review and send. Without provider accounts, the app does not send those messages automatically. Public service choices come from manual services, public profile services and active catalogue products; private customer-specific invoice and quote items are excluded.

Lead discovery now prioritises published procurement requests matching the selected service and region, with a future deadline, original source and any contact information actually published. Directory listings remain available as a separate exploratory mode. A fit score ranks the published evidence and is not a prediction of conversion.

The invoice and quote editor uses narrower, stacked item controls on mobile. Units are optional and hidden for the default “each” unit. Terms are prefilled from saved customer, prior document or template values where available.

Checks: booking rules, TypeScript, unit suite, production build, and live browser verification of the reported booking link through the client details step. No client booking was submitted during verification. Invoice editing and lead search were not exercised in a signed-in live workspace.

The live app is published through Sites. A GitHub push alone does not deploy it. This branch mirrors the deployed source for review and future development.
