"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  combinations,
  traitsToCombinations,
  traitsToTroops,
  troops,
  troopsToCombinations,
} from "@/db/schema/tables";
import { getNullableText } from "@/lib/utils";

import { checkAuth } from "./auth";

export async function createTroop(data: {
  name: string;
  simplifiedName: string;
  description: string | null;
  elixir: number;
  isUnlockable: boolean;
  traitIds: number[];
  imageUrl: string;
}) {
  await checkAuth();

  const [newTroop] = await db
    .insert(troops)
    .values({
      name: data.name,
      simplifiedName: data.simplifiedName,
      description: getNullableText(data.description),
      elixir: data.elixir,
      isUnlockable: data.isUnlockable,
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
    description: string | null;
    elixir: number;
    isUnlockable: boolean;
    traitIds: number[];
    imageUrl?: string | null;
  },
) {
  await checkAuth();

  await db
    .update(troops)
    .set({
      name: data.name,
      simplifiedName: data.simplifiedName,
      description: getNullableText(data.description),
      elixir: data.elixir,
      isUnlockable: data.isUnlockable,
      imageUrl: data.imageUrl || undefined,
    })
    .where(eq(troops.id, id));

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

export async function setTroopHidden(id: number, isHidden: boolean) {
  await checkAuth();

  await db.update(troops).set({ isHidden }).where(eq(troops.id, id));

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
