# Sima Business Hub - current release

Release 22 - 7 November 2026

Live: https://app.simaagencies.co.za/
Public demonstration: https://app.simaagencies.co.za/demo

Source: `app/`. This release combines the six-area navigation and action-centred Home with the newer GitHub workspace service refactor. The areas are Home, Manage, Build, Protect, Grow and My Business. Create and SIMA Desk remain immediately accessible; all earlier view keys, forms, APIs and stored records are retained. The full expansion brief and feature map are in `app/docs/`.

Validated: TypeScript, production build, existing unit suite, legacy destination preservation and interactive navigation checks. The refactored workspace error constructor was corrected so detailed invoice validation errors compile. No schema migration is included. External provider connections still require authorised credentials.

The original repository and cPanel implementation remain available in their existing locations. `app/` uses the Sites Workers runtime; it should not replace the cPanel application without adapting and testing its runtime bindings.
