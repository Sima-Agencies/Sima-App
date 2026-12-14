declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    VAPID_PUBLIC_KEY?: string;
    VAPID_PRIVATE_JWK?: string;
    EMAIL_API_KEY?: string;
    EMAIL_FROM?: string;
    SIMA_MASTER_EMAIL?: string;
    SIMA_SOURCE_OWNER_EMAIL?: string;
    SIMA_MASTER_PASSWORD_HASH?: string;
    SIMA_PASSWORD_PEPPER?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_PLACES_API_KEY?: string;
    GOOGLE_CLIENT_SECRET?: string;
    GOOGLE_REDIRECT_URI?: string;
    INBOX_ENCRYPTION_KEY?: string;
    INBOX_GOOGLE_CLIENT_ID?: string;
    INBOX_GOOGLE_CLIENT_SECRET?: string;
    INBOX_MICROSOFT_CLIENT_ID?: string;
    INBOX_MICROSOFT_CLIENT_SECRET?: string;
    WHATSAPP_APP_SECRET?: string;
    WHATSAPP_VERIFY_TOKEN?: string;
    WHATSAPP_GRAPH_VERSION?: string;
    BUCKET?: R2Bucket;
    SIMA_ADMIN_EMAIL?: string;
    PROFILE_SERVICE_URL?: string;
    PROFILE_PUBLISH_KEY?: string;
    TENDER_FEED_OWNER_EMAIL?: string;
    GEMINI_API_KEY?: string;
    GEMINI_MODEL?: string;
  }
}
