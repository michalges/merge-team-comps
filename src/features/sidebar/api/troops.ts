"use server";

import "dotenv/config";
import { db } from "@/db";
import { TroopWithTraits } from "@/types";

export async function getTroops(): Promise<TroopWithTraits[]> {
  const data = await db.query.troops.findMany({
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
    traits: troop.traitsToTroops.map((joinEntry) => joinEntry.trait),
  }));
}
