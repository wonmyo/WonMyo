CREATE TABLE `exercise_muscles` (
	`exercise_id` text NOT NULL,
	`muscle_id` text NOT NULL,
	`role` text NOT NULL,
	`weight` real NOT NULL,
	`created_at` integer,
	`updated_at` integer,
	`deleted_at` integer,
	PRIMARY KEY(`exercise_id`, `muscle_id`),
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`muscle_id`) REFERENCES `muscles`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "exercise_muscles_role" CHECK("exercise_muscles"."role" in ('primary', 'secondary')),
	CONSTRAINT "exercise_muscles_weight" CHECK("exercise_muscles"."weight" > 0 and "exercise_muscles"."weight" <= 1)
);
--> statement-breakpoint
CREATE TABLE `exercise_preferences` (
	`exercise_id` text PRIMARY KEY NOT NULL,
	`default_rest_sec` integer,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`name_en` text,
	`name_ko` text,
	`equipment` text NOT NULL,
	`movement_pattern` text NOT NULL,
	`load_type` text DEFAULT 'external' NOT NULL,
	`volume_factor` integer DEFAULT 1 NOT NULL,
	`aliases` text,
	`is_custom` integer DEFAULT false NOT NULL,
	`is_deprecated` integer DEFAULT false NOT NULL,
	`created_at` integer,
	`updated_at` integer,
	`deleted_at` integer,
	CONSTRAINT "exercises_equipment" CHECK("exercises"."equipment" in ('barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'other')),
	CONSTRAINT "exercises_movement_pattern" CHECK("exercises"."movement_pattern" in ('push', 'pull', 'hinge', 'squat', 'other')),
	CONSTRAINT "exercises_load_type" CHECK("exercises"."load_type" in ('external', 'bodyweight', 'assisted')),
	CONSTRAINT "exercises_volume_factor" CHECK("exercises"."volume_factor" in (1, 2, 4)),
	CONSTRAINT "exercises_name" CHECK("exercises"."name_en" is not null or "exercises"."name_ko" is not null),
	CONSTRAINT "exercises_custom_id" CHECK("exercises"."is_custom" = ("exercises"."id" like 'custom:%')),
	CONSTRAINT "exercises_custom_times" CHECK("exercises"."is_custom" = 0 or ("exercises"."created_at" is not null and "exercises"."updated_at" is not null))
);
--> statement-breakpoint
CREATE TABLE `muscles` (
	`id` text PRIMARY KEY NOT NULL,
	`name_en` text NOT NULL,
	`name_ko` text NOT NULL,
	`body_side` text NOT NULL,
	`region` text NOT NULL,
	CONSTRAINT "muscles_body_side" CHECK("muscles"."body_side" in ('front', 'back', 'both')),
	CONSTRAINT "muscles_region" CHECK("muscles"."region" in ('upper', 'lower', 'core'))
);
--> statement-breakpoint
CREATE TABLE `session_drafts` (
	`id` integer PRIMARY KEY NOT NULL,
	`session_id` text,
	`payload` text NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `workout_sessions`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "session_drafts_single" CHECK("session_drafts"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `session_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`routine_exercise_id` text,
	`position` integer NOT NULL,
	`superset_group` text,
	`rest_sec` integer,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`session_id`) REFERENCES `workout_sessions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`routine_exercise_id`) REFERENCES `routine_exercises`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `session_exercises_session` ON `session_exercises` (`session_id`,`position`);--> statement-breakpoint
CREATE INDEX `session_exercises_exercise` ON `session_exercises` (`exercise_id`,`session_id`);--> statement-breakpoint
CREATE TABLE `sets` (
	`id` text PRIMARY KEY NOT NULL,
	`session_exercise_id` text NOT NULL,
	`routine_set_id` text,
	`position` integer NOT NULL,
	`set_type` text NOT NULL,
	`weight_kg` real,
	`reps` integer,
	`rpe` real,
	`rir` integer,
	`is_completed` integer DEFAULT false NOT NULL,
	`completed_at` integer,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`session_exercise_id`) REFERENCES `session_exercises`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`routine_set_id`) REFERENCES `routine_sets`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "sets_set_type" CHECK("sets"."set_type" in ('warmup', 'working', 'drop', 'failure')),
	CONSTRAINT "sets_one_effort" CHECK("sets"."rpe" is null or "sets"."rir" is null),
	CONSTRAINT "sets_completed_reps" CHECK("sets"."is_completed" = 0 or ("sets"."reps" is not null and "sets"."reps" >= 1))
);
--> statement-breakpoint
CREATE INDEX `sets_session_exercise` ON `sets` (`session_exercise_id`,`position`);--> statement-breakpoint
CREATE TABLE `workout_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_id` text,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`duration_sec` integer,
	`tz_offset_min` integer NOT NULL,
	`source` text NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`routine_id`) REFERENCES `routines`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "workout_sessions_source" CHECK("workout_sessions"."source" in ('live', 'manual'))
);
--> statement-breakpoint
CREATE INDEX `workout_sessions_started_at` ON `workout_sessions` (`started_at`) WHERE "workout_sessions"."deleted_at" is null;--> statement-breakpoint
CREATE TABLE `routine_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`superset_group` text,
	`rest_sec` integer,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`routine_id`) REFERENCES `routines`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `routine_exercises_routine` ON `routine_exercises` (`routine_id`,`position`);--> statement-breakpoint
CREATE INDEX `routine_exercises_exercise` ON `routine_exercises` (`exercise_id`);--> statement-breakpoint
CREATE TABLE `routine_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`set_type` text NOT NULL,
	`target_weight_kg` real,
	`target_reps_min` integer,
	`target_reps_max` integer,
	`target_rpe` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`routine_exercise_id`) REFERENCES `routine_exercises`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "routine_sets_set_type" CHECK("routine_sets"."set_type" in ('warmup', 'working', 'drop', 'failure'))
);
--> statement-breakpoint
CREATE INDEX `routine_sets_routine_exercise` ON `routine_sets` (`routine_exercise_id`,`position`);--> statement-breakpoint
CREATE TABLE `routines` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`notes` text,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer
);
