import { count, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  combinations,
  traitsToCombinations,
  troops,
  troopsToCombinations,
} from "@/db/schema/tables";
import { COMBINATION_SIZES } from "@/lib/constants";
import { logger } from "@/lib/logger";

const BATCH_SIZE = 1000;
const GENERATION_LOCK_KEY = 4_217_001;

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

type GenerationTroop = { id: number; elixir: number; traitIds: number[] };

export type CombinationsGenerationProgress = {
  currentSize: number;
  insertedCount: number;
  totalCount: number;
};

export function* iterateCombinations<T>(
  items: T[],
  size: number,
): Generator<T[]> {
  if (size > items.length) {
    return;
  }

  const indices = Array.from({ length: size }, (_, i) => i);

  function getLastAdvanceablePosition() {
    let position = size - 1;
    while (
      position >= 0 &&
      indices[position] === items.length - size + position
    ) {
      position--;
    }
    return position;
  }

  while (true) {
    yield indices.map((index) => items[index]);

    const position = getLastAdvanceablePosition();
    if (position < 0) {
      return;
    }

    indices[position]++;
    for (let i = position + 1; i < size; i++) {
      indices[i] = indices[i - 1] + 1;
    }
  }
}

function* iterateBatches<T>(
  iterable: Iterable<T>,
  batchSize: number,
): Generator<T[]> {
  let batch: T[] = [];
  for (const item of iterable) {
    batch.push(item);
    if (batch.length === batchSize) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) {
    yield batch;
  }
}

function getBinomialCoefficient(setSize: number, subsetSize: number) {
  if (subsetSize > setSize) {
    return 0;
  }
  let coefficient = 1;
  for (let i = 1; i <= subsetSize; i++) {
    coefficient = (coefficient * (setSize - subsetSize + i)) / i;
  }
  return Math.round(coefficient);
}

function getElapsedSeconds(start: number) {
  return ((performance.now() - start) / 1000).toFixed(1);
}

async function acquireGenerationLock(tx: Transaction) {
  const [lockRow] = await tx.execute<{ acquired: boolean }>(
    sql`select pg_try_advisory_xact_lock(${GENERATION_LOCK_KEY}) as acquired`,
  );
  if (!lockRow?.acquired) {
    throw new Error("Combinations generation is already running");
  }
}

async function getGenerationTroops(tx: Transaction) {
  const dbTroops = await tx.query.troops.findMany({
    columns: { id: true, elixir: true },
    where: eq(troops.isHidden, false),
    with: {
      traitsToTroops: {
        columns: { traitId: true },
        with: { trait: { columns: { isHidden: true } } },
      },
    },
    orderBy: troops.id,
  });

  return dbTroops.map((troop): GenerationTroop => ({
    id: troop.id,
    elixir: troop.elixir,
    traitIds: troop.traitsToTroops
      .filter((link) => !link.trait.isHidden)
      .map((link) => link.traitId),
  }));
}

async function deleteAllCombinations(tx: Transaction) {
  await tx.delete(traitsToCombinations);
  await tx.delete(troopsToCombinations);
  await tx.delete(combinations);
}

function getTraitCounts(combinationTroops: GenerationTroop[]) {
  const traitCounts = new Map<number, number>();
  for (const troop of combinationTroops) {
    for (const traitId of troop.traitIds) {
      traitCounts.set(traitId, (traitCounts.get(traitId) ?? 0) + 1);
    }
  }
  return traitCounts;
}

async function insertCombinationsBatch(
  tx: Transaction,
  batch: GenerationTroop[][],
  size: number,
) {
  const insertedCombinations = await tx
    .insert(combinations)
    .values(
      batch.map((combinationTroops) => ({
        elixir: (
          combinationTroops.reduce((sum, troop) => sum + troop.elixir, 0) / size
        ).toFixed(2),
        teamSize: size,
      })),
    )
    .returning({ id: combinations.id });

  if (insertedCombinations.length !== batch.length) {
    throw new Error(
      `Inserted ${insertedCombinations.length} combinations, expected ${batch.length}`,
    );
  }

  const troopLinkRows = insertedCombinations.flatMap(({ id }, index) =>
    batch[index].map((troop) => ({ combinationId: id, troopId: troop.id })),
  );
  const traitLinkRows = insertedCombinations.flatMap(({ id }, index) =>
    Array.from(getTraitCounts(batch[index]), ([traitId, traitCount]) => ({
      combinationId: id,
      traitId,
      traitCount,
    })),
  );

  await tx.insert(troopsToCombinations).values(troopLinkRows);
  if (traitLinkRows.length > 0) {
    await tx.insert(traitsToCombinations).values(traitLinkRows);
  }
}

async function verifyGeneratedCounts(
  tx: Transaction,
  expectedCombinationCount: number,
  expectedTroopLinkCount: number,
) {
  const [[combinationCountRow], [troopLinkCountRow]] = await Promise.all([
    tx.select({ value: count() }).from(combinations),
    tx.select({ value: count() }).from(troopsToCombinations),
  ]);

  if (
    combinationCountRow?.value !== expectedCombinationCount ||
    troopLinkCountRow?.value !== expectedTroopLinkCount
  ) {
    throw new Error(
      `Generated counts mismatch: ${combinationCountRow?.value} combinations / ${troopLinkCountRow?.value} troop links, expected ${expectedCombinationCount} / ${expectedTroopLinkCount}`,
    );
  }
}

/**
 * Replaces all combinations in a single transaction: readers keep seeing the
 * previous data until commit, and any failure or interruption rolls back to it.
 * A concurrent run (from any process) is rejected via a Postgres advisory lock.
 * Aborting `signal` stops at the next batch and rolls back the same way.
 */
export async function regenerateCombinations({
  onProgress,
  signal,
}: {
  onProgress?: (progress: CombinationsGenerationProgress) => void;
  signal?: AbortSignal;
} = {}) {
  const generationStart = performance.now();

  await db.transaction(async (tx) => {
    await acquireGenerationLock(tx);

    const generationTroops = await getGenerationTroops(tx);
    const totalCount = COMBINATION_SIZES.reduce(
      (sum, size) =>
        sum + getBinomialCoefficient(generationTroops.length, size),
      0,
    );
    const expectedTroopLinkCount = COMBINATION_SIZES.reduce(
      (sum, size) =>
        sum + size * getBinomialCoefficient(generationTroops.length, size),
      0,
    );

    logger.info(
      `Generating ${totalCount} combinations for ${generationTroops.length} troops, sizes ${COMBINATION_SIZES.join(", ")}`,
    );

    signal?.throwIfAborted();
    await deleteAllCombinations(tx);

    let insertedCount = 0;
    for (const size of COMBINATION_SIZES) {
      const sizeStart = performance.now();
      onProgress?.({ currentSize: size, insertedCount, totalCount });

      for (const batch of iterateBatches(
        iterateCombinations(generationTroops, size),
        BATCH_SIZE,
      )) {
        signal?.throwIfAborted();
        await insertCombinationsBatch(tx, batch, size);
        insertedCount += batch.length;
        onProgress?.({ currentSize: size, insertedCount, totalCount });
      }

      logger.success(`Size ${size}: done in ${getElapsedSeconds(sizeStart)}s`);
    }

    await verifyGeneratedCounts(tx, totalCount, expectedTroopLinkCount);
  });

  logger.success(
    `Generated all combinations in ${getElapsedSeconds(generationStart)}s`,
  );
}
