import { db } from "@/db";
import {
  combinations,
  traitsToCombinations,
  troopsToCombinations,
} from "@/db/schema/tables";
import { COMBINATION_SIZES } from "@/lib/constants";
import { Troop } from "@/types";

const BATCH_SIZE = 1000;

/**
 * Yields every n-sized combination of `array` (in lexicographic order)
 * without materializing all of them at once.
 */
export function* iterateArrayCombinations<T>(
  array: T[],
  n: number,
  start = 0,
  prefix: T[] = [],
): Generator<T[]> {
  if (prefix.length === n) {
    yield [...prefix];
    return;
  }
  for (let i = start; i <= array.length - (n - prefix.length); i++) {
    prefix.push(array[i]);
    yield* iterateArrayCombinations(array, n, i + 1, prefix);
    prefix.pop();
  }
}

export function getArrayCombinations<T>(array: T[], n: number): T[][] {
  return Array.from(iterateArrayCombinations(array, n));
}

export async function generateAndSaveCombinations(
  dbTroops: Troop[],
  troopToTraitMap: Record<number, number[]>,
) {
  for (const size of COMBINATION_SIZES) {
    // Stream in batches: C(29, 7) alone is ~1.5M teams
    let chunk: Troop[][] = [];
    for (const combo of iterateArrayCombinations(dbTroops, size)) {
      chunk.push(combo);
      if (chunk.length === BATCH_SIZE) {
        await saveCombinationsBatch(chunk, size, troopToTraitMap);
        chunk = [];
      }
    }
    if (chunk.length > 0) {
      await saveCombinationsBatch(chunk, size, troopToTraitMap);
    }
  }
}

async function saveCombinationsBatch(
  chunk: Troop[][],
  size: number,
  troopToTraitMap: Record<number, number[]>,
) {
  const combinationValues = chunk.map((combo) => {
    const avgElixir =
      combo.reduce((acc, troop) => acc + troop.elixir, 0) / size;
    const orbTroopCount = combo.filter((troop) => troop.orbOnly).length;

    return {
      elixir: avgElixir.toFixed(2),
      teamSize: size,
      orbTroopCount,
    };
  });

  const insertedCombinations = await db
    .insert(combinations)
    .values(combinationValues)
    .returning({ id: combinations.id });

  const troopLinksToInsert: { combinationId: number; troopId: number }[] = [];
  const traitLinksToInsert: {
    combinationId: number;
    traitId: number;
    traitCount: number;
  }[] = [];

  insertedCombinations.forEach((insertedRow, index) => {
    const combinationId = insertedRow.id;
    const originalTroops = chunk[index];

    originalTroops.forEach((troop) => {
      troopLinksToInsert.push({
        combinationId,
        troopId: troop.id,
      });
    });

    const traitCounts = new Map<number, number>();
    originalTroops.forEach((troop) => {
      const traits = troopToTraitMap[troop.id] || [];
      traits.forEach((tId) => {
        traitCounts.set(tId, (traitCounts.get(tId) || 0) + 1);
      });
    });

    traitCounts.forEach((count, traitId) => {
      traitLinksToInsert.push({
        combinationId,
        traitId,
        traitCount: count,
      });
    });
  });

  if (troopLinksToInsert.length > 0) {
    await db.insert(troopsToCombinations).values(troopLinksToInsert);
  }

  if (traitLinksToInsert.length > 0) {
    await db.insert(traitsToCombinations).values(traitLinksToInsert);
  }
}
