import {spawnSync} from 'node:child_process';
for(const file of ['scripts/verify-home-infographics.mjs','scripts/verify-login-landing.mjs','scripts/verify-navigation.mjs','scripts/verify-layout-preferences.mjs','scripts/verify-task-actions.mjs','scripts/verify-job-workflow.mjs','scripts/verify-business-home.mjs','scripts/verify-business-suite.mjs','scripts/verify-business-management.mjs','scripts/verify-booking-catalogue.mjs','scripts/verify-booking-outbox.mjs','scripts/verify-job-timeline.mjs','scripts/verify-message-intake.mjs','scripts/verify-smart-inbox.mjs','scripts/verify-sales-price-evidence.mjs','scripts/verify-grounded-leads.mjs','scripts/verify-upgrade.mjs','scripts/verify-admin-insights.mjs','scripts/verify-cohorts.mjs','scripts/verify-financial-scans.mjs','scripts/verify-reconciliation.mjs','scripts/verify-brand-starter.mjs','scripts/verify-tax-centre.mjs','scripts/verify-tenders.mjs','scripts/verify-workspace-storage.mjs']){
 const result=spawnSync(process.execPath,['--experimental-strip-types',file],{stdio:'inherit'});
 if(result.error)throw result.error;if(result.status!==0)process.exit(result.status||1);
}



