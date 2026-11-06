# Latest SIMA Business Hub release

The current live production source is in **hosted/**. It preserves the full business and admin application, with a SIMA sign-in screen, native master administrator sessions, Google OAuth implementation awaiting credentials, revised overview, varied category boards, photography, client brand delivery, admin CRM and SIMA billing.

Production: https://app.simaagencies.co.za/
Public demonstration: https://app.simaagencies.co.za/demo

Production source commit: f1e0eaa29e411ccf24c6d54366f14d2926afa955

Existing root and cpanel/ implementations are retained. hosted/ uses the current Workers/D1/R2 runtime; do not replace the cPanel Node application with it without adapting its runtime bindings. The cPanel server is unchanged by this release.

Google setup: hosted/docs/GOOGLE-SIGN-IN-SETUP.md. Password verifiers and OAuth secrets are hosting environment variables, excluded from Git. Apply the additive migration hosted/drizzle/0010_native_login.sql when deploying to a compatible runtime. No existing records or tables are reset.

Validation: TypeScript, unit and business-home regression suites, native sign-in security tests and production build. Native sign-in tests cover password verification, hashed expiring cookies, legacy identity matching, ambiguous identities, audit and rate limiting.
