# Security notes

Keep credentials, client records, generated invoices/CVs, local SQLite data and workspace exports out of Git. .gitignore excludes local state, secrets and archives, but review files before every push.

Production identity is supplied by the trusted Sites gateway. app/chatgpt-auth.ts must not trust identity headers from arbitrary public requests when moved to another host. See docs/DEPLOYMENT.md.

Report suspected vulnerabilities privately to the repository owner. Do not include private customer information, credentials or exploit details in public issues.

