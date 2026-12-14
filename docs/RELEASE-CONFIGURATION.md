# Release configuration

Set `SIMA_SOURCE_OWNER_EMAIL` in the Cloudflare runtime secret store to the verified email of the original owner of the populated SIMA workspace. The master administrator uses this setting to find the existing invoices, quotations and other records. Without it, the master account opens its own workspace. No email address or secret is stored in source control.

Keep the existing `SIMA_MASTER_EMAIL` and other runtime secrets configured. Do not put secret values in this document or the repository.

Browser push uses `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_JWK` in the runtime secret store and migration `0015_browser_push.sql`. The public value is a base64url raw P-256 public key; the private value is its matching JWK. Never rotate these without planning device re-subscription. Owners opt in through the account menu; the browser must grant permission. iPhone/iPad users need an installed home-screen app on a supported OS. New bookings, tasks and saved tender applications trigger a generic notification without private record details. Opening it leads to the authenticated workspace. No unattended scheduled tender search is implied by this delivery feature.

Account recovery and email verification require `EMAIL_API_KEY` (Resend API key) and `EMAIL_FROM` (a sender on a verified domain). Keep these in the runtime secret store. Apply `drizzle/0014_account_recovery.sql` before enabling these flows. The token table holds only SHA-256 hashes; links expire after one hour and are single use. Password resets revoke existing password-account sessions. The separately configured master password is not reset through this flow.

When no email sender is configured the UI reports that delivery is unavailable; it does not claim to send a link. Configure and verify a real delivery before treating recovery as ready for customers. Environment files are intentionally excluded from these source changes.
