# Deployment and runtime requirements

## Existing Sites deployment

The existing hosted application stays in its original Sites project. This GitHub export is a separate source handoff; it does not replace that project's source remote or access configuration. Its `.openai/hosting.json` keeps only the DB binding declaration, with no live project identifier.

To deploy a new copy through Sites, register or select the intended project through the supported Sites workflow, bind that exact project ID, provide D1 and publish through that workflow. Preserve access policy and migrate data deliberately. The source archive contains no client records or production database backup.

## Independent Cloudflare or another host

The build generates a Cloudflare Worker and client assets. Before exposing it publicly:

1. Supply a real production D1 database binding called DB and apply the SQL migration.
2. Replace Sites authentication with a verified session/OIDC integration, or provide an authenticated gateway that strips all incoming oai-authenticated-* headers and injects verified identity. The current code trusts those headers because Sites controls the production gateway.
3. Implement the sign-in, callback and sign-out routes expected by app/chatgpt-auth.ts for your chosen provider. Local development sign-in must not serve as production authentication.
4. Configure the host and custom domain, request limits and backup policy. Review the existing 2 MB workspace payload limit and bounded record/photo storage before scaling.
5. Store secrets in the host's secret store. Apply schema changes through migrations and verify account isolation and concurrent edits.

GitHub Pages cannot run the server API or D1. Uploading this folder to cPanel as static files will not run the app. Independent hosting is a migration task, not an automatic consequence of pushing to GitHub.

