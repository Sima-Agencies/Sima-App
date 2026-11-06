# Latest SIMA Business Hub release

The current live production source is in **hosted/**. It preserves the full business and admin application, with a SIMA sign-in screen, native master administrator sessions, Google OAuth implementation awaiting credentials, revised overview, varied category boards, photography, client brand delivery, admin CRM and SIMA billing.

Production: https://app.simaagencies.co.za/
Public demonstration: https://app.simaagencies.co.za/demo

Production source commit: a172871da7dd1e6a12b765f8a85e922c193fcdf9

Existing root and cpanel/ implementations are retained. hosted/ uses the current Workers/D1/R2 runtime; do not replace the cPanel Node application with it without adapting its runtime bindings. The cPanel server is unchanged by this release.

Google setup: hosted/docs/GOOGLE-SIGN-IN-SETUP.md. Password verifiers and OAuth secrets are hosting environment variables, excluded from Git. Apply the additive migration hosted/drizzle/0010_native_login.sql when deploying to a compatible runtime. No existing records or tables are reset.

Validation: TypeScript, unit and business-home regression suites, native sign-in security tests and production build. Native sign-in tests cover password verification, hashed expiring cookies, legacy identity matching, ambiguous identities, audit and rate limiting.

## 6 November update

Adds native business sign-up, removes the legacy sign-in explanation/link, uses a white SIMA logo directly on purple, reorganises Business Profile around a top identity card and clear tabs, adds support tickets in Web & Domain, expands Connect to nine organisations with sourced logos, renames Connections, relocates photography into relevant sections and adds Overview momentum infographics. Apply additive migration 0011_business_accounts.sql along with earlier migrations. New password accounts do not gain access to existing email-based grants until verified. Email verification delivery and password recovery require a configured provider.
