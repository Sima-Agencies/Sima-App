# Sima Business Hub — Connected Business Pilot

**Discussion proposal for Innovator Trust | 28 October 2026**

**Purpose:** Reduce the time SMMEs spend collecting, uploading and reformatting business information, while giving programme teams a reliable view of what needs attention.

**Positioning:** Set up your business once. Reuse authorised information and approved work wherever you need it.

This is a proposed pilot, not an announced partnership or a claim that government and bank integrations are operational. Sima currently has no CIPC API subscription, Yoco application or banking integration agreement.

## The experience

1. An owner identifies their company by registered name and registration number. The Hub labels these details as owner-supplied until confirmed by an official source.
2. The owner chooses relevant sources. Each provider will require its own access agreement and authorisation. A pilot request does not connect an account.
3. Once approved connectors exist, the owner reviews retrieved information before applying it to their business profile or brand kit. Original source, retrieval time and correction history remain visible.
4. Sima-approved project versions appear in Assets without a second upload. The first release hands over the approved review link; it does not silently copy external files.
5. The business reuses its information in invoices, company profiles and designs. Programme teams see permitted preparation indicators, with the underlying sensitive files restricted.

## What works in this release

- Owner-managed company identity record, explicitly unverified.
- Provider-specific pilot requests and withdrawals, with dated audit entries.
- A Sima operations queue containing business name, provider, request state and date. It excludes identity details, tax contents, bank contents and credentials.
- Setup checklist based on saved records, separate from compliance or funding eligibility.
- Approved project version links automatically surfaced in Assets, including project, version, reviewer and approval date.
- Existing private vault, compliance organisation, tender-pack preparation, invoicing and client collaboration remain available.

No live external connector, automatic certificate retrieval, background sync or provider authorisation is included in this release. Pilot requests record contact interest only. Manual file upload remains available.

## Integration feasibility and access plan

| Source | Proposed first capability | Access dependency and boundary |
| --- | --- | --- |
| CIPC | Registered company lookup and identity prefill | Obtain Companies API subscription and approved documentation. CIPC lists a read-only Companies API; its Documents API is labelled Coming Soon. Do not promise automatic certificate downloads. |
| SARS | Assisted, dated TCS verification | SARS documents taxpayer authorisation through a TCS PIN, with verification through eFiling or SOQS. An unrestricted unattended API has not been confirmed. Do not collect portal passwords or bypass CAPTCHA. |
| Yoco | Read-only merchant payment and payout activity | Confirm partner application, available scopes, sandbox and merchant authorisation. Validate pagination, retries and signed webhook processing before production. No payment initiation in the pilot. |
| One supported bank | Account activity for business cash-flow summaries | Secure formal platform onboarding, supported account coverage and owner consent. Investec documents a third-party consent model and vetting. Coverage across all banks must not be assumed. |
| Drive / OneDrive | Owner-selected file import | Register the cloud apps and approve least-privilege permissions. Confirm supported account types. Import selected files only, with source IDs, duplicate checks, type/size limits and disconnect controls. Existing cloud links are not sync. |
| Sima project delivery | Approved work available in Assets | Available now as approved-version links. Durable private-vault copies require an explicit authorised upload/import path. |

## Proposed cohort and evaluation

Invite **10–20 consenting SMMEs**, selected with the programme team after agreement. Include different business stages and digital skill levels. Use Luleka Farming for demonstrations; keep demonstration data out of real programme metrics.

Start with a baseline session: time spent finding registration documents, setting up brand details, preparing a company profile, locating approved work and preparing a tender pack. Repeat the same tasks after onboarding. Do not claim a percentage saving before measurement.

Measure:

- Median owner onboarding time and task completion rate.
- Manual upload steps per business and steps avoided, with the baseline defined.
- Successful retrievals divided by eligible authorised attempts, per connector.
- Time since source retrieval and rate of stale or failed records.
- Manual interventions, failed consent attempts and support time per business.
- Approved-deliverable handover success and broken-link reports.
- Owner understanding of permissions and successful withdrawal/disconnection tests.

