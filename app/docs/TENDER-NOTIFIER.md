# Tender Notifier and application assistant

Open Grow → Tender Notifier. Search now checks the National Treasury list of currently advertised tenders. Saved matches appear while the request runs. Live matches include official records, original bid documents and closing times in SAST. The short-lived public search index is shared for two minutes. A complete successful search also updates a separate public R2 index. During an upstream outage the Hub labels the last saved matches, preserves the original check time, and excludes expired deadlines. The daily alert feed uses National Treasury OCDS. Services/keywords are comma-separated phrases matched with OR; province matching includes unspecified locations. Matching is a relevance filter, not an eligibility assessment.

The feed is stored in the existing R2 bucket as public procurement data. A scan checks up to four pages of 200 releases, starting with the last 30 days on first use. A partial scan retains a continuation page. Continue until complete; later scans overlap the prior scan by two days. Closed, cancelled and awarded notices are excluded from discovery. Last checked, coverage and partial status are shown. An outage leaves saved applications and the prior feed intact.

Business-owned preferences and applications are additive workspace fields, saved with the existing role and revision checks. Older clients cannot erase them by omitting the fields. Preparation includes an editable checklist, pasted specification text, a profile-based response outline, notes, download and document-pack access. Submitted requires an actual date and receipt/reference in the UI. The three application steps are Prepare response, Gather documents and Review & submit. Compatible desktop browsers can use the built-in Prompt API to draft locally, with an explicit first-use model download. The response outline also works without a model. Optional cloud Gemini requires GEMINI_API_KEY, uses the existing per-user quota, and includes selected business details, saved evidence labels, compliance metadata and the specification supplied by the user. It does not fetch linked files or submit bids.

In-app notifications show unseen matching notices and applications due within seven days or overdue. They refresh when Notifications opens. Email/SMS/mobile app delivery is not built into the Site.

## Daily cloud update

The Site exposes refresh_tender_notifier and read_tender_notifier via /mcp. Configure TENDER_FEED_OWNER_EMAIL as the verified Site owner email. The refresh writer checks the Sites-injected caller identity against this server-side value. The public reader exposes public procurement data only. Neither tool reads private business workspaces.

The linked daily task refreshes the shared feed, continues partial scans, reads back persisted results and sends a concise tender brief for SIMA's services. It uses the Site-created plugin; no credentials belong in task prompts or source. Routine feed updates do not require deployment. Do not replace a failed scan with invented notices or claim full internet coverage.

Sources: https://ocds-api.etenders.gov.za/swagger/v1/swagger.json and https://data.etenders.gov.za/Home/LearnMore.

Validation: npm run typecheck; npm run test:unit; Sites production build. verify-tenders.mjs covers matching, normalization, cancellation, pagination, failure preservation and application persistence.

Search now checks the eTenders advertised list first and queries government buyer listings selected by service keywords (SITA bids and RFQs, JDA, MICT SETA and NHLS). Each source has a separate dated cache. A failed source retains its previous data and the search shows its status. Expired and future-dated notices are excluded. Where a buyer uses a separate document selection form, the link opens its official listing. Open opportunities outside the search terms are labelled separately.
