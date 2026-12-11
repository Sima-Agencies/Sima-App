# Release configuration

Set `SIMA_SOURCE_OWNER_EMAIL` in the Cloudflare runtime secret store to the verified email of the original owner of the populated SIMA workspace. The master administrator uses this setting to find the existing invoices, quotations and other records. Without it, the master account opens its own workspace. No email address or secret is stored in source control.

Keep the existing `SIMA_MASTER_EMAIL` and other runtime secrets configured. Do not put secret values in this document or the repository.

Account recovery and email verification require `EMAIL_API_KEY` (Resend API key) and `EMAIL_FROM` (a sender on a verified domain). Keep these in the runtime secret store. Apply `drizzle/0014_account_recovery.sql` before enabling these flows. The token table holds only SHA-256 hashes; links expire after one hour and are single use. Password resets revoke existing password-account sessions. The separately configured master password is not reset through this flow.

When no email sender is configured the UI reports that delivery is unavailable; it does not claim to send a link. Configure and verify a real delivery before treating recovery as ready for customers. Environment files are intentionally excluded from these source changes.
