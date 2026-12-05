CREATE TABLE `masis_debts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`label` varchar(160) NOT NULL,
	`creditor` varchar(160) NOT NULL,
	`originalCents` int NOT NULL,
	`dueDate` varchar(10) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `masis_debts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `masis_ledger_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`debtId` int,
	`kind` enum('income','expense','debt_payment') NOT NULL,
	`label` varchar(160) NOT NULL,
	`amountCents` int NOT NULL,
	`entryDate` varchar(10) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `masis_ledger_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `masis_debts` ADD CONSTRAINT `masis_debts_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `masis_ledger_entries` ADD CONSTRAINT `masis_ledger_entries_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `masis_ledger_entries` ADD CONSTRAINT `masis_ledger_entries_debtId_masis_debts_id_fk` FOREIGN KEY (`debtId`) REFERENCES `masis_debts`(`id`) ON DELETE set null ON UPDATE no action;