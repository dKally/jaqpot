ALTER TABLE "casino_wallets" ADD COLUMN "currency" text DEFAULT 'BRL' NOT NULL;--> statement-breakpoint
ALTER TABLE "provider_bets" ADD COLUMN "casino_balance_after" bigint;--> statement-breakpoint
ALTER TABLE "provider_game_rounds" ADD COLUMN "total_bet_amount" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "provider_game_rounds" ADD COLUMN "total_payout_amount" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "provider_game_rounds" ADD COLUMN "currency" text DEFAULT 'BRL' NOT NULL;