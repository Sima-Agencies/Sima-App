CREATE TABLE `sima_business_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`provider` text NOT NULL,
	`status` text NOT NULL,
	`data` text NOT NULL,
	`actor_id` text NOT NULL,
	`updated_at` text NOT NULL
);
