# Smart Inbox setup

Smart Inbox is under Work. Workspace owners make and remove connections. Editors can review imported messages and create approved records. Pasting a message or uploading a WhatsApp text export works without a provider connection.

## Production configuration

1. Apply the numbered Drizzle migrations through `0019_smart_inbox.sql`. Sites applies these migrations during publication.
2. Set `INBOX_ENCRYPTION_KEY` in the host’s secret settings. Generate 32 random bytes and encode them as unpadded base64url. Keep this key stable and private. Disconnect and reconnect providers after a key change.
3. For Gmail, enable the Gmail API and register `https://app.simaagencies.co.za/api/inbox/oauth` in a Google OAuth web client. Configure consent for `gmail.readonly` and set `INBOX_GOOGLE_CLIENT_ID` and `INBOX_GOOGLE_CLIENT_SECRET`. The existing sign-in client can be reused after you register the inbox callback and obtain approval for the additional scope.
4. For Outlook, register that same callback as a web redirect URI in Microsoft Entra. Use delegated `Mail.Read`, `User.Read` and `offline_access`. Allow the intended account types and configure `INBOX_MICROSOFT_CLIENT_ID` and `INBOX_MICROSOFT_CLIENT_SECRET`.
5. For WhatsApp Business, set `WHATSAPP_APP_SECRET` and a strong random `WHATSAPP_VERIFY_TOKEN`. Subscribe to the `messages` webhook at `https://app.simaagencies.co.za/api/whatsapp/webhook`. In Smart Inbox, enter the Business Account ID, phone number ID and a token with access to that account. Send a test message from a separate handset and check that it appears once. The app verifies the webhook signature and records START and STOP.

The inbox imports subjects, senders, previews and attachment names. Gmail and Outlook default to the last 14 days in Inbox, with configurable sender filters and retention. WhatsApp previews expire after 30 days. WhatsApp audio is retrieved on demand and sent to the AI provider only after the user consents. Email and WhatsApp replies can be drafted and copied for the owner to send.

Gmail disconnect attempts to revoke the OAuth grant. Outlook disconnect clears local credentials and imported data. Owners can revoke the Microsoft grant in My Apps or their Microsoft account permissions.

## Verification

Run `npm run typecheck`, `npm run test:unit`, `npm run lint` and `npm run build`. With the local database initialized, start the built Worker and set `SIMA_TEST_ORIGIN` to its loopback address. Run `npm run test:responsive` and `node scripts/verify-smart-inbox-mobile.mjs`. The mobile test creates temporary local workspaces and removes them after the run.

To exercise the real local webhook and OAuth start routes, use dummy local provider bindings and set `SIMA_TEST_META_SECRET` to the local signing fixture. Use the test-only verify value `local-test-whatsapp-verify`. The provider unit tests stub the upstream HTTP responses. After production settings are configured, separately verify each provider with a test account and a test message.
