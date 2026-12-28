"use client";

import { Lock, Share2 } from "lucide-react";
import Image from "next/image";

import { TroopInfoCard } from "@/components/troop-info-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageBadge } from "@/components/ui/image-badge";
import { useFilters } from "@/hooks/use-filters";
import { CombinationWithRelations } from "@/types";
import { getTraitActivation } from "@/utils/getTraitsActivation";

import { ShareCombinationDialog } from "./share-combination-dialog";
import { TraitItem } from "./trait-item";

export function CombinationCard({
  combination,
  hideButtons = false,
}: {
  combination: CombinationWithRelations;
  hideButtons?: boolean;
}) {
  const { setSelectedTeam } = useFilters();

  function selectTeam() {
    setSelectedTeam((combination.troops || []).map((troop) => troop.id));
  }

  return (
    <div className="content-visibility-auto bg-card flex flex-col gap-1 rounded-xl border p-2">
      <div className="flex flex-col items-center gap-2">
        <div className="flex w-full justify-between">
          <div className="flex flex-row gap-x-2">
            <Badge className="font-semibold" tooltip="Team Comp ID">
              ID {combination.id}
            </Badge>
            <ImageBadge
              src={`/elixir.png`}
              alt="elixir"
              text={combination.elixir}
              tooltip="Average elixir cost"
            />
          </div>

          {!hideButtons && (
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="outline"
                className="text-[0.6rem]"
                onClick={selectTeam}
                tooltip="Select as first team for Duos"
              >
                Select for Duos
              </Button>

              <ShareCombinationDialog combination={combination}>
                <Button variant="outline">
                  <Share2 />
                </Button>
              </ShareCombinationDialog>
            </div>
          )}
        </div>

        <Troops combination={combination} />
        <Traits combination={combination} />
      </div>
    </div>
  );
}

function Troops({ combination }: { combination: CombinationWithRelations }) {
  return (
    <div className="flex w-full flex-row justify-center gap-1">
      {combination.troops?.map((troop) => {
        return (
          <TroopInfoCard key={troop.simplifiedName} troop={troop} asChild>
            <div className="relative shrink basis-16">
              {troop.imageUrl ? (
                <Image
                  src={troop.imageUrl}
                  width={100}
                  height={150}
                  alt={troop.name}
                  className="h-auto w-full object-contain"
                />
              ) : (
                <div>No Image</div>
              )}
              {troop.isUnlockable && <UnlockableIcon />}
            </div>
          </TroopInfoCard>
        );
      })}
    </div>
  );
}

function UnlockableIcon() {
  return (
    <span
      role="img"
      aria-label="Unlockable"
      className="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full border border-white/40 bg-black text-white"
    >
      <Lock className="size-2.5" strokeWidth={3} />
    </span>
  );
}

type CombinationTrait = NonNullable<CombinationWithRelations["traits"]>[number];

function getIsTraitActive(trait: CombinationTrait) {
  const { label } = getTraitActivation(trait.traitCount, trait.maxCount);
  return label === "Active" || label === "Maxed";
}

function compareCombinationTraits(
  first: CombinationTrait,
  second: CombinationTrait,
) {
  return (
    Number(getIsTraitActive(second)) - Number(getIsTraitActive(first)) ||
    second.traitCount - first.traitCount ||
    first.name.localeCompare(second.name)
  );
}

function Traits({ combination }: { combination: CombinationWithRelations }) {
  const traits = (combination.traits ?? []).toSorted(compareCombinationTraits);

  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
      {traits.map((trait) => (
        <TraitItem key={trait.simplifiedName} trait={trait} />
      ))}
    </div>
  );
}
