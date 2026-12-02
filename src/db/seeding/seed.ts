/* eslint-disable no-console */
// TODO: refactor 😭
import fs from "fs";
import path from "path";

import { generateAndSaveCombinations } from "@/features/combinations";
import { Troop } from "@/types";

import { db, schema } from "..";

const SEEDING_DATA_PATH = path.resolve(__dirname, "./seeding-data.json");

interface InputTrait {
  name: string;
  simplifiedName: string;
  maxCount: number;
  color: string;
  description: string;
  active?: string;
  maxed?: string;
}

interface InputTroop {
  name: string;
  simplifiedName: string;
  elixir: number;
  orbOnly?: boolean;
  traits: string[];
  description: string;
}

interface InputData {
  traits: InputTrait[];
  troops: InputTroop[];
}

interface DbTrait {
  id: number;
  name: string;
}

function fileToBase64(filePath: string): string {
  if (!fs.existsSync(filePath)) {
    console.warn(`File not found: ${filePath}`);
    return "";
  }
  const buffer = fs.readFileSync(filePath);
  const extension = path.extname(filePath).replace(".", "");
  const mimeType = extension === "webp" ? "image/webp" : "image/png";
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}

function loadSeedingData(): InputData | null {
  try {
    const fileContent = fs.readFileSync(SEEDING_DATA_PATH, "utf8");
    return JSON.parse(fileContent);
  } catch (error) {
    console.error("Failed to load seeding data:", error);
    return null;
  }
}

async function clearDatabase() {
  console.log("Clearing previous data...");
  await db.delete(schema.traitsToCombinations);
  await db.delete(schema.troopsToCombinations);
  await db.delete(schema.traitsToTroops);
  await db.delete(schema.combinations);
  await db.delete(schema.troops);
  await db.delete(schema.traits);
}

async function seedTraits(inputTraits: InputTrait[]) {
  console.log("Creating Traits...");

  const valuesToInsert = inputTraits.map((t) => {
    const colorImagePath = path.join(
      __dirname,
      "images/traits/color",
      `${t.simplifiedName}.webp`,
    );
    const whiteImagePath = path.join(
      __dirname,
      "images/traits/white",
      `${t.simplifiedName}.webp`,
    );

    return {
      name: t.name,
      simplifiedName: t.simplifiedName,
      maxCount: t.maxCount,
      color: t.color,
      description: t.description,
      descriptionActive: t.active ?? null,
      descriptionMaxed: t.maxed ?? "",
      imageUrl: fileToBase64(colorImagePath),
      whiteImageUrl: fileToBase64(whiteImagePath),
    };
  });

  const created = await db
    .insert(schema.traits)
    .values(valuesToInsert)
    .returning();

  console.log(`Created ${created.length} traits.`);
  return created;
}

async function seedTroops(inputTroops: InputTroop[]) {
  console.log("Creating Troops...");

  const valuesToInsert = inputTroops.map((troop) => {
    const troopPath = path.join(
      __dirname,
      "images/troops",
      `${troop.simplifiedName}.png`,
    );

    return {
      name: troop.name,
      simplifiedName: troop.simplifiedName,
      description: troop.description,
      elixir: troop.elixir,
      orbOnly: troop.orbOnly ?? false,
      imageUrl: fileToBase64(troopPath),
    };
  });

  const created = await db
    .insert(schema.troops)
    .values(valuesToInsert)
    .returning();

  console.log(`Created ${created.length} troops.`);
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
  console.log("Assigning Traits to Troops...");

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
      console.warn(`Troop not found: ${troop.name}`);
      continue;
    }

    for (const traitSimpleName of troop.traits) {
      const traitId = traitMap[traitSimpleName];

      if (traitId == null) {
        console.warn(`Trait not found for ${troop.name}: ${traitSimpleName}`);
        continue;
      }

      traitToTroopRows.push({ traitId, troopId });
    }
  }

  if (traitToTroopRows.length > 0) {
    await db.insert(schema.traitsToTroops).values(traitToTroopRows);
    console.log(
      `Assigned ${traitToTroopRows.length} trait-to-troop relations.`,
    );
  } else {
    console.log("No relations to insert.");
  }
}

async function seedCombinations(
  dbTroops: Troop[],
  troopToTraitMap: Record<number, number[]>,
) {
  console.log("\n--- Generating Combinations ---");
  await generateAndSaveCombinations(dbTroops, troopToTraitMap);
  console.log("Finished inserting combinations.");
}

async function main() {
  console.log("Starting Seed");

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

  const traitSimplifiedMap = createdTraits.reduce(
    (acc, t) => {
      acc[t.simplifiedName] = t.id;
      return acc;
    },
    {} as Record<string, number>,
  );

  const troopNameMap = createIdMap(createdTroops);

  const troopToTraitIds: Record<number, number[]> = {};

  data.troops.forEach((tInput) => {
    const tId = troopNameMap[tInput.name];
    if (tId) {
      const tIds = tInput.traits
        .map((simplifiedName) => traitSimplifiedMap[simplifiedName])
        .filter((id): id is number => id !== undefined);
      troopToTraitIds[tId] = tIds;
    }
  });

  await seedCombinations(createdTroops, troopToTraitIds);

  console.log("Seeding Complete.");
  process.exit(0);
}

main();
