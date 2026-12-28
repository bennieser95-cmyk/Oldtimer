CREATE TABLE "stufe" (
	"nutzer_id" text PRIMARY KEY NOT NULL,
	"test_bis" timestamp (3) with time zone,
	"abo_bis" timestamp (3) with time zone,
	"einmal_am" timestamp (3) with time zone
);
--> statement-breakpoint
ALTER TABLE "stufe" ADD CONSTRAINT "stufe_nutzer_id_user_id_fk" FOREIGN KEY ("nutzer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;