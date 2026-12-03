"use server";

import "dotenv/config";
import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { troops } from "@/db/schema/tables";
import { TroopWithTraits } from "@/types";

export async function getTroops({
  includeHidden = false,
}: { includeHidden?: boolean } = {}): Promise<TroopWithTraits[]> {
  const data = await db.query.troops.findMany({
    where: includeHidden ? undefined : eq(troops.isHidden, false),
    orderBy: asc(troops.name),
    with: {
      traitsToTroops: {
        with: {
          trait: true,
        },
      },
    },
  });

  return data.map((troop) => ({
    ...troop,
    traits: troop.traitsToTroops
      .map((joinEntry) => joinEntry.trait)
      .filter((trait) => includeHidden || !trait.isHidden),
  }));
}
