CREATE TABLE "combinations" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_size" integer NOT NULL,
	"elixir" numeric(10, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "traits" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"simplified_name" text NOT NULL,
	"description" text NOT NULL,
	"description_active" text,
	"description_maxed" text NOT NULL,
	"max_count" integer NOT NULL,
	"color" text NOT NULL,
	"image_url" text NOT NULL,
	"white_image_url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "traits_to_combinations" (
	"trait_id" integer NOT NULL,
	"combination_id" integer NOT NULL,
	"traitCount" integer NOT NULL,
	CONSTRAINT "traits_to_combinations_trait_id_combination_id_pk" PRIMARY KEY("trait_id","combination_id")
);
--> statement-breakpoint
CREATE TABLE "traits_to_troops" (
	"trait_id" integer NOT NULL,
	"troop_id" integer NOT NULL,
	CONSTRAINT "traits_to_troops_trait_id_troop_id_pk" PRIMARY KEY("trait_id","troop_id")
);
--> statement-breakpoint
CREATE TABLE "troops" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"simplified_name" text NOT NULL,
	"description" text NOT NULL,
	"elixir" integer NOT NULL,
	"image_url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "troops_to_combinations" (
	"troop_id" integer NOT NULL,
	"combination_id" integer NOT NULL,
	CONSTRAINT "troops_to_combinations_troop_id_combination_id_pk" PRIMARY KEY("troop_id","combination_id")
);
--> statement-breakpoint
ALTER TABLE "traits_to_combinations" ADD CONSTRAINT "traits_to_combinations_trait_id_traits_id_fk" FOREIGN KEY ("trait_id") REFERENCES "public"."traits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traits_to_combinations" ADD CONSTRAINT "traits_to_combinations_combination_id_combinations_id_fk" FOREIGN KEY ("combination_id") REFERENCES "public"."combinations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traits_to_troops" ADD CONSTRAINT "traits_to_troops_trait_id_traits_id_fk" FOREIGN KEY ("trait_id") REFERENCES "public"."traits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traits_to_troops" ADD CONSTRAINT "traits_to_troops_troop_id_troops_id_fk" FOREIGN KEY ("troop_id") REFERENCES "public"."troops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "troops_to_combinations" ADD CONSTRAINT "troops_to_combinations_troop_id_troops_id_fk" FOREIGN KEY ("troop_id") REFERENCES "public"."troops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "troops_to_combinations" ADD CONSTRAINT "troops_to_combinations_combination_id_combinations_id_fk" FOREIGN KEY ("combination_id") REFERENCES "public"."combinations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "size_idx" ON "combinations" USING btree ("team_size");--> statement-breakpoint
CREATE INDEX "elixir_idx" ON "combinations" USING btree ("elixir");--> statement-breakpoint
CREATE INDEX "trait_combination_idx" ON "traits_to_combinations" USING btree ("combination_id","trait_id","traitCount");--> statement-breakpoint
CREATE INDEX "troops_combination_idx" ON "troops_to_combinations" USING btree ("combination_id");