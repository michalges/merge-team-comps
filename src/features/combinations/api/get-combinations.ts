//TODO: cleanup
"use server";

import {
  SQL,
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  inArray,
  lt,
  lte,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import { PgColumn } from "drizzle-orm/pg-core";

import { db } from "@/db";
import {
  combinations,
  traits,
  traitsToCombinations,
  troopsToCombinations,
} from "@/db/schema/tables";
import { Filters, Sorting } from "@/types";

export async function getCombinations(options?: {
  filters?: Filters;
  sorting?: Sorting;
  pagination?: {
    page?: number;
    pageSize?: number;
  };
}) {
  const page = options?.pagination?.page || 1;
  const pageSize = options?.pagination?.pageSize || 10;
  const offset = (page - 1) * pageSize;

  const bonusTraits = (options?.filters?.bonusTraits || []).filter(
    (bonus) => bonus.count > 0,
  );
  const bonusCountById = new Map(
    bonusTraits.map((bonus) => [bonus.id, bonus.count]),
  );
  const bonusTraitsData =
    bonusTraits.length > 0
      ? await db.query.traits.findMany({
          where: inArray(traits.id, [...bonusCountById.keys()]),
        })
      : [];
  const usesTierFilters = Boolean(
    options?.filters?.minActive2Traits ||
    options?.filters?.minActive4Traits ||
    options?.filters?.minActive6Traits,
  );
  const traitCaps = usesTierFilters
    ? await db.select({ id: traits.id, maxCount: traits.maxCount }).from(traits)
    : [];

  function whereClause() {
    if (!options) {
      return undefined;
    }
    const conditions: SQL[] = [];

    if (options.filters?.teamSize) {
      conditions.push(eq(combinations.teamSize, options.filters.teamSize));
    }

    const maxOrbTroops = options.filters?.maxOrbTroops;
    if (maxOrbTroops !== null && maxOrbTroops !== undefined) {
      conditions.push(lte(combinations.orbTroopCount, maxOrbTroops));
    }

    // Plain column without bonus traits, so Postgres can use "traitCount" in
    // index conditions (an expression like `"traitCount" + 0` can't)
    const effectiveCountSql =
      bonusTraits.length > 0
        ? sql<number>`(${traitsToCombinations.traitCount} + CASE ${sql.join(
            bonusTraits.map(
              (bonus) =>
                sql`WHEN ${traitsToCombinations.traitId} = ${bonus.id} THEN ${bonus.count}::int`,
            ),
            sql` `,
          )} ELSE 0 END)`
        : sql<number>`${traitsToCombinations.traitCount}`;

    function reachesTier(traitCount: number, maxCount: number, tier: number) {
      return (
        traitCount >= tier &&
        maxCount >= tier &&
        (traitCount < tier + 2 || maxCount === tier)
      );
    }

    // Traits whose highest reached breakpoint is exactly `tier`. Breakpoints
    // are every 2 troops up to the trait's maxCount (see getTraitBreakpoints),
    // so a trait capped at 4 with 6 troops still counts as a 4-trait.
    function hasTraitsAtTier(requiredQuantity: number, tier: number) {
      // Caps are passed as constants instead of joining traits per row
      const cappedAtTier = traitCaps
        .filter((trait) => trait.maxCount === tier)
        .map((trait) => trait.id);
      const cappedAboveTier = traitCaps
        .filter((trait) => trait.maxCount > tier)
        .map((trait) => trait.id);
      const tierConditions = [
        cappedAtTier.length > 0
          ? and(
              inArray(traitsToCombinations.traitId, cappedAtTier),
              gte(effectiveCountSql, tier),
            )
          : undefined,
        cappedAboveTier.length > 0
          ? and(
              inArray(traitsToCombinations.traitId, cappedAboveTier),
              gte(effectiveCountSql, tier),
              lt(effectiveCountSql, tier + 2),
            )
          : undefined,
      ];

      const traitCountSubquery = db
        .select({ value: count() })
        .from(traitsToCombinations)
        .where(
          and(
            eq(traitsToCombinations.combinationId, combinations.id),
            or(...tierConditions) ?? sql`FALSE`,
          ),
        );

      // Bonus traits with no troops in the comp have no traits_to_combinations
      // row, but 2+ stacked copies can reach a tier on their own
      const bonusOnlyIds = traitCaps
        .filter((trait) =>
          reachesTier(bonusCountById.get(trait.id) ?? 0, trait.maxCount, tier),
        )
        .map((trait) => trait.id);

      if (bonusOnlyIds.length === 0) {
        return gte(traitCountSubquery, requiredQuantity);
      }

      const presentBonusSubquery = db
        .select({ value: count() })
        .from(traitsToCombinations)
        .where(
          and(
            eq(traitsToCombinations.combinationId, combinations.id),
            inArray(traitsToCombinations.traitId, bonusOnlyIds),
          ),
        );

      return gte(
        sql`(${traitCountSubquery}) + ${bonusOnlyIds.length}::int - (${presentBonusSubquery})`,
        requiredQuantity,
      );
    }

    if (options.filters?.requiredTroops?.length) {
      options.filters.requiredTroops.forEach((troop) =>
        conditions.push(
          exists(
            db
              .select()
              .from(troopsToCombinations)
              .where(
                and(
                  eq(troopsToCombinations.combinationId, combinations.id),
                  eq(troopsToCombinations.troopId, troop),
                ),
              ),
          ),
        ),
      );
    }

    if (options.filters?.bannedTroops?.length) {
      options.filters.bannedTroops.forEach((troop) =>
        conditions.push(
          notExists(
            db
              .select()
              .from(troopsToCombinations)
              .where(
                and(
                  eq(troopsToCombinations.combinationId, combinations.id),
                  eq(troopsToCombinations.troopId, troop),
                ),
              ),
          ),
        ),
      );
    }

    if (options.filters?.selectedTeam?.length) {
      options.filters.selectedTeam.forEach((troopId) =>
        conditions.push(
          notExists(
            db
              .select()
              .from(troopsToCombinations)
              .where(
                and(
                  eq(troopsToCombinations.combinationId, combinations.id),
                  eq(troopsToCombinations.troopId, troopId),
                ),
              ),
          ),
        ),
      );
    }

    if (options.filters?.requiredTraits?.length) {
      options.filters.requiredTraits.forEach((trait) => {
        const bonusCount = bonusCountById.get(trait.id) ?? 0;

        if (trait.count === 0) {
          if (bonusCount > 0) {
            conditions.push(sql`1=0`);
          } else {
            const traitExistsSubquery = db
              .select()
              .from(traitsToCombinations)
              .where(
                and(
                  eq(traitsToCombinations.combinationId, combinations.id),
                  eq(traitsToCombinations.traitId, trait.id),
                ),
              );
            conditions.push(notExists(traitExistsSubquery));
          }
          return;
        }

        const neededDbCount = trait.count - bonusCount;
        if (neededDbCount <= 0) {
          return; // Requirement already met by bonus
        }

        const traitExistsSubquery = db
          .select()
          .from(traitsToCombinations)
          .where(
            and(
              eq(traitsToCombinations.combinationId, combinations.id),
              eq(traitsToCombinations.traitId, trait.id),
              gte(traitsToCombinations.traitCount, neededDbCount),
            ),
          );

        conditions.push(exists(traitExistsSubquery));
      });
    }

    if (options.filters?.minActive2Traits) {
      conditions.push(hasTraitsAtTier(options.filters.minActive2Traits, 2));
    }

    if (options.filters?.minActive4Traits) {
      conditions.push(hasTraitsAtTier(options.filters.minActive4Traits, 4));
    }

    if (options.filters?.minActive6Traits) {
      conditions.push(hasTraitsAtTier(options.filters.minActive6Traits, 6));
    }

    return conditions.length > 0 ? and(...conditions) : undefined;
  }

  function orderByClause() {
    const { field = "id", direction = "asc" } = options?.sorting || {};
    const sortableColumns: Record<string, PgColumn | undefined> = {
      elixir: combinations.elixir,
      id: combinations.id,
    };
    const column = sortableColumns[field];
    if (!column) {
      return asc(combinations.id);
    }
    return direction === "desc" ? desc(column) : asc(column);
  }

  const idsQuery = db
    .select({ id: combinations.id })
    .from(combinations)
    .where(whereClause())
    .orderBy(orderByClause())
    .limit(pageSize)
    .offset(offset);

  const countQuery = db
    .select({ value: count() })
    .from(combinations)
    .where(whereClause());

  const [idsResult, totalResult] = await Promise.all([idsQuery, countQuery]);

  const totalItems = totalResult[0].value;
  const totalPages = Math.ceil(totalItems / pageSize);

  if (idsResult.length === 0) {
    return { data: [], meta: { page, pageSize, totalItems, totalPages } };
  }

  const targetedIds = idsResult.map((r) => r.id);

  const rawData = await db.query.combinations.findMany({
    where: inArray(combinations.id, targetedIds),
    orderBy: orderByClause(),
    with: {
      troopsToCombinations: {
        with: {
          troop: {
            with: {
              traitsToTroops: { with: { trait: true } },
            },
          },
        },
      },
      traitsToCombinations: { with: { trait: true } },
    },
  });

  const formattedData = rawData.map((combination) => {
    const bonusOnlyMap = new Map(bonusTraitsData.map((t) => [t.id, t]));

    const existingTraits = combination.traitsToCombinations.map((joinEntry) => {
      bonusOnlyMap.delete(joinEntry.trait.id);

      return {
        ...joinEntry.trait,
        traitCount:
          joinEntry.traitCount + (bonusCountById.get(joinEntry.trait.id) ?? 0),
      };
    });

    const bonusOnlyTraits = Array.from(bonusOnlyMap.values()).map((t) => ({
      ...t,
      traitCount: bonusCountById.get(t.id) ?? 0,
    }));

    return {
      id: combination.id,
      teamSize: combination.teamSize,
      elixir: combination.elixir,
      orbTroopCount: combination.orbTroopCount,

      troops: combination.troopsToCombinations.map((joinEntry) => ({
        id: joinEntry.troop.id,
        name: joinEntry.troop.name,
        simplifiedName: joinEntry.troop.simplifiedName,
        description: joinEntry.troop.description,
        elixir: joinEntry.troop.elixir,
        orbOnly: joinEntry.troop.orbOnly,
        imageUrl: joinEntry.troop.imageUrl,
        traits: joinEntry.troop.traitsToTroops.map((trait) => trait.trait),
      })),

      traits: [...existingTraits, ...bonusOnlyTraits],
    };
  });

  return {
    data: formattedData,
    meta: { page, pageSize, totalItems, totalPages },
  };
}
