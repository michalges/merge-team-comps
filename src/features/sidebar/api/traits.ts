"use server";

import "dotenv/config";
import { db } from "@/db";
import { Trait } from "@/types";

export async function getTraits(): Promise<Trait[]> {
  return await db.query.traits.findMany();
}
