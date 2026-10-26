# Sima Business Profiles

Public companion to the private Sima Business Hub. Selected profile content is published through a server-authenticated API; no private business database is shared. Includes services, work, optional contact/brand-kit information, sharing and signed-in customer feedback. Luleka Farming is fictional demonstration content.

Use Node 24, npm ci, npm run build. Apply drizzle SQL migrations. Requires D1 DB and a secret PROFILE_PUBLISH_KEY matching the Hub runtime. Never commit runtime credentials. Reviews identify signed-in accounts, not verified purchases. Moderation is controlled by the Hub administrator and retains hidden records. The branded /login entry links to the private Hub's managed sign-in; it does not bypass invitation restrictions.
