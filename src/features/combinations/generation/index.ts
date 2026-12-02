import { db } from "@/db";
import {
  combinations,
  traitsToCombinations,
  troopsToCombinations,
} from "@/db/schema/tables";
import { COMBINATION_SIZES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { Troop } from "@/types";

export function getArrayCombinations<T>(array: T[], n: number): T[][] {
  if (n === 0) {
    return [[]];
  }
  if (array.length === 0) {
    return [];
  }
  const [first, ...rest] = array;
  const withFirst = getArrayCombinations(rest, n - 1).map((combination) => [
    first,
    ...combination,
  ]);
  const withoutFirst = getArrayCombinations(rest, n);
  return [...withFirst, ...withoutFirst];
}

function getElapsedSeconds(start: number) {
  return ((performance.now() - start) / 1000).toFixed(1);
}

export async function generateAndSaveCombinations(
  dbTroops: Troop[],
  troopToTraitMap: Record<number, number[]>,
) {
  const generationStart = performance.now();
  logger.info(
    `Generating combinations for ${dbTroops.length} troops, sizes ${COMBINATION_SIZES.join(", ")}`,
  );

  for (const size of COMBINATION_SIZES) {
    const sizeStart = performance.now();
    const currentCombinations = getArrayCombinations(dbTroops, size);
    logger.info(
      `Size ${size}: inserting ${currentCombinations.length} combinations`,
    );

    const BATCH_SIZE = 1000;

    for (let i = 0; i < currentCombinations.length; i += BATCH_SIZE) {
      const chunk = currentCombinations.slice(i, i + BATCH_SIZE);
      const combinationValues = chunk.map((combo) => {
        const avgElixir =
          combo.reduce((acc, troop) => acc + troop.elixir, 0) / size;

        return {
          elixir: avgElixir.toFixed(2),
          teamSize: size,
        };
      });

      const insertedCombinations = await db
        .insert(combinations)
        .values(combinationValues)
        .returning({ id: combinations.id });

      const troopLinksToInsert: { combinationId: number; troopId: number }[] =
        [];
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

    logger.success(`Size ${size}: done in ${getElapsedSeconds(sizeStart)}s`);
  }

  logger.success(
    `Generated all combinations in ${getElapsedSeconds(generationStart)}s`,
  );
}
