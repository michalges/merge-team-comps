"use client";

import { useFilters } from "@/hooks/use-filters";
import { Trait, TroopWithTraits } from "@/types";

import { BonusTraits } from "./bonus-traits";
import { SidebarBox } from "./sidebar-box";
import { Sorting } from "./sorting-selects";
import { TeamSize } from "./team-size";
import { TraitCheckbox } from "./trait-checkbox";
import { TraitCounts } from "./trait-counts";
import { TroopFilters } from "./troop-filters";

export function SidebarFilterList({
  traits,
  troops,
}: {
  traits: Trait[];
  troops: TroopWithTraits[];
}) {
  const { filters, sorting } = useFilters();
  const filterBoxes = [
    {
      label: "Sort by",
      isActive: sorting.field !== "id" || sorting.direction !== "asc",
      content: <Sorting />,
    },
    {
      label: "Team size",
      isActive: filters.teamSize !== 6,
      content: <TeamSize />,
    },
    {
      label: "Min. trait counts",
      isActive:
        filters.minActive2Traits !== null || filters.minActive4Traits !== null,
      content: <TraitCounts />,
    },
    {
      label: "Bonus traits",
      isActive: filters.bonusTraits.length > 0,
      content: <BonusTraits traits={traits} />,
    },
    {
      label: "Traits",
      isActive: filters.requiredTraits.length > 0,
      content: traits.map((trait) => (
        <TraitCheckbox key={trait.id} trait={trait} />
      )),
    },
    {
      label: "Troops",
      isActive:
        filters.requiredTroops.length > 0 || filters.bannedTroops.length > 0,
      content: <TroopFilters troops={troops} />,
    },
  ];

  return (
    <>
      {filterBoxes.map(({ label, isActive, content }) => (
        <SidebarBox
          key={label}
          label={label}
          isActive={isActive}
          defaultOpen={label === "Traits"}
        >
          {content}
        </SidebarBox>
      ))}
    </>
  );
}
