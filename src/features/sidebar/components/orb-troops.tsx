"use client";

import Image from "next/image";

import { TroopInfoCard } from "@/components/troop-info-card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFilters } from "@/hooks/use-filters";
import { TroopWithTraits } from "@/types";

const ANY = "any";

const OPTIONS = [
  { value: ANY, label: "Any" },
  { value: "0", label: "None (shop troops only)" },
  { value: "1", label: "At most 1" },
  { value: "2", label: "At most 2" },
  { value: "3", label: "At most 3" },
];

export function OrbTroops({ troops }: { troops: TroopWithTraits[] }) {
  const { filters, setMaxOrbTroops } = useFilters();

  const orbTroops = troops.filter((troop) => troop.orbOnly);

  return (
    <div className="flex w-full flex-col gap-2">
      <span className="text-muted-foreground text-xs">
        {
          "Some troops aren't in the normal shop and can only be unlocked with orbs (Ruler Quest rewards)."
        }
      </span>

      <div className="space-y-2">
        <Label className="text-muted-foreground text-xs">
          Max. orb-only troops per team
        </Label>
        <Select
          value={
            filters.maxOrbTroops === null ? ANY : String(filters.maxOrbTroops)
          }
          onValueChange={(value) =>
            setMaxOrbTroops(value === ANY ? null : Number(value))
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select count" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Orb-only troops</SelectLabel>
              {OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {orbTroops.length > 0 && (
        <div className="space-y-1">
          <span className="text-muted-foreground text-xs">
            Orb-only troops this season:
          </span>
          <div className="flex flex-row flex-wrap gap-1">
            {orbTroops.map((troop) => (
              <TroopInfoCard key={troop.simplifiedName} troop={troop} asChild>
                <div className="w-8">
                  <Image
                    src={troop.imageUrl}
                    width={100}
                    height={150}
                    alt={troop.name}
                    className="h-auto w-full object-contain"
                  />
                </div>
              </TroopInfoCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
