CREATE TABLE `debate_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`total_sessions` int NOT NULL DEFAULT 0,
	`total_speeches` int NOT NULL DEFAULT 0,
	`total_pois` int NOT NULL DEFAULT 0,
	`average_session_score` decimal(3,1) NOT NULL DEFAULT '0.0',
	`best_session_score` decimal(3,1) NOT NULL DEFAULT '0.0',
	`favorite_committee` varchar(100),
	`favorite_country` varchar(100),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `debate_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `debate_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`committee` varchar(100) NOT NULL,
	`country` varchar(100) NOT NULL,
	`topic` text NOT NULL,
	`ai_delegate` varchar(100) NOT NULL,
	`status` enum('active','completed','abandoned') NOT NULL DEFAULT 'active',
	`started_at` timestamp NOT NULL DEFAULT (now()),
	`ended_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `debate_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_id` int NOT NULL,
	`message_id` int NOT NULL,
	`diplomacy_score` decimal(3,1) NOT NULL,
	`logic_score` decimal(3,1) NOT NULL,
	`persuasion_score` decimal(3,1) NOT NULL,
	`structure_score` decimal(3,1) NOT NULL,
	`aggression_level` decimal(3,1) NOT NULL,
	`evidence_quality` decimal(3,1) NOT NULL,
	`overall_score` decimal(3,1) NOT NULL,
	`strengths` text,
	`weaknesses` text,
	`improvements` text,
	`analysis` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_id` int NOT NULL,
	`sender` enum('user','ai') NOT NULL,
	`content` text NOT NULL,
	`message_type` enum('speech','poi','response','analysis') NOT NULL DEFAULT 'speech',
	`is_poi_interruption` boolean NOT NULL DEFAULT false,
	`poi_type` enum('logical_attack','contradiction','diplomatic_pressure','evidence_challenge'),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `scores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_id` int NOT NULL,
	`user_id` int NOT NULL,
	`average_diplomacy` decimal(3,1) NOT NULL,
	`average_logic` decimal(3,1) NOT NULL,
	`average_persuasion` decimal(3,1) NOT NULL,
	`average_structure` decimal(3,1) NOT NULL,
	`average_aggression` decimal(3,1) NOT NULL,
	`average_evidence` decimal(3,1) NOT NULL,
	`session_score` decimal(3,1) NOT NULL,
	`speech_count` int NOT NULL DEFAULT 0,
	`poi_count` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `scores_id` PRIMARY KEY(`id`)
);
