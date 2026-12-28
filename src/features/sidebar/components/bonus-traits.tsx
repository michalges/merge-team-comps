"use client";

import { Minus, Plus } from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { useFilters } from "@/hooks/use-filters";
import { cn } from "@/lib/utils";
import type { Trait } from "@/types";

export function BonusTraits({ traits }: { traits: Trait[] }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-muted-foreground text-xs">
        Bonus traits from rulers/modifiers
      </span>
      <div className="space-y-1">
        {traits.map((trait) => (
          <BonusTraitStepper key={trait.id} trait={trait} />
        ))}
      </div>
    </div>
  );
}

function BonusTraitStepper({ trait }: { trait: Trait }) {
  const { filters, setBonusTraitCount } = useFilters();
  const count =
    filters.bonusTraits.find((bonusTrait) => bonusTrait.id === trait.id)
      ?.count ?? 0;

  return (
    <div
      className={cn(
        "bg-sidebar flex items-center gap-2 rounded-lg py-1 pr-1 pl-2",
        count > 0 && "bg-sidebar/50 ring-border ring-1 ring-inset",
      )}
    >
      <Image
        src={trait.imageUrl}
        width={64}
        height={64}
        alt=""
        className="size-4 object-contain"
      />
      <p className="grow text-xs font-medium">{trait.name}</p>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove bonus ${trait.name}`}
        disabled={count === 0}
        onClick={() => setBonusTraitCount(trait.id, count - 1)}
      >
        <Minus />
      </Button>
      <span
        className={cn(
          "min-w-4 text-center text-xs tabular-nums",
          count === 0 && "text-muted-foreground",
        )}
      >
        {count}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Add bonus ${trait.name}`}
        onClick={() => setBonusTraitCount(trait.id, count + 1)}
      >
        <Plus />
      </Button>
    </div>
  );
}
