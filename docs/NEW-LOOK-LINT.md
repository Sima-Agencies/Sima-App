# Historical lint baseline

The original release audit reported 68 errors. The follow-up cleared all lint errors without disabling rules. The table below records the original findings.

React effect and ref errors require further component refactors and behavior checks. JSX and legacy link rules also remain. The invoice, graphic and tender editor fixes are complete; the full list below records the remaining work.

| File | Line | Rule |
|---|---:|---|
| app/admin/page.tsx | 5 | @next/next/no-html-link-for-pages |
| app/hub.tsx | 195 | react/no-children-prop |
| app/hub.tsx | 208 | react/no-children-prop |
| app/hub.tsx | 217 | react/no-children-prop |
| app/hub.tsx | 217 | react/jsx-key |
| app/hub.tsx | 218 | react/no-children-prop |
| app/hub.tsx | 218 | react/jsx-key |
| app/hub.tsx | 218 | react/jsx-key |
| app/hub.tsx | 219 | react/no-children-prop |
| app/hub.tsx | 219 | react/jsx-key |
| app/hub.tsx | 220 | react/no-children-prop |
| app/verify-document/page.tsx | 4 | @next/next/no-html-link-for-pages |
| components/admin-business-tools.tsx | 13 | react-hooks/set-state-in-effect |
| components/admin-dashboard.tsx | 39 | react-hooks/set-state-in-effect |
| components/admin-dashboard.tsx | 51 | @next/next/no-html-link-for-pages |
| components/admin-dashboard.tsx | 69 | react/no-children-prop |
| components/admin-dashboard.tsx | 69 | react/jsx-key |
| components/admin-dashboard.tsx | 69 | react/jsx-key |
| components/admin-dashboard.tsx | 72 | react-hooks/static-components |
| components/asset-library.tsx | 10 | react-hooks/set-state-in-effect |
| components/bank-link-panel.tsx | 39 | react-hooks/set-state-in-effect |
| components/barcode-scanner.tsx | 10 | react-hooks/refs |
| components/base44-home-dashboard.tsx | 48 | react-hooks/set-state-in-effect |
| components/business-connections.tsx | 16 | react-hooks/set-state-in-effect |
| components/business-connections.tsx | 27 | react-hooks/set-state-in-effect |
| components/business-home.tsx | 28 | react/no-children-prop |
| components/business-management.tsx | 101 | react-hooks/immutability |
| components/business-tools.tsx | 12 | react-hooks/set-state-in-effect |
| components/business-tools.tsx | 21 | react-hooks/set-state-in-effect |
| components/compliance-command-centre.tsx | 56 | react-hooks/set-state-in-effect |
| components/compliance-command-centre.tsx | 67 | react-hooks/purity |
| components/crm-workspace.tsx | 272 | react/no-unescaped-entities |
| components/design-studio.tsx | 69 | react-hooks/set-state-in-effect |
| components/gemini-chatbot-drawer.tsx | 68 | react-hooks/set-state-in-effect |
| components/groups-panel.tsx | 8 | react-hooks/set-state-in-effect |
| components/groups-panel.tsx | 16 | react-hooks/set-state-in-effect |
| components/home-infographics.tsx | 17 | react-hooks/set-state-in-effect |
| components/lead-capture.tsx | 9 | react-hooks/set-state-in-effect |
| components/leads-notifier.tsx | 13 | react-hooks/set-state-in-effect |
| components/leads-notifier.tsx | 14 | react-hooks/set-state-in-effect |
| components/people-records.tsx | 5 | react/no-children-prop |
| components/people-records.tsx | 5 | react/jsx-key |
| components/people-records.tsx | 5 | react/jsx-key |
| components/phone-app.tsx | 24 | react-hooks/set-state-in-effect |
| components/phone-app.tsx | 92 | @next/next/no-html-link-for-pages |
| components/phone-app.tsx | 92 | @next/next/no-html-link-for-pages |
| components/phone-app.tsx | 96 | @next/next/no-html-link-for-pages |
| components/phone-app.tsx | 106 | @next/next/no-html-link-for-pages |
| components/sign-in.tsx | 9 | @next/next/no-html-link-for-pages |
| components/signed-document-scanner.tsx | 44 | react-hooks/set-state-in-effect |
| components/tax-centre.tsx | 32 | react-hooks/set-state-in-effect |
| components/tender-alerts.tsx | 12 | react-hooks/purity |
| components/tender-alerts.tsx | 13 | react-hooks/purity |
| components/tender-preparation.tsx | 12 | react-hooks/set-state-in-effect |
| components/theme-control.tsx | 13 | react-hooks/set-state-in-effect |
| components/workflow-draft.tsx | 13 | react-hooks/set-state-in-effect |
| components/workspace-controls.tsx | 8 | react-hooks/set-state-in-effect |
| components/workspace-layout.tsx | 25 | react-hooks/set-state-in-effect |
| components/workspace-layout.tsx | 33 | react-hooks/refs |
| components/workspace-layout.tsx | 33 | react-hooks/refs |
| components/workspace-layout.tsx | 38 | react-hooks/refs |
| components/workspace-navigation.tsx | 10 | react-hooks/set-state-in-effect |
| components/workspace-personality.tsx | 9 | react-hooks/set-state-in-effect |
| features/tenders/use-tenders.ts | 31 | react-hooks/set-state-in-effect |
| features/tenders/use-tenders.ts | 93 | react-hooks/purity |
| features/workspace/view-model/use-workspace.ts | 45 | react-hooks/set-state-in-effect |
| lib/booking-receipt-pdf.ts | 52 | prefer-const |
| lib/task-actions.ts | 5 | prefer-const |
