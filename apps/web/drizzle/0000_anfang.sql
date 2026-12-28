CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp (3) with time zone,
	"refresh_token_expires_at" timestamp (3) with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "aufgabe" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erstellt_am" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"fahrzeug_id" uuid NOT NULL,
	"titel" text NOT NULL,
	"beschreibung" text,
	"bereich" text NOT NULL,
	"prioritaet" text NOT NULL,
	"faellig_am" date,
	"erledigt_am" date
);
--> statement-breakpoint
CREATE TABLE "bild" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erstellt_am" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"fahrzeug_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"breite" integer NOT NULL,
	"hoehe" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dokument" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erstellt_am" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"fahrzeug_id" uuid NOT NULL,
	"titel" text NOT NULL,
	"art" text NOT NULL,
	"dateiname" text NOT NULL,
	"mime" text NOT NULL,
	"groesse" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fahrzeug" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erstellt_am" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"nutzer_id" text NOT NULL,
	"marke" text NOT NULL,
	"modell" text NOT NULL,
	"km_stand" integer NOT NULL,
	"kraftstoff" text NOT NULL,
	"kennzeichen" text,
	"baujahr" integer,
	"erstzulassung" date,
	"fin" text,
	"farbe" text,
	"zustand" text,
	"getriebe" text,
	"leistung_ps" integer,
	"hubraum_ccm" integer,
	"zylinder" integer,
	"saison_von" integer,
	"saison_bis" integer,
	"notizen" text,
	"tankvolumen_l" double precision,
	"tankstand_pct" integer,
	"reifen_groesse" text,
	"druck_soll_vorne" double precision,
	"druck_soll_hinten" double precision,
	"druck_ist_vorne" double precision,
	"druck_ist_hinten" double precision,
	"druck_gemessen_am" date,
	"reifen_baujahr_vorne" integer,
	"reifen_baujahr_hinten" integer,
	"motorcode" text,
	"motor_baujahr" integer,
	"motor_km" integer,
	"motor_ueberholt_am" date,
	"oel_sorte" text,
	"oelwechsel_am" date,
	"oelwechsel_km" integer,
	"oel_intervall_km" integer,
	"oel_intervall_monate" integer,
	"hu_faellig_am" date
);
--> statement-breakpoint
CREATE TABLE "kosten" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erstellt_am" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"fahrzeug_id" uuid NOT NULL,
	"datum" date NOT NULL,
	"kategorie" text NOT NULL,
	"betrag_cent" integer NOT NULL,
	"beschreibung" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "tankung" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erstellt_am" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"fahrzeug_id" uuid NOT NULL,
	"datum" date NOT NULL,
	"km_stand" integer NOT NULL,
	"liter" double precision NOT NULL,
	"betrag_cent" integer NOT NULL,
	"vollgetankt" boolean NOT NULL,
	"tankstelle" text,
	"notiz" text
);
--> statement-breakpoint
CREATE TABLE "termin" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erstellt_am" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"fahrzeug_id" uuid NOT NULL,
	"titel" text NOT NULL,
	"art" text NOT NULL,
	"datum" date NOT NULL,
	"uhrzeit" text,
	"ort" text,
	"erinnerung_tage" integer,
	"erledigt" boolean NOT NULL,
	"notiz" text
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aufgabe" ADD CONSTRAINT "aufgabe_fahrzeug_id_fahrzeug_id_fk" FOREIGN KEY ("fahrzeug_id") REFERENCES "public"."fahrzeug"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bild" ADD CONSTRAINT "bild_fahrzeug_id_fahrzeug_id_fk" FOREIGN KEY ("fahrzeug_id") REFERENCES "public"."fahrzeug"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dokument" ADD CONSTRAINT "dokument_fahrzeug_id_fahrzeug_id_fk" FOREIGN KEY ("fahrzeug_id") REFERENCES "public"."fahrzeug"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fahrzeug" ADD CONSTRAINT "fahrzeug_nutzer_id_user_id_fk" FOREIGN KEY ("nutzer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kosten" ADD CONSTRAINT "kosten_fahrzeug_id_fahrzeug_id_fk" FOREIGN KEY ("fahrzeug_id") REFERENCES "public"."fahrzeug"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tankung" ADD CONSTRAINT "tankung_fahrzeug_id_fahrzeug_id_fk" FOREIGN KEY ("fahrzeug_id") REFERENCES "public"."fahrzeug"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "termin" ADD CONSTRAINT "termin_fahrzeug_id_fahrzeug_id_fk" FOREIGN KEY ("fahrzeug_id") REFERENCES "public"."fahrzeug"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_index" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "aufgabe_fahrzeug_id_index" ON "aufgabe" USING btree ("fahrzeug_id");--> statement-breakpoint
CREATE INDEX "bild_fahrzeug_id_index" ON "bild" USING btree ("fahrzeug_id");--> statement-breakpoint
CREATE INDEX "dokument_fahrzeug_id_index" ON "dokument" USING btree ("fahrzeug_id");--> statement-breakpoint
CREATE INDEX "fahrzeug_nutzer_id_index" ON "fahrzeug" USING btree ("nutzer_id");--> statement-breakpoint
CREATE INDEX "kosten_fahrzeug_id_index" ON "kosten" USING btree ("fahrzeug_id");--> statement-breakpoint
CREATE INDEX "session_user_id_index" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tankung_fahrzeug_id_index" ON "tankung" USING btree ("fahrzeug_id");--> statement-breakpoint
CREATE INDEX "termin_fahrzeug_id_index" ON "termin" USING btree ("fahrzeug_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_index" ON "verification" USING btree ("identifier");