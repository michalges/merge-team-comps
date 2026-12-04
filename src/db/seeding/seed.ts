// TODO: refactor 😭
import fs from "fs";
import path from "path";

import { regenerateCombinations } from "@/features/combinations";
import { getProcessedTraitImages, getProcessedTroopImage } from "@/lib/images";
import { logger } from "@/lib/logger";
import { Troop } from "@/types";

import { db, schema } from "..";

const SEEDING_DATA_PATH = path.resolve(__dirname, "./seeding-data.json");

interface InputTrait {
  name: string;
  simplifiedName: string;
  maxCount: number;
  color: string;
  description?: string;
  active?: string;
  maxed?: string;
}

interface InputTroop {
  name: string;
  simplifiedName: string;
  elixir: number;
  traits: string[];
  description?: string;
}

interface InputData {
  traits: InputTrait[];
  troops: InputTroop[];
}

interface DbTrait {
  id: number;
  name: string;
}

function readImageFile(filePath: string) {
  if (!fs.existsSync(filePath)) {
    logger.warn(`File not found: ${filePath}`);
    return null;
  }
  return fs.readFileSync(filePath);
}

async function getSeedTraitImages(simplifiedName: string) {
  const image = readImageFile(
    path.join(__dirname, "images/traits", `${simplifiedName}.webp`),
  );
  return image
    ? getProcessedTraitImages(image)
    : { imageUrl: "", whiteImageUrl: "" };
}

async function getSeedTroopImage(simplifiedName: string) {
  const image = readImageFile(
    path.join(__dirname, "images/troops", `${simplifiedName}.png`),
  );
  return image ? getProcessedTroopImage(image) : "";
}

function loadSeedingData(): InputData | null {
  try {
    const fileContent = fs.readFileSync(SEEDING_DATA_PATH, "utf8");
    return JSON.parse(fileContent);
  } catch (error) {
    logger.error("Failed to load seeding data:", error);
    return null;
  }
}

async function clearDatabase() {
  logger.info("Clearing previous data...");
  await db.delete(schema.traitsToCombinations);
  await db.delete(schema.troopsToCombinations);
  await db.delete(schema.traitsToTroops);
  await db.delete(schema.combinations);
  await db.delete(schema.troops);
  await db.delete(schema.traits);
}

async function seedTraits(inputTraits: InputTrait[]) {
  logger.info("Creating Traits...");

  const valuesToInsert = await Promise.all(
    inputTraits.map(async (t) => ({
      name: t.name,
      simplifiedName: t.simplifiedName,
      maxCount: t.maxCount,
      color: t.color,
      description: t.description ?? null,
      descriptionActive: t.active ?? null,
      descriptionMaxed: t.maxed ?? null,
      ...(await getSeedTraitImages(t.simplifiedName)),
    })),
  );

  const created = await db
    .insert(schema.traits)
    .values(valuesToInsert)
    .returning();

  logger.info(`Created ${created.length} traits.`);
  return created;
}

async function seedTroops(inputTroops: InputTroop[]) {
  logger.info("Creating Troops...");

  const valuesToInsert = await Promise.all(
    inputTroops.map(async (troop) => ({
      name: troop.name,
      simplifiedName: troop.simplifiedName,
      description: troop.description ?? null,
      elixir: troop.elixir,
      imageUrl: await getSeedTroopImage(troop.simplifiedName),
    })),
  );

  const created = await db
    .insert(schema.troops)
    .values(valuesToInsert)
    .returning();

  logger.info(`Created ${created.length} troops.`);
  return created;
}

function createIdMap(entities: Troop[] | DbTrait[]): Record<string, number> {
  return entities.reduce(
    (acc, entity) => {
      acc[entity.name] = entity.id;
      return acc;
    },
    {} as Record<string, number>,
  );
}

async function assignTraitsWithCorrectMapping(
  inputTroops: InputTroop[],
  dbTroops: { id: number; name: string }[],
  dbTraits: (typeof schema.traits.$inferSelect)[],
) {
  logger.info("Assigning Traits to Troops...");

  const traitMap = dbTraits.reduce(
    (acc, t) => {
      acc[t.simplifiedName] = t.id;
      return acc;
    },
    {} as Record<string, number>,
  );

  const troopMap = createIdMap(dbTroops as Troop[]);
  const traitToTroopRows: { traitId: number; troopId: number }[] = [];

  for (const troop of inputTroops) {
    const troopId = troopMap[troop.name];

    if (troopId == null) {
      logger.warn(`Troop not found: ${troop.name}`);
      continue;
    }

    for (const traitSimpleName of troop.traits) {
      const traitId = traitMap[traitSimpleName];

      if (traitId == null) {
        logger.warn(`Trait not found for ${troop.name}: ${traitSimpleName}`);
        continue;
      }

      traitToTroopRows.push({ traitId, troopId });
    }
  }

  if (traitToTroopRows.length > 0) {
    await db.insert(schema.traitsToTroops).values(traitToTroopRows);
    logger.info(
      `Assigned ${traitToTroopRows.length} trait-to-troop relations.`,
    );
  } else {
    logger.info("No relations to insert.");
  }
}

async function main() {
  logger.info("Starting Seed");

  const data = loadSeedingData();
  if (data == null) {
    return;
  }

  await clearDatabase();

  const createdTraits = await seedTraits(data.traits);
  const createdTroops = await seedTroops(data.troops);

  await assignTraitsWithCorrectMapping(
    data.troops,
    createdTroops,
    createdTraits,
  );

  await regenerateCombinations();

  logger.success("Seeding complete");
  process.exit(0);
}

main();
