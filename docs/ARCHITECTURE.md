# Architecture (MVC and MVVM)

| Layer | Where | Rule |
|---|---|---|
| Controller | `app/api/**/route.ts` | Parse and validate the request, check origin and role, call a service, map the result to an HTTP response. No SQL, no business rules. |
| Service | `lib/<domain>/*-service.ts` | Business rules and use cases. No `Request`/`Response`. Returns plain results or domain errors. |
| Model | `lib/<domain>/*-repository.ts`, `db/schema.ts` | All SQL and persistence. |
| View | `app/**/page.tsx`, `components/` | Rendering only. |

For client features, use MVVM: keep JSX in a view component, move state and UI actions into a feature hook named `use-<feature>.ts` (the view-model), and keep API/domain operations in the service layer. Hooks may coordinate loading, saving, selection, and form state, but should not duplicate server authorization or business rules. Prefer small feature views over a single page that owns unrelated screens and modal workflows.

## Target folders

```text
app/                 Next.js routes and route adapters only
components/ui/       Shared, domain-neutral UI primitives
features/<domain>/
  model/             Client API adapters and domain types
  view-model/        Client hooks for loading, state, and user actions
  view/              Feature screens and reusable feature UI
lib/<domain>/        Server services and repositories
db/                  Database connection and schema
```

`app/api/**/route.ts` stays in place because the framework requires it, but each route should delegate quickly to a service. Existing imports from `components/` and `lib/` may be retained during gradual moves; avoid a large mechanical migration that changes many feature boundaries at once.

Migrated so far: sign-in and sign-up (`lib/auth/`) and workspace persistence and rules (`lib/workspace/`). The `features/workspace/model/` and `features/workspace/view-model/` folders are the client-side pattern for the next workspace UI extraction. Remaining routes (`vault`, `admin`, `invoice-share`, `lead-form`, `enquiry`, Google callback) still mix layers; migrate one domain at a time, keeping the existing checks green.

Front end: `app/hub.tsx` and several large `components/*` files combine state and markup. Extract state into hooks (`use-*.ts`, the view-model) per feature when touching them. Keep route page components as composition points rather than introducing parallel MVC and MVVM terms for the same responsibility.
