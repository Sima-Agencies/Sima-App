-- The owner reported this shared calendar as unavailable and requested it be made bookable.
-- This one-time repair affects only that calendar; the owner can pause it again in settings.
UPDATE sima_booking_schedules SET enabled=1,updated_at='2026-11-30T20:50:00.000Z'
WHERE token='33ae2e22-9189-47cf-9fb6-47d6ff73a86cf74fc163-3863-4eed-81c9-b35ffa5e0702' AND enabled=0;
