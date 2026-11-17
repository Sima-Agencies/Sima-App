# Compact workspace and personal layout

Home now opens with four saved-record metrics and one selected working view: Cash flow, Sales, Priorities or Readiness. The long marketing boards, repeated services and trailing decorative blocks were removed from the working screens. Short phone screens prioritise the first two money metrics; the full financial records remain in Finance.

Finance, Sales, Operations, Grow, Compliance and Website use a compact section selector with Previous/Next controls. Tasks/planning, document libraries, Help Desk, Advisory, team records, the business information form and the admin overview expose one working section at a time. Sections inside `WorkspaceSteps` remain mounted while hidden so switching steps retains their form state. Financial analysis and the existing pricing calculator remain available in Finance > Analysis & pricing. Automatic reminders remain in Operations navigation.

User and appearance buttons use an explicit horizontal flex layout. Mobile navigation follows the current theme. The open business/admin sidebar has a backdrop, tap-outside dismissal, Escape dismissal, keyboard focus containment and shared body-scroll locking with dialogs.

Hold a supported card or working feature for 600 ms, right-click, press Shift+F10 on it, or use its three-dot control to open its actions. Inner cards take precedence over their containing working feature. Movement greater than 12 pixels cancels the hold so ordinary scrolling remains available. Form fields keep their normal editing/selection behaviour; a completed hold suppresses the underlying feature click.

Actions include opening the feature, renaming its local label, hiding/restoring it and pinning up to four top-bar shortcuts. Create tool cards also expose their existing editor. Computed figures are edited through their underlying records rather than directly changing displayed totals. Layout opens the manager, including Restore default layout. Hiding a working feature retains its mounted contents and provides a direct restore action.

Preferences are browser-local, scoped by signed-in display identity, selected workspace and live/demo/admin mode. They contain UI labels and destinations, not business records or permission changes. Preferences do not sync across devices. Malformed local storage falls back to defaults; stored destinations and limits are validated. Clearing browser storage removes these preferences.

Validation includes TypeScript, the existing unit suite, preference persistence/sanitisation checks, production build, and browser QA of public demo layouts and navigation. The public demonstration remains read-only, and real workspace/API permission enforcement is unchanged. Real administrator actions and business writes were not exercised against production.
