CREATE TABLE `leads` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`created_at` text NOT NULL,
	`lead_name` text NOT NULL,
	`contact_type` text NOT NULL,
	`contact_value` text NOT NULL,
	`consent_version` text NOT NULL,
	`consented_at` text NOT NULL,
	`female_education` text NOT NULL,
	`male_education` text NOT NULL,
	`female_social` text NOT NULL,
	`male_social` text NOT NULL,
	`female_company` text NOT NULL,
	`female_holding` text DEFAULT '' NOT NULL,
	`female_revenue` text DEFAULT '' NOT NULL,
	`male_company` text NOT NULL,
	`male_holding` text DEFAULT '' NOT NULL,
	`male_revenue` text DEFAULT '' NOT NULL,
	`birth_plan` text NOT NULL,
	`pregnancy_stage` text DEFAULT '' NOT NULL,
	`pregnancy_weeks` integer DEFAULT 0 NOT NULL,
	`report_route_key` text NOT NULL,
	`report_route` text NOT NULL,
	`report_reason` text NOT NULL,
	`report_cycle` text NOT NULL,
	`report_cost` text NOT NULL,
	`report_summary` text NOT NULL,
	`report_service_items` text DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leads_submission_id_unique` ON `leads` (`submission_id`);--> statement-breakpoint
CREATE INDEX `leads_created_at_idx` ON `leads` (`created_at`);--> statement-breakpoint
CREATE INDEX `leads_contact_value_idx` ON `leads` (`contact_value`);