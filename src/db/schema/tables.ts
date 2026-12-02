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

  description: text().notNull(),
  descriptionActive: text("description_active"),
  descriptionMaxed: text("description_maxed").notNull(),

  maxCount: integer("max_count").notNull(),
  color: text().notNull(),

  imageUrl: text("image_url").notNull(),
  whiteImageUrl: text("white_image_url").notNull(),
});

export const troops = pgTable("troops", {
  id: serial().primaryKey(),

  name: text().notNull(),
  simplifiedName: text("simplified_name").notNull(),

  description: text().notNull(),

  elixir: integer().notNull(),

  // Not offered in the normal shop, only unlockable through orb / Ruler Quest rewards
  orbOnly: boolean("orb_only").notNull().default(false),

  imageUrl: text("image_url").notNull(),
});

export const combinations = pgTable(
  "combinations",
  {
    id: serial().primaryKey(),
    teamSize: integer("team_size").notNull(),
    elixir: numeric({ precision: 10, scale: 2 }).notNull(),
    orbTroopCount: integer("orb_troop_count").notNull().default(0),
  },
  (table) => [
    index("size_idx").on(table.teamSize),
    index("elixir_idx").on(table.elixir),
    index("orb_troop_count_idx").on(table.orbTroopCount),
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
    // "comps with >= N of trait X" without reading every row of trait X
    index("trait_count_combination_idx").on(
      table.traitId,
      table.traitCount,
      table.combinationId,
    ),
  ],
);
