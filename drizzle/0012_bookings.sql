CREATE TABLE IF NOT EXISTS sima_booking_schedules(workspace_id TEXT PRIMARY KEY NOT NULL,token TEXT NOT NULL UNIQUE,enabled INTEGER NOT NULL DEFAULT 0,weekdays TEXT NOT NULL,open_time TEXT NOT NULL,close_time TEXT NOT NULL,slot_minutes INTEGER NOT NULL,notice_hours INTEGER NOT NULL,max_days INTEGER NOT NULL,services TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sima_bookings(id TEXT PRIMARY KEY NOT NULL,workspace_id TEXT NOT NULL,start_at TEXT NOT NULL,end_at TEXT NOT NULL,name TEXT NOT NULL,email TEXT NOT NULL,phone TEXT NOT NULL,service TEXT NOT NULL,notes TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'booked',created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sima_bookings_calendar ON sima_bookings(workspace_id,start_at);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS sima_bookings_open_slot ON sima_bookings(workspace_id,start_at) WHERE status='booked';
--> statement-breakpoint
