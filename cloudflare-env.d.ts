declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    SIMA_ADMIN_EMAIL?: string;
    PROFILE_SERVICE_URL?: string;
    PROFILE_PUBLISH_KEY?: string;
    GEMINI_API_KEY?: string;
    GEMINI_MODEL?: string;
  }
}
