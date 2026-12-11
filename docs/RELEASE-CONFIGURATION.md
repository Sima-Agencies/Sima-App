# Release configuration

Set `SIMA_SOURCE_OWNER_EMAIL` in the Cloudflare runtime secret store to the verified email of the original owner of the populated SIMA workspace. The master administrator uses this setting to find the existing invoices, quotations and other records. Without it, the master account opens its own workspace. No email address or secret is stored in source control.

Keep the existing `SIMA_MASTER_EMAIL` and other runtime secrets configured. Do not put secret values in this document or the repository.
