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
  | ({
      state: "running";
      startedAt: number;
      isCancelRequested: boolean;
    } & CombinationsGenerationProgress)
  | { state: "succeeded"; startedAt: number; finishedAt: number }
  | { state: "cancelled"; startedAt: number; finishedAt: number }
  | {
      state: "failed";
      startedAt: number;
      finishedAt: number;
      errorMessage: string;
    };

const statusStore = globalThis as typeof globalThis & {
  combinationsGenerationStatus?: CombinationsGenerationStatus;
  combinationsGenerationAbortController?: AbortController;
};

function getStatus(): CombinationsGenerationStatus {
  return statusStore.combinationsGenerationStatus ?? { state: "idle" };
}

function setStatus(status: CombinationsGenerationStatus) {
  statusStore.combinationsGenerationStatus = status;
}

async function runGeneration(
  startedAt: number,
  abortController: AbortController,
) {
  try {
    await regenerateCombinations({
      onProgress: (progress) =>
        setStatus({
          state: "running",
          startedAt,
          isCancelRequested: abortController.signal.aborted,
          ...progress,
        }),
      signal: abortController.signal,
    });
    setStatus({ state: "succeeded", startedAt, finishedAt: Date.now() });
  } catch (error) {
    if (abortController.signal.aborted) {
      logger.info("Combinations generation cancelled");
      setStatus({ state: "cancelled", startedAt, finishedAt: Date.now() });
      return;
    }
    logger.error("Combinations generation failed", error);
    setStatus({
      state: "failed",
      startedAt,
      finishedAt: Date.now(),
      errorMessage: error instanceof Error ? error.message : String(error),
    });
  } finally {
    statusStore.combinationsGenerationAbortController = undefined;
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
    const abortController = new AbortController();
    statusStore.combinationsGenerationAbortController = abortController;
    setStatus({
      state: "running",
      startedAt,
      isCancelRequested: false,
      currentSize: 0,
      insertedCount: 0,
      totalCount: 0,
    });
    after(() => runGeneration(startedAt, abortController));
  }

  return getStatus();
}

export async function cancelCombinationsGeneration() {
  await checkAuth();

  const status = getStatus();
  if (status.state === "running") {
    statusStore.combinationsGenerationAbortController?.abort();
    setStatus({ ...status, isCancelRequested: true });
  }

  return getStatus();
}
