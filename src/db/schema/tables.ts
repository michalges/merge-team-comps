import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  serial,
  text,
} from "drizzle-orm/pg-core";

export const traits = pgTable("traits", {
  id: serial().primaryKey(),

  name: text().notNull(),
  simplifiedName: text("simplified_name").notNull(),

  description: text(),
  descriptionActive: text("description_active"),
  descriptionMaxed: text("description_maxed"),

  maxCount: integer("max_count").notNull(),
  color: text().notNull(),

  imageUrl: text("image_url").notNull(),
  whiteImageUrl: text("white_image_url").notNull(),

  isHidden: boolean("is_hidden").notNull().default(false),
});

export const troops = pgTable("troops", {
  id: serial().primaryKey(),

  name: text().notNull(),
  simplifiedName: text("simplified_name").notNull(),

  description: text(),

  elixir: integer().notNull(),

  imageUrl: text("image_url").notNull(),

  isHidden: boolean("is_hidden").notNull().default(false),
  isUnlockable: boolean("is_unlockable").notNull().default(false),
});

export const combinations = pgTable(
  "combinations",
  {
    id: serial().primaryKey(),
    teamSize: integer("team_size").notNull(),
    elixir: numeric({ precision: 10, scale: 2 }).notNull(),
  },
  (table) => [
    index("size_idx").on(table.teamSize),
    index("elixir_idx").on(table.elixir),
  ],
);

export const traitsToTroops = pgTable(
  "traits_to_troops",
  {
    traitId: integer("trait_id")
      .notNull()
      .references(() => traits.id),
    troopId: integer("troop_id")
      .notNull()
      .references(() => troops.id),
  },
  (table) => [primaryKey({ columns: [table.traitId, table.troopId] })],
);

export const troopsToCombinations = pgTable(
  "troops_to_combinations",
  {
    troopId: integer("troop_id")
      .notNull()
      .references(() => troops.id),
    combinationId: integer("combination_id")
      .notNull()
      .references(() => combinations.id),
  },
  (table) => [
    primaryKey({ columns: [table.troopId, table.combinationId] }),
    index("troops_combination_idx").on(table.combinationId),
  ],
);

export const traitsToCombinations = pgTable(
  "traits_to_combinations",
  {
    traitId: integer("trait_id")
      .notNull()
      .references(() => traits.id),
    combinationId: integer("combination_id")
      .notNull()
      .references(() => combinations.id),
    traitCount: integer().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.traitId, table.combinationId],
    }),
    index("trait_combination_idx").on(
      table.combinationId,
      table.traitId,
      table.traitCount,
    ),
  ],
);
