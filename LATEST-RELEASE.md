# SIMA Business Hub — live Site source

**Release 72 · 30 November 2026**

- Live app: https://app.simaagencies.co.za/
- Verified booking page: https://app.simaagencies.co.za/book/33ae2e22-9189-47cf-9fb6-47d6ff73a86cf74fc163-3863-4eed-81c9-b35ffa5e0702
- Source: [`app/`](app/), matched file for file to the deployed Sites source commit `0ee4924e17255a0e6b1c20ae95fe3fc923148a73`.

This release repairs a saved booking calendar that was paused, specifically for the reported share link. The public flow now shows available dates and times, followed by the client's name, contact details, a service selection, and an Other service field. The owner can pause bookings again in settings; disabled links cannot be copied as if they were live.

Booking choices combine manually maintained services with the public business profile, active products, and quotation and invoice line names. The business profile's website import can suggest services and a compatible logo found on the same website for the owner to review. Saving the private profile draft also updates matching business identity fields.

The owner can also upload a private PDF or image company profile, allow the configured AI service to read it, and selectively copy suggested identity and services into a private profile draft. The document stays in the private vault. This route requires the site AI service to be configured and was not exercised with a real customer document.

Checks: booking rules, TypeScript, unit suite, production build, and live browser verification of the exact link through the service selection step. No client booking was submitted during verification.

External email, WhatsApp, bank and social platform integrations still require provider access. Website import relies on public site metadata and structured data; details that a site does not expose must be entered or reviewed by the owner.

The live app is published through Sites. A GitHub push alone does not deploy it. This branch mirrors the deployed source for review and future development.
