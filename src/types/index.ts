import { InferSelectModel } from "drizzle-orm";

import { schema } from "@/db";

export type Troop = InferSelectModel<typeof schema.troops>;
export type Trait = InferSelectModel<typeof schema.traits>;
export type Combination = InferSelectModel<typeof schema.combinations>;

export type TroopWithTraits = Troop & { traits?: Trait[] };
export type CombinationWithRelations = Combination & {
  troops?: TroopWithTraits[];
  traits?: (Trait & { traitCount: number })[];
};

export type RequiredTrait = { id: number; count: number };
/** A trait added from outside the team (ruler, emblem, dummy); can stack */
export type BonusTrait = { id: number; count: number };
export interface Filters {
  teamSize: number;
  minActive2Traits: number | null;
  minActive4Traits: number | null;
  minActive6Traits: number | null;
  /** Max. number of orb-only troops in a comp, null = no limit */
  maxOrbTroops: number | null;
  bonusTraits: BonusTrait[];
  requiredTraits: RequiredTrait[];
  requiredTroops: number[];
  bannedTroops: number[];
  selectedTeam: number[];
}
export type SortableFieldKey = "id" | "elixir";
export type SortDirection = "asc" | "desc";
export interface Sorting {
  field: SortableFieldKey;
  direction: SortDirection;
}

export type TraitActivation = "Banned" | "Inactive" | "Active" | "Maxed";
