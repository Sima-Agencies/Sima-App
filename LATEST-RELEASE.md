# SIMA Business Hub — live Site source

**Release 69 · 30 November 2026**

- Live app: https://app.simaagencies.co.za/
- Public demo: https://app.simaagencies.co.za/demo
- Source: [`app/`](app/), matched file for file to the deployed Sites source commit `bf49a6266c42ea29b844f43befc1539247e04e8c`.

This release adds a shareable client booking calendar under Sales. Owners set working days, hours, services, appointment length and notice; clients select an available time and provide their details. Confirmed bookings block the slot and appear on the owner's calendar. The public demo shows the journey without accepting real appointments.

Navigation now groups Leads and customers, Bookings and Point of Sale under Sales. Documents and signing sit together in Finance, products and stock are inside Point of Sale, and Compliance is under Tenders. Work keeps Job cards, Email reader and Daily records. Home and sidebar shortcuts can be personalised on the current device. Mobile Home places the Lead Notifier below the main board in place of the duplicate tender card.

The Leads search now checks a wider area of public OpenStreetMap business listings and prefers records with a phone or email. With daily checks enabled, it refreshes when an editable workspace opens. Users can review, call, email, add a prospect to Sales and start a proposal. Job cards can select or add a client and service, record dates and notes, and create a linked timeline task. Customers have downloadable statements; invoices have a six-month chart and actions for editing, sharing, duplicating, and recording payments.

Checks: TypeScript, unit suite, booking rules and production build. Release 69 was published on Sites and its custom domain was confirmed. The public demo Bookings route was checked in the live browser.

Live Gmail, Outlook, WhatsApp, Facebook, LinkedIn, OneDrive, bank and government connections need provider access and are not claimed as active. OpenStreetMap lead listings can omit contact details or be temporarily unavailable. The Email reader imports selected .eml files or pasted messages; it does not automatically read inboxes. Booking confirmations appear in the app, without an external email or WhatsApp message.

The live site is published through Sites; a GitHub push alone does not deploy it. This branch mirrors the deployed source for review and future development.
