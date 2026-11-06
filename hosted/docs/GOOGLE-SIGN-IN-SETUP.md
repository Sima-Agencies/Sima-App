# Google sign-in setup

Google sign-in is implemented but not active until your Google Cloud OAuth application is configured.

1. Create a Google Cloud project and configure the Google Auth Platform consent screen with SIMA branding and your authorised domain, simaagencies.co.za.
2. Create a Web application OAuth client.
3. Set the authorised redirect URI to `https://app.simaagencies.co.za/api/login/google/callback` (exact match).
4. Store GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in protected hosting environment variables. Never commit the secret. Set GOOGLE_REDIRECT_URI to the callback URL above.
5. Complete Google production verification where required, then redeploy and test with an SMME account.

Google sign-in requests only identity, email and profile; it does not request mailbox or Drive access. The connection uses state, PKCE and expiring secure cookies. Google third-party email identities without Google authority require separate email verification and are currently rejected. Gmail and verified Google Workspace identities are supported. Existing business identities are reused only for a single unambiguous matching email.

Master administrator password sign-in is separate. Existing account access remains available during the transition. Native sessions expire after eight hours.

Official instructions: https://developers.google.com/identity/protocols/oauth2/web-server
