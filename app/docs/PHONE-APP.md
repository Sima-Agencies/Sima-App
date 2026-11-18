# SIMA Business Hub phone app

The existing live app is packaged as an installable Progressive Web App (PWA).
Install from https://app.simaagencies.co.za/install on Android or iPhone/iPad.
This release does not include an APK, an App Store binary or a store listing.

- Android: Chrome offers the native install prompt when eligible. The install page also explains Chrome menu > Add to Home screen > Install.
- iPhone/iPad: open in Safari, choose Share > Add to Home Screen and keep Open as Web App enabled if shown.
- The installed icon launches the root app in a standalone window. Existing sign-in determines business/admin access; it does not launch a demo or create a new workspace.
- The native prompt is shown only when the browser provides it. Dismissal and install errors leave manual instructions available. Only standalone mode or the browser's `appinstalled` event is treated as confirmed installation.
- Internet is required for business work. `/sw.js` caches only the public offline screen and app icons. Authenticated HTML, API responses, uploads and business documents are never written to Cache Storage by this worker. A network failure during navigation shows a reconnect page, without pretending data has been saved offline.
- Public install assets are in `public/manifest.webmanifest`, `public/icons/`, `public/sw.js` and `public/offline.html`. Icons use the existing SIMA bird, with a solid purple background and padding for maskable launchers.
- The root layout links the manifest, Apple touch icon and mobile metadata. The install page and links reuse the app's light/dark appearance.

Validation: `npm run typecheck`, `node scripts/verify-phone-app.mjs`, `npm run test:unit`, production build, and browser QA of `/install`, theme/device controls and narrow layouts. Native installation and camera permissions should also be checked on physical Android/iOS devices; desktop browser QA does not establish a physical-device pass. Notifications, tender refreshes and background behavior retain their existing implementations.
