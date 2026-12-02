"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  combinations,
  traitsToCombinations,
  traitsToTroops,
  troops,
  troopsToCombinations,
} from "@/db/schema/tables";
import { checkAuth } from "./auth";

export async function createTroop(data: {
  name: string;
  simplifiedName: string;
  description: string;
  elixir: number;
  orbOnly: boolean;
  traitIds: number[];
  imageUrl: string;
}) {
  await checkAuth();

  const [newTroop] = await db
    .insert(troops)
    .values({
      name: data.name,
      simplifiedName: data.simplifiedName,
      description: data.description,
      elixir: data.elixir,
      orbOnly: data.orbOnly,
      imageUrl: data.imageUrl,
    })
    .returning();

  if (data.traitIds.length > 0) {
    await db.insert(traitsToTroops).values(
      data.traitIds.map((traitId) => ({
        troopId: newTroop.id,
        traitId,
      })),
    );
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return newTroop;
}

export async function updateTroop(
  id: number,
  data: {
    name: string;
    simplifiedName: string;
    description: string;
    elixir: number;
    orbOnly: boolean;
    traitIds: number[];
    imageUrl?: string | null;
  },
) {
  await checkAuth();

  const existing = await db.query.troops.findFirst({
    where: eq(troops.id, id),
    columns: { orbOnly: true },
  });

  await db
    .update(troops)
    .set({
      name: data.name,
      simplifiedName: data.simplifiedName,
      description: data.description,
      elixir: data.elixir,
      orbOnly: data.orbOnly,
      imageUrl: data.imageUrl || undefined,
    })
    .where(eq(troops.id, id));

  // Keep the precomputed orb troop counts in sync without a full regeneration
  if (existing && existing.orbOnly !== data.orbOnly) {
    const delta = data.orbOnly ? 1 : -1;
    await db
      .update(combinations)
      .set({
        orbTroopCount: sql`${combinations.orbTroopCount} + ${delta}`,
      })
      .where(
        inArray(
          combinations.id,
          db
            .select({ id: troopsToCombinations.combinationId })
            .from(troopsToCombinations)
            .where(eq(troopsToCombinations.troopId, id)),
        ),
      );
  }

  await db.delete(traitsToTroops).where(eq(traitsToTroops.troopId, id));
  if (data.traitIds.length > 0) {
    await db.insert(traitsToTroops).values(
      data.traitIds.map((traitId) => ({
        troopId: id,
        traitId,
      })),
    );
  }

  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteTroop(id: number) {
  await checkAuth();

  const combinationsToDelete = await db
    .select({ id: troopsToCombinations.combinationId })
    .from(troopsToCombinations)
    .where(eq(troopsToCombinations.troopId, id));

  if (combinationsToDelete.length > 0) {
    const combinationIds = combinationsToDelete.map(
      (combination) => combination.id,
    );

    await db
      .delete(traitsToCombinations)
      .where(inArray(traitsToCombinations.combinationId, combinationIds));
    await db
      .delete(troopsToCombinations)
      .where(inArray(troopsToCombinations.combinationId, combinationIds));

    await db
      .delete(combinations)
      .where(inArray(combinations.id, combinationIds));
  }

  await db.delete(traitsToTroops).where(eq(traitsToTroops.troopId, id));
  await db.delete(troops).where(eq(troops.id, id));

  revalidatePath("/admin");
  revalidatePath("/");
}
