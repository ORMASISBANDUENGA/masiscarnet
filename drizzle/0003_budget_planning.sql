CREATE TABLE `masis_budget_plan_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`planId` int NOT NULL,
	`kind` enum('need','debt') NOT NULL,
	`label` varchar(160) NOT NULL,
	`amountCents` int NOT NULL,
	`debtId` int,
	`priority` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `masis_budget_plan_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `masis_budget_plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`monthKey` varchar(7) NOT NULL,
	`expectedIncomeCents` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `masis_budget_plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `masis_budget_plans_user_month` UNIQUE(`userId`,`monthKey`)
);
--> statement-breakpoint
ALTER TABLE `masis_budget_plan_items` ADD CONSTRAINT `masis_budget_plan_items_planId_masis_budget_plans_id_fk` FOREIGN KEY (`planId`) REFERENCES `masis_budget_plans`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `masis_budget_plan_items` ADD CONSTRAINT `masis_budget_plan_items_debtId_masis_debts_id_fk` FOREIGN KEY (`debtId`) REFERENCES `masis_debts`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `masis_budget_plans` ADD CONSTRAINT `masis_budget_plans_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;