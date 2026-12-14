ALTER TABLE `tasks` ADD `updated_at` text DEFAULT '' NOT NULL;--> statement-breakpoint
-- The rest was written by hand. Existing tasks have no record of later changes, so
-- they start out as last updated when they were created.
UPDATE `tasks` SET `updated_at` = `created_at`;--> statement-breakpoint
CREATE TRIGGER `tasks_set_updated_at` AFTER INSERT ON `tasks` WHEN NEW.`updated_at` = ''
BEGIN
  UPDATE `tasks` SET `updated_at` = NEW.`created_at` WHERE `id` = NEW.`id`;
END;
