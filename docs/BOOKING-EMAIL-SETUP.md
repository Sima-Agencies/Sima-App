# Booking email and scheduled jobs

Apply migrations `0016_booking_delivery.sql`, `0017_sales_delivery_events.sql` and `0018_pasted_intake.sql` to the environment's D1 database before serving this version.

Set `EMAIL_API_KEY` and `EMAIL_FROM` in the Worker environment. Use a Resend key and an address on a verified sender domain. Set both as runtime bindings before testing. The public booking page stores the booking and queues delivery atomically, even when email setup is incomplete.

New bookings queue an owner email using the verified workspace owner's account address. A client confirmation is queued when the client supplies an email address. The Bookings calendar shows accepted, awaiting retry, failed and skipped states. Accepted means the email provider accepted the request. SIMA has no provider bounce webhook in this revision.

The Worker schedule is `*/5 * * * *`. It retries pending booking emails using backoff and monitors enabled daily buyer-request searches in bounded batches. Confirm the host registered the trigger after deployment. Lead monitoring also needs the Gemini API key and a model supporting Google Search. Reminders and payment requests on invoices open an owner-reviewed WhatsApp draft or a secure EFT instructions page.

To validate locally, run `npm run test:unit`, `npm run typecheck` and `npm run build`. After installing the Playwright browser, `npm run test:responsive` runs the responsive demo checks. The booking outbox test uses an in-memory database and a mock email provider.
