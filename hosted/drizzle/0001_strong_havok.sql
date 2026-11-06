CREATE TABLE `sima_ai_rate_limits` (
	`user_id` text PRIMARY KEY NOT NULL,
	`window_start` integer NOT NULL,
	`requests` integer NOT NULL
);
