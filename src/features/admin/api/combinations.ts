"use server";

import { after } from "next/server";

import {
  CombinationsGenerationProgress,
  regenerateCombinations,
} from "@/features/combinations";
import { logger } from "@/lib/logger";

import { checkAuth } from "./auth";

export type CombinationsGenerationStatus =
  | { state: "idle" }
  | ({ state: "running"; startedAt: number } & CombinationsGenerationProgress)
  | { state: "succeeded"; startedAt: number; finishedAt: number }
  | {
      state: "failed";
      startedAt: number;
      finishedAt: number;
      errorMessage: string;
    };

const statusStore = globalThis as typeof globalThis & {
  combinationsGenerationStatus?: CombinationsGenerationStatus;
};

function getStatus(): CombinationsGenerationStatus {
  return statusStore.combinationsGenerationStatus ?? { state: "idle" };
}

function setStatus(status: CombinationsGenerationStatus) {
  statusStore.combinationsGenerationStatus = status;
}

async function runGeneration(startedAt: number) {
  try {
    await regenerateCombinations((progress) =>
      setStatus({ state: "running", startedAt, ...progress }),
    );
    setStatus({ state: "succeeded", startedAt, finishedAt: Date.now() });
  } catch (error) {
    logger.error("Combinations generation failed", error);
    setStatus({
      state: "failed",
      startedAt,
      finishedAt: Date.now(),
      errorMessage: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function getCombinationsGenerationStatus() {
  await checkAuth();
  return getStatus();
}

export async function startCombinationsGeneration() {
  await checkAuth();

  if (getStatus().state !== "running") {
    const startedAt = Date.now();
    setStatus({
      state: "running",
      startedAt,
      currentSize: 0,
      insertedCount: 0,
      totalCount: 0,
    });
    after(() => runGeneration(startedAt));
  }

  return getStatus();
}
