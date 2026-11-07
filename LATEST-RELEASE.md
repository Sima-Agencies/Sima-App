# Sima Business Hub — current hosted release

Release 20 · 7 November 2026

Live: https://app.simaagencies.co.za/
Public demonstration: https://app.simaagencies.co.za/demo

Source: `hosted/` — commit 68fe3d10d47b529ae00108d99a3b44c43acd548e in the hosted source repository.

Dimensional category artwork with scroll-linked rotation, reduced-motion support, personal photo upload and display toggles, Overview task checkboxes, muted SIMA colour cards and stronger headings. Existing features and database retained; no migration in this release. Personal photo and appearance settings are device-local.

Validated: TypeScript, production build, existing unit suite; all 11 business sidebar destinations, mobile profile layout and animation controls in browser. External provider connections still require their authorised credentials.

Original repository and cPanel implementation are retained. `hosted/` uses the current Workers hosting runtime; do not replace cPanel auth/runtime with this folder without adapting and testing its runtime bindings.
