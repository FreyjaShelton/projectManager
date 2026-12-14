DROP INDEX `tasks_project_id_idx`;--> statement-breakpoint
ALTER TABLE `tasks` ADD `number` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `key` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `projects` ADD `last_task_number` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- The rest was written by hand, to fill in existing rows and number new tasks.
-- Number each project's existing tasks in the order they were created.
UPDATE `tasks` SET `number` = (SELECT COUNT(*) FROM `tasks` AS `earlier` WHERE `earlier`.`project_id` = `tasks`.`project_id` AND `earlier`.`id` <= `tasks`.`id`);--> statement-breakpoint
UPDATE `projects` SET `last_task_number` = (SELECT COUNT(*) FROM `tasks` WHERE `tasks`.`project_id` = `projects`.`id`);--> statement-breakpoint
-- Give existing projects the first three letters of their name as a key.
UPDATE `projects` SET `key` = CASE WHEN substr(`name`, 1, 3) GLOB '[A-Za-z][A-Za-z][A-Za-z]' THEN upper(substr(`name`, 1, 3)) ELSE 'P' || `id` END;--> statement-breakpoint
-- Where two would share a key, add the project's ID to all but the oldest.
UPDATE `projects` SET `key` = `key` || `id` WHERE EXISTS (SELECT 1 FROM `projects` AS `other` WHERE `other`.`key` = `projects`.`key` AND `other`.`id` < `projects`.`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `projects_key_unique` ON `projects` (`key`);--> statement-breakpoint
CREATE UNIQUE INDEX `tasks_project_number_unique` ON `tasks` (`project_id`,`number`);--> statement-breakpoint
CREATE TRIGGER `tasks_assign_number` AFTER INSERT ON `tasks`
BEGIN
  UPDATE `projects` SET `last_task_number` = `last_task_number` + 1 WHERE `id` = NEW.`project_id`;
  UPDATE `tasks` SET `number` = (SELECT `last_task_number` FROM `projects` WHERE `id` = NEW.`project_id`) WHERE `id` = NEW.`id`;
END;
