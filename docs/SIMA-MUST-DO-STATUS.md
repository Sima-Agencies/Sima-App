# SIMA Business Hub — original scope and release gate

This file tracks the user's full Must-Do Product List. A visible screen or a passing unit test does not make a journey complete. Release only after the end-to-end task works on desktop and phone, writes the intended records, and reports delivery failures honestly. The combined work in this checkout has not been published.

## Essential journeys

| Journey | Current state | Release evidence still needed |
| --- | --- | --- |
| Business auto-setup from website, PDF, brochure, rate card, logo or voice | Local website and private PDF/image imports now propose structured offerings and stated ZAR prices for individual approval; accepted items save privately with their source, and a first import prepares brand drafts and an invoice template | Multi-page website extraction, provenance per field, conflict review, bank/registration confirmation, voice import, and a verified branded quote plus booking link |
| One Products & Services catalogue | My Business editor added locally; booking, invoice suggestion, POS and public-profile switches use shared products | Images, VAT, packages, approved imports, delivery checklist automation, and full UI verification |
| Qualified Lead Generator | Local cited web-request search now verifies accessible original pages for the request, date and nearby published contact route; owner radius/customer-type/exclusion filters and failure state added; no live source call verified | Live fresh requests, source availability, geographic accuracy, full qualification/ranking explanation and proposal handoff |
| Branded booking | Public flow, receipt PDF, slot collision checks and per-service duration added locally; owner can move a booking to an available slot or cancel it | Real owner email delivery, client email delivery where configured, client self-service rescheduling and anonymous mobile end-to-end test |
| Five-step quotes and invoices | Existing editor plus local price grounding, status consistency and client-specific item protection | Complete mobile visual pass, A4 preview pass, sourced AI price acceptance and default-field verification |
| Quote → proforma → deposit → job | Local acceptance now prepares one linked proforma; recorded deposit triggers one linked job and task checklist; final invoice carries recorded deposit | Browser journey, payment integrity review, existing-record migration check and live save verification |
| Voice-first AI | Work has a local voice-note recording/upload flow that proposes a transcript, optional translation and tasks for review; approved tasks link to an audit note | Live audio transcription, language accuracy on South African speech, audio retention policy, other actions (quotes and expenses), and phone journey verification |

## Connected workspace

- Customers, CRM, proposals, POS, Work/Gantt, scanning, signing, finance, tenders, compliance and Create already have screens and some saved records. Each still needs the original end-to-end acceptance checks, especially cross-feature links, duplicate prevention and phone layout.
- Owner-approved catalogue items must be the only source of public booking services. Historical invoice lines remain private.
- Email and WhatsApp drafts must be labelled as drafts until a delivery provider is connected and a message is actually sent.
- Cash-flow and tax estimates must remain distinguishable from bank balances and filed tax records.
- Public lead listings must not be represented as buyer requests without dated source evidence.

## Innovations and platform

- Promise-to-cash timeline, opportunity coach, daily brief, cash-flow scenarios, client portal, service learning and controlled AI agents: incomplete or partial; verify each against the original list.
- Full workspace search, per-record storage, permissions/audit, offline/poor-connectivity handling, and subscription entitlements/billing: incomplete or partial.
- External payment, calendar, email, WhatsApp and social connections require approved accounts and provider setup. Keep preparatory UI honest in the meantime.

## Integration and publishing

- Claude's save-limit and SARS invoice changes are merged into this local checkout; PR #8 was merged separately on GitHub. Check the combined diff against current main before pushing.
- Run unit, TypeScript, production build and phone/desktop journey checks on the combined source. Verify actual lead results and booking notification delivery before calling those features working.
- Push and publish only after the original requested scope and release evidence above are met, as instructed by the user. Local build, typecheck and unit checks pass; browser preview could not connect to the local server in this environment, so the mobile visual pass remains open.

## New-look screen package (11 December 2026)

- The supplied v2 HTML package was treated as a visual reference. Its fictional Luleka Farming records and non-functional links were not imported into business data.
- A non-Home workspace visual layer now brings its plum navigation, lilac background, rounded cards, lime accents and relevant photo treatment to the existing working views. Finance has a live outstanding-document board; Work job cards show real task progress. The invoice editor, public invoice, admin hub, public booking and sign-in also received matching styles. The existing Home screen is outside the new-look scope.
- TypeScript, unit checks, whitespace checks and a production build pass on the combined checkout. Desktop and phone visual inspection of the local app remains open because the local development server is not reachable from either the browser or a local screenshot attempt in this environment. Do not infer that a static mockup is a completed workflow.
