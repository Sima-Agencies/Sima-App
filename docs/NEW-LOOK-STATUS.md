# New look branch status

This branch is a work in progress. It has not been deployed or merged.

## Completed in source

- One plum pill navigation across Home and business views, with contextual second-level tabs and account actions.
- Home surroundings use the new card language. The existing Next Best Move card and Money in Motion chart remain in place. Four new charts use saved invoices, leads, jobs and tender deadlines.
- Job cards use photo-led cards, linked asset selection, status, task progress, an actionable task panel and dated timeline. The existing job detail still provides the full Gantt.
- Invoice lists have new summary cards, a live chart, the existing tracking board and tighter phone layout. Records and editor steps remain connected to the existing workspace.
- The original SIMA workspace owner email is now a runtime setting (see `RELEASE-CONFIGURATION.md`).

## Still required before review or release

- Rebuild remaining screens from the HTML reference, including the full invoice editor, quotes, documents, expenses, tax, leads, bookings, POS, email, daily work, tenders, compliance, Create, Profile, notifications and sign-in.
- Build desktop and phone navigation screenshots and automated viewport checks at 390, 768, 1024 and 1440 px. Verify all tap targets, focus order, dark theme and zero horizontal page overflow.
- Add the remaining trust and payment work: password reset and verification, email adapter, compliance date rules, payment links, reminder tasks, government late-payment tracker and CI lint gate.
- Add the deferred design notes, source-backed tender rules and structured SARS invoice preparation.
- Clear the 75 current lint errors before this can become a green release gate. The rule and file list is in `NEW-LOOK-LINT.md`.

## Verification completed

- `npm run typecheck`, `npm run test:unit` and `npm run build` pass.
- `npm run test:integration:local` now starts the preview in the same process, then runs both the workspace and collaboration tests. Both passed against the initialized local D1 database.
- CI now prepares a fresh local D1 database and runs these checks plus lint on each pull request. Lint remains red until its documented errors are fixed.

The cash forecast starts at zero because the current workspace does not contain a verified opening bank balance or a complete recurring-expense and salary schedule. It is labeled as recorded movement. The weekly view currently uses job and saved tender dates; bookings are stored separately in D1 and are not shown in this Home view yet. The ageing and pipeline visuals open the relevant area, but filtered destination state is still to be wired.

