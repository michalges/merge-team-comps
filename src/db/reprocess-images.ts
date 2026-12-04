import { eq } from "drizzle-orm";

import {
  getHasTrimmableBorder,
  getProcessedTraitImages,
  getProcessedTroopImage,
} from "@/lib/images";
import { logger } from "@/lib/logger";

import { db } from ".";
import { traits, troops } from "./schema/tables";

const PROCESSED_TROOP_IMAGE_PREFIX = "data:image/webp;";

async function getImageBuffer(imageUrl: string) {
  if (imageUrl.startsWith("data:")) {
    return Buffer.from(imageUrl.slice(imageUrl.indexOf(",") + 1), "base64");
  }
  if (/^https?:\/\//.test(imageUrl)) {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${imageUrl}: ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }
  return null;
}

async function reprocessTraitImages() {
  const allTraits = await db
    .select({ id: traits.id, name: traits.name, imageUrl: traits.imageUrl })
    .from(traits);

  let processedCount = 0;
  for (const trait of allTraits) {
    try {
      const image = await getImageBuffer(trait.imageUrl);
      if (!image) {
        logger.warn(`Trait ${trait.name}: no image, skipped`);
        continue;
      }
      await db
        .update(traits)
        .set(await getProcessedTraitImages(image))
        .where(eq(traits.id, trait.id));
      processedCount++;
    } catch (error) {
      logger.error(`Trait ${trait.name}: failed`, error);
    }
  }
  logger.success(`Traits: ${processedCount}/${allTraits.length} reprocessed`);
}

/**
 * Troop images are lossy webp once processed, so webp images that have nothing
 * left to trim are skipped to avoid quality loss on repeated runs.
 */
async function reprocessTroopImages() {
  const allTroops = await db
    .select({ id: troops.id, name: troops.name, imageUrl: troops.imageUrl })
    .from(troops);

  let processedCount = 0;
  for (const troop of allTroops) {
    try {
      const image = await getImageBuffer(troop.imageUrl);
      if (!image) {
        logger.warn(`Troop ${troop.name}: no image, skipped`);
        continue;
      }
      const isAlreadyProcessed =
        troop.imageUrl.startsWith(PROCESSED_TROOP_IMAGE_PREFIX) &&
        !(await getHasTrimmableBorder(image));
      if (isAlreadyProcessed) {
        continue;
      }
      await db
        .update(troops)
        .set({ imageUrl: await getProcessedTroopImage(image) })
        .where(eq(troops.id, troop.id));
      processedCount++;
    } catch (error) {
      logger.error(`Troop ${troop.name}: failed`, error);
    }
  }
  logger.success(
    `Troops: ${processedCount}/${allTroops.length} reprocessed (rest already processed)`,
  );
}

async function main() {
  await reprocessTraitImages();
  await reprocessTroopImages();
  process.exit(0);
}

main().catch((error) => {
  logger.error("Reprocessing images failed", error);
  process.exit(1);
});
