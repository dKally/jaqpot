ALTER TYPE "public"."transaction_type" ADD VALUE 'ROLLBACK';--> statement-breakpoint
ALTER TYPE "public"."transaction_type" ADD VALUE 'TOMBSTONE';--> statement-breakpoint
ALTER TABLE "casino_transactions" ADD COLUMN "response_cache" text;