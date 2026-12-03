"use server";

import "dotenv/config";
import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { traits } from "@/db/schema/tables";
import { Trait } from "@/types";

export async function getTraits({
  includeHidden = false,
}: { includeHidden?: boolean } = {}): Promise<Trait[]> {
  return await db.query.traits.findMany({
    where: includeHidden ? undefined : eq(traits.isHidden, false),
    orderBy: asc(traits.name),
  });
}
