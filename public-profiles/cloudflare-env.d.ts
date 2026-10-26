declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    PROFILE_PUBLISH_KEY?: string;
    BUCKET?: R2Bucket;
  }
}
