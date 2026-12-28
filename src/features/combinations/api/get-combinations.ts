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
  lte,
  notExists,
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

  function whereClause() {
    if (!options) {
      return undefined;
    }
    const conditions: SQL[] = [];
    const bonusTraits = options.filters?.bonusTraits || [];

    if (options.filters?.teamSize) {
      conditions.push(eq(combinations.teamSize, options.filters.teamSize));
    }

    const effectiveCountSql = bonusTraits.reduce(
      (countSql, trait) =>
        sql<number>`${countSql} + (CASE WHEN ${eq(traitsToCombinations.traitId, trait.id)} THEN ${trait.count}::int ELSE 0 END)`,
      sql<number>`${traitsToCombinations.traitCount}`,
    );

    /** Counts bonus traits in range that no troop in the combination has. */
    function getBonusOnlyTraitCountSql(
      minTraitCount: number,
      maxTraitCount: number,
    ) {
      const traitIdsInRange = bonusTraits
        .filter(
          (trait) =>
            trait.count >= minTraitCount && trait.count <= maxTraitCount,
        )
        .map((trait) => trait.id);

      if (traitIdsInRange.length === 0) {
        return sql<number>`0`;
      }

      const presentTraitCountSubquery = db
        .select({ value: count() })
        .from(traitsToCombinations)
        .where(
          and(
            eq(traitsToCombinations.combinationId, combinations.id),
            inArray(traitsToCombinations.traitId, traitIdsInRange),
          ),
        );

      return sql<number>`${traitIdsInRange.length}::int - ${presentTraitCountSubquery}`;
    }

    function hasTraitQuantityInRange(
      requiredQuantity: number,
      minTraitCount: number,
      maxTraitCount = Infinity,
    ) {
      const traitCountSubquery = db
        .select({ value: count() })
        .from(traitsToCombinations)
        .where(
          and(
            eq(traitsToCombinations.combinationId, combinations.id),
            gte(effectiveCountSql, minTraitCount),
            Number.isFinite(maxTraitCount)
              ? lte(effectiveCountSql, maxTraitCount)
              : undefined,
          ),
        );

      return sql`${traitCountSubquery} + ${getBonusOnlyTraitCountSql(minTraitCount, maxTraitCount)} >= ${requiredQuantity}`;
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
        const bonusCount =
          bonusTraits.find((bonusTrait) => bonusTrait.id === trait.id)?.count ??
          0;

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
      conditions.push(
        hasTraitQuantityInRange(options.filters.minActive2Traits, 2, 3),
      );
    }

    if (options.filters?.minActive4Traits) {
      conditions.push(
        hasTraitQuantityInRange(options.filters.minActive4Traits, 4),
      );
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

  const bonusTraitCounts = new Map(
    options?.filters?.bonusTraits.map((trait) => [trait.id, trait.count]),
  );
  const bonusTraitsData =
    bonusTraitCounts.size > 0
      ? await db.query.traits.findMany({
          where: inArray(traits.id, [...bonusTraitCounts.keys()]),
        })
      : [];

  const formattedData = rawData.map((combination) => {
    const existingTraits = combination.traitsToCombinations.map(
      (joinEntry) => ({
        ...joinEntry.trait,
        traitCount:
          joinEntry.traitCount +
          (bonusTraitCounts.get(joinEntry.trait.id) ?? 0),
      }),
    );

    const existingTraitIds = new Set(existingTraits.map((trait) => trait.id));
    const bonusOnlyTraits = bonusTraitsData
      .filter((trait) => !existingTraitIds.has(trait.id))
      .map((trait) => ({
        ...trait,
        traitCount: bonusTraitCounts.get(trait.id) ?? 0,
      }));

    return {
      id: combination.id,
      teamSize: combination.teamSize,
      elixir: combination.elixir,

      troops: combination.troopsToCombinations.map((joinEntry) => ({
        id: joinEntry.troop.id,
        name: joinEntry.troop.name,
        simplifiedName: joinEntry.troop.simplifiedName,
        description: joinEntry.troop.description,
        elixir: joinEntry.troop.elixir,
        imageUrl: joinEntry.troop.imageUrl,
        isHidden: joinEntry.troop.isHidden,
        isUnlockable: joinEntry.troop.isUnlockable,
        traits: joinEntry.troop.traitsToTroops
          .map((link) => link.trait)
          .filter((trait) => !trait.isHidden),
      })),

      traits: [...existingTraits, ...bonusOnlyTraits],
    };
  });

  return {
    data: formattedData,
    meta: { page, pageSize, totalItems, totalPages },
  };
}
