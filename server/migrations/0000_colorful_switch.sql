CREATE TABLE `multiplayer_limits` (
	`bucket` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `multiplayer_limits_expires` ON `multiplayer_limits` (`expires`);--> statement-breakpoint
CREATE TABLE `multiplayer_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`body` blob NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `multiplayer_rooms_updated` ON `multiplayer_rooms` (`updated`);