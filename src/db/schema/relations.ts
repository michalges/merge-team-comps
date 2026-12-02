import { relations } from "drizzle-orm";

import {
  combinations,
  traits,
  traitsToCombinations,
  traitsToTroops,
  troops,
  troopsToCombinations,
} from "./tables";

export const traitsRelations = relations(traits, ({ many }) => ({
  traitsToTroops: many(traitsToTroops),
}));

export const troopsRelations = relations(troops, ({ many }) => ({
  traitsToTroops: many(traitsToTroops),
  troopsToCombinations: many(troopsToCombinations),
}));

export const combinationsRelations = relations(combinations, ({ many }) => ({
  troopsToCombinations: many(troopsToCombinations),
  traitsToCombinations: many(traitsToCombinations),
}));

export const traitsToTroopsRelations = relations(traitsToTroops, ({ one }) => ({
  troop: one(troops, {
    fields: [traitsToTroops.troopId],
    references: [troops.id],
  }),
  trait: one(traits, {
    fields: [traitsToTroops.traitId],
    references: [traits.id],
  }),
}));

export const troopsToCombinationsRelations = relations(
  troopsToCombinations,
  ({ one }) => ({
    combination: one(combinations, {
      fields: [troopsToCombinations.combinationId],
      references: [combinations.id],
    }),
    troop: one(troops, {
      fields: [troopsToCombinations.troopId],
      references: [troops.id],
    }),
  }),
);

export const traitsToCombinationsRelations = relations(
  traitsToCombinations,
  ({ one }) => ({
    trait: one(traits, {
      fields: [traitsToCombinations.traitId],
      references: [traits.id],
    }),
    combination: one(combinations, {
      fields: [traitsToCombinations.combinationId],
      references: [combinations.id],
    }),
  }),
);
