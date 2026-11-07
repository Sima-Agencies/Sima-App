# Architecture (MVC)

| Layer | Where | Rule |
|---|---|---|
| Controller | `app/api/**/route.ts` | Parse and validate the request, check origin and role, call a service, map the result to an HTTP response. No SQL, no business rules. |
| Service | `lib/<domain>/*-service.ts` | Business rules. No `Request`/`Response`. Returns plain results. |
| Model | `lib/<domain>/*-repository.ts`, `db/schema.ts` | All SQL and persistence. |
| View | `app/**/page.tsx`, `components/` | Rendering only. |

Migrated so far: sign-in and sign-up (`lib/auth/`). Remaining routes (`workspace`, `vault`, `admin`, `invoice-share`, `lead-form`, `enquiry`, Google callback) still mix layers; migrate one domain at a time, keeping `npm run typecheck`, `npm run test:unit` and `npm run build` green.

Front end: `app/hub.tsx` and the large `components/*` files combine state and markup. Extract state into hooks (`use-*.ts`, the view-model) per feature when touching them.
