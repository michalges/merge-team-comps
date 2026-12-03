"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  combinations,
  traits,
  traitsToCombinations,
  traitsToTroops,
  troopsToCombinations,
} from "@/db/schema/tables";
import { getNormalizedHexColor, getNullableText } from "@/lib/utils";

import { checkAuth } from "./auth";

function getValidatedColor(color: string) {
  const normalizedColor = getNormalizedHexColor(color);
  if (!normalizedColor) {
    throw new Error(`Invalid hex color: ${color}`);
  }
  return normalizedColor;
}

export async function createTrait(data: {
  name: string;
  simplifiedName: string;
  description: string | null;
  descriptionActive: string | null;
  descriptionMaxed: string | null;
  maxCount: number;
  color: string;
  imageUrl: string;
  whiteImageUrl: string;
}) {
  await checkAuth();

  const [newTrait] = await db
    .insert(traits)
    .values({
      name: data.name,
      simplifiedName: data.simplifiedName,
      description: getNullableText(data.description),
      descriptionActive: getNullableText(data.descriptionActive),
      descriptionMaxed: getNullableText(data.descriptionMaxed),
      maxCount: data.maxCount,
      color: getValidatedColor(data.color),
      imageUrl: data.imageUrl,
      whiteImageUrl: data.whiteImageUrl,
    })
    .returning();

  revalidatePath("/admin");
  revalidatePath("/");
  return newTrait;
}

export async function updateTrait(
  id: number,
  data: {
    name: string;
    simplifiedName: string;
    description: string | null;
    descriptionActive: string | null;
    descriptionMaxed: string | null;
    maxCount: number;
    color: string;
    imageUrl?: string | null;
    whiteImageUrl?: string | null;
  },
) {
  await checkAuth();

  await db
    .update(traits)
    .set({
      name: data.name,
      simplifiedName: data.simplifiedName,
      description: getNullableText(data.description),
      descriptionActive: getNullableText(data.descriptionActive),
      descriptionMaxed: getNullableText(data.descriptionMaxed),
      maxCount: data.maxCount,
      color: getValidatedColor(data.color),
      imageUrl: data.imageUrl || undefined,
      whiteImageUrl: data.whiteImageUrl || undefined,
    })
    .where(eq(traits.id, id));

  revalidatePath("/admin");
  revalidatePath("/");
}

export async function setTraitHidden(id: number, isHidden: boolean) {
  await checkAuth();

  await db.update(traits).set({ isHidden }).where(eq(traits.id, id));

  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteTrait(id: number) {
  await checkAuth();

  const combinationsToDelete = await db
    .select({ id: traitsToCombinations.combinationId })
    .from(traitsToCombinations)
    .where(eq(traitsToCombinations.traitId, id));

  if (combinationsToDelete.length > 0) {
    const combinationIds = combinationsToDelete.map((c) => c.id);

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

  await db.delete(traitsToTroops).where(eq(traitsToTroops.traitId, id));
  await db.delete(traits).where(eq(traits.id, id));

  revalidatePath("/admin");
  revalidatePath("/");
}
