"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trait, TroopWithTraits } from "@/types";

import { logout } from "../api/auth";
import {
  CombinationsGenerationStatus,
  getCombinationsGenerationStatus,
  startCombinationsGeneration,
} from "../api/combinations";
import { deleteTrait, setTraitHidden } from "../api/traits";
import { deleteTroop, setTroopHidden } from "../api/troops";
import { DeleteButton } from "./delete-button";
import { HiddenToggleButton } from "./hidden-toggle-button";
import { TraitDialog } from "./trait-dialog";
import { TroopDialog } from "./troop-dialog";

const GENERATION_STATUS_QUERY_KEY = ["combinations-generation-status"];
const GENERATION_STATUS_POLL_MS = 2000;

function notifyGenerationFinished(status: CombinationsGenerationStatus) {
  if (status.state === "succeeded") {
    toast.success("Combinations generated successfully!");
  } else if (status.state === "failed") {
    toast.error(`Failed to generate combinations: ${status.errorMessage}`);
  }
}

function getGenerateButtonLabel(status?: CombinationsGenerationStatus) {
  if (status?.state !== "running") {
    return "Run Combinations Generation";
  }
  if (status.totalCount === 0) {
    return "Starting generation...";
  }
  const percent = Math.floor((status.insertedCount / status.totalCount) * 100);
  return `Generating size ${status.currentSize}... ${percent}%`;
}

function getCountLabel(items: { isHidden: boolean }[]) {
  const hiddenCount = items.filter((item) => item.isHidden).length;
  return hiddenCount > 0
    ? `${items.length - hiddenCount} active, ${hiddenCount} hidden`
    : `${items.length}`;
}

function HiddenBadge() {
  return (
    <Badge
      variant="secondary"
      tooltip="Out of rotation: excluded from combinations and the site"
    >
      Hidden
    </Badge>
  );
}

function getGenerationStatusText(status?: CombinationsGenerationStatus) {
  switch (status?.state) {
    case "running":
      return status.totalCount === 0
        ? "Preparing..."
        : `${status.insertedCount.toLocaleString()} / ${status.totalCount.toLocaleString()} combinations (current ones stay live until done)`;
    case "succeeded":
      return `Last run finished ${new Date(status.finishedAt).toLocaleString()}`;
    case "failed":
      return `Last run failed, previous combinations kept: ${status.errorMessage}`;
    default:
      return null;
  }
}

export function AdminPanel({
  initialTroops,
  initialTraits,
}: {
  initialTroops: TroopWithTraits[];
  initialTraits: Trait[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: generationStatus } = useQuery({
    queryKey: GENERATION_STATUS_QUERY_KEY,
    queryFn: async () => {
      const previousStatus =
        queryClient.getQueryData<CombinationsGenerationStatus>(
          GENERATION_STATUS_QUERY_KEY,
        );
      const status = await getCombinationsGenerationStatus();
      if (previousStatus?.state === "running") {
        notifyGenerationFinished(status);
      }
      return status;
    },
    refetchInterval: (query) =>
      query.state.data?.state === "running" ? GENERATION_STATUS_POLL_MS : false,
  });

  const isGenerating = generationStatus?.state === "running";
  const generationStatusText = getGenerationStatusText(generationStatus);

  async function handleGenerateCombinations() {
    try {
      const status = await startCombinationsGeneration();
      queryClient.setQueryData(GENERATION_STATUS_QUERY_KEY, status);
      toast.info("Generating combinations... This may take a while.", {
        duration: 10000,
      });
    } catch {
      toast.error("Failed to start combinations generation.");
    }
  }

  async function handleLogout() {
    await logout();
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <Button
            onClick={handleGenerateCombinations}
            disabled={isGenerating}
            variant="destructive"
            className="self-start"
          >
            {getGenerateButtonLabel(generationStatus)}
          </Button>
          {generationStatusText && (
            <p className="text-muted-foreground text-sm">
              {generationStatusText}
            </p>
          )}
        </div>
        <Button onClick={handleLogout} variant="outline" size="icon">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Troops ({getCountLabel(initialTroops)})</CardTitle>
            <TroopDialog allTraits={initialTraits}>
              <Button>
                <Plus /> Add Troop
              </Button>
            </TroopDialog>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2">
              {initialTroops.map((troop) => (
                <div
                  key={troop.id}
                  className="flex items-center justify-between rounded-lg border p-2 data-hidden:opacity-60"
                  data-hidden={troop.isHidden || undefined}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{troop.name}</span>
                    {troop.isHidden && <HiddenBadge />}
                  </div>
                  <div className="flex gap-2">
                    <HiddenToggleButton
                      isHidden={troop.isHidden}
                      onToggle={(isHidden) =>
                        setTroopHidden(troop.id, isHidden)
                      }
                      itemName={troop.name}
                    />
                    <TroopDialog troop={troop} allTraits={initialTraits}>
                      <Button variant="outline" size="sm" className="px-4">
                        Edit
                      </Button>
                    </TroopDialog>
                    <DeleteButton
                      onDelete={() => deleteTroop(troop.id)}
                      itemName={troop.name}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Traits ({getCountLabel(initialTraits)})</CardTitle>
            <TraitDialog>
              <Button>
                <Plus /> Add Trait
              </Button>
            </TraitDialog>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2">
              {initialTraits.map((trait) => (
                <div
                  key={trait.id}
                  className="flex items-center justify-between rounded-lg border p-2 data-hidden:opacity-60"
                  data-hidden={trait.isHidden || undefined}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="size-4 rounded-full"
                      style={{ backgroundColor: trait.color }}
                    />
                    <span className="font-semibold">{trait.name}</span>
                    {trait.isHidden && <HiddenBadge />}
                  </div>
                  <div className="flex gap-2">
                    <HiddenToggleButton
                      isHidden={trait.isHidden}
                      onToggle={(isHidden) =>
                        setTraitHidden(trait.id, isHidden)
                      }
                      itemName={trait.name}
                    />
                    <TraitDialog trait={trait}>
                      <Button variant="outline" size="sm" className="px-4">
                        Edit
                      </Button>
                    </TraitDialog>
                    <DeleteButton
                      onDelete={() => deleteTrait(trait.id)}
                      itemName={trait.name}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