Agree numeric success thresholds with Innovator Trust before recruitment. Availability of credentials and provider onboarding determines the start of each connector trial.

## Delivery stages and acceptance gates

**Stage 1 — Operational foundation:** Validate the released requests, access controls, source labels and approved-link handover using demonstration records. Gate: owners cannot connect accounts through a pilot request; other businesses and partner groups cannot access the records.

**Stage 2 — First live source:** Prioritise CIPC identity lookup if access is granted. Confirm exact endpoints, fields, costs, terms, permitted use and rate limits. Gate: successful sandbox tests; owner confirmation of matched company; failures never overwrite owner data or imply verification.

**Stage 3 — Selected files and merchant activity:** Introduce one cloud provider and Yoco when applications are approved. Gate: scoped authorisation, encrypted server-side token storage, renewal/revocation tests, imports with provenance and duplicate protection. Separate provider receipts from Hub invoices; reconcile with explicit references rather than guessing.

**Stage 4 — Banking and programme reporting:** Add one approved bank and aggregate reporting with explicit sharing rules. Gate: security review, data-processing agreement, separation between commercial and programme records, and verified disconnect behaviour.

SARS remains an assisted workflow unless an approved machine interface is confirmed. Each stage can proceed independently where its dependencies are satisfied.

## Decisions to agree with Innovator Trust

1. Pilot sponsor, operational lead and participating programme or incubator.
2. Cohort recruitment and informed participation process.
3. Introductions to CIPC, Yoco, an appropriate banking provider and cloud integration contacts; introductions do not guarantee access.
4. Exact reporting fields needed by each sponsor, incubator and SMME; group membership alone must not grant private-file access.
5. Baseline, success thresholds, pilot period, support capacity and exit process.
6. Provider charges, implementation budget, ongoing hosting/support and responsibility for failed or stale source data. Costs and dates remain to be agreed.

## Data and trust requirements before live data

- Document the purpose and lawful basis for each data flow, retention periods, responsibilities and deletion/export process; obtain appropriate privacy review before live deployment.
- Keep provider authorisation separate from general Hub access and pilot contact requests. Record the scope, actor, timestamp and notice version.
- Never store bank or government portal passwords. Keep provider tokens server-side and encrypted using a documented key-management approach.
- Distinguish owner-supplied, source-retrieved, manually reviewed and expired information. A preparation score must never be displayed as funding approval or official tax compliance.
- Limit programme reporting to agreed fields. Owners choose which non-sensitive files Sima may access. Audit access, changes and administrative actions.
- Add connector health monitoring, bounded retries, rate limiting, refresh queues and explicit failure states before unattended operation.
- Test business isolation, account suspension, credential revocation, webhook verification, backup and incident response before expanding the cohort.

## Suggested discussion opening

“Sima wants to test whether a small business can identify itself once, authorise a few trusted sources, and spend less time uploading documents or searching for its own work. We have built the request and handover foundation. We would like Innovator Trust’s input on a small measured pilot, the information programme teams actually need, and introductions for approved data access. We will demonstrate each working connection before making automation claims.”

## Official references

- [CIPC APIVerse](https://developer.cipc.co.za/) — Companies API and document availability.
- [SARS TCS verification](https://www.sars.gov.za/individuals/manage-your-tax-compliance-status/how-to-verify-tax-compliance-status/) — taxpayer-authorised verification process.
- [Yoco OAuth documentation](https://developer.yoco.com/api-reference/oauth-api) and [partnerships](https://developer.yoco.com/partnerships) — confirm current access with Yoco before implementation.
- [Investec third-party platform integration](https://developer.investec.com/third-parties) — consent model and onboarding.
- [Google Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) and [Microsoft selected permissions](https://learn.microsoft.com/en-us/graph/permissions-selected-overview) — scoped file access; account coverage and approval must be confirmed.

Prepared for discussion; not sent to Innovator Trust or any provider.
