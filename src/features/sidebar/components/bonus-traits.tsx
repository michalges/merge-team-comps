"use client";

import Image from "next/image";

import {
  MultiSelect,
  MultiSelectContent,
  MultiSelectGroup,
  MultiSelectItem,
  MultiSelectTrigger,
  MultiSelectValue,
} from "@/components/ui/multi-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFilters } from "@/hooks/use-filters";
import { MAX_BONUS_PER_TRAIT } from "@/lib/constants";
import type { Trait } from "@/types";

export function BonusTraits({ traits }: { traits: Trait[] }) {
  const { filters, setBonusTraits, setBonusTraitCount } = useFilters();

  const options = traits.map((trait) => ({
    label: trait.name,
    value: trait.id.toString(),
  }));

  const selected = filters.bonusTraits.flatMap((bonus) => {
    const trait = traits.find((t) => t.id === bonus.id);
    return trait ? [{ ...bonus, trait }] : [];
  });

  return (
    <div className="flex flex-col gap-2">
      <span className="text-muted-foreground text-xs">
        Bonus traits from rulers/modifiers (e.g. Barbarian King counts as Clan),
        trait emblems or trait dummies. The same trait can stack up to{" "}
        {MAX_BONUS_PER_TRAIT} times.
      </span>
      <MultiSelect
        onValuesChange={(value) => setBonusTraits(value)}
        values={filters.bonusTraits.map((bonus) => bonus.id.toString())}
      >
        <MultiSelectTrigger className="w-full">
          <MultiSelectValue
            placeholder="Select traits..."
            overflowBehavior="cutoff"
          />
        </MultiSelectTrigger>
        <MultiSelectContent search={false}>
          <MultiSelectGroup>
            {options
              .sort((a, b) => a.label.localeCompare(b.label))
              .map((option) => (
                <MultiSelectItem key={option.value} value={option.value}>
                  {option.label}
                </MultiSelectItem>
              ))}
          </MultiSelectGroup>
        </MultiSelectContent>
      </MultiSelect>

      {selected.map(({ id, count, trait }) => (
        <div
          key={id}
          className="bg-sidebar ring-border flex items-stretch rounded-lg ring-1 ring-inset"
        >
          <div className="flex w-full flex-row items-center gap-2 p-2">
            <Image
              src={trait.imageUrl}
              width={64}
              height={64}
              alt={trait.name}
              className="h-4 w-4 object-contain"
            />
            <p className="grow text-xs font-medium">{trait.name}</p>
          </div>
          <Select
            value={String(count)}
            onValueChange={(value) => setBonusTraitCount(id, Number(value))}
          >
            <SelectTrigger
              className="h-full! border-none bg-transparent!"
              aria-label={`${trait.name} bonus count`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="p-1">
              {Array.from({ length: MAX_BONUS_PER_TRAIT }, (_, i) => i + 1).map(
                (num) => (
                  <SelectItem key={num} value={String(num)}>
                    +{num}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>
      ))}
    </div>
  );
}
