"use client";

import { ReactNode, createContext, useState } from "react";

import {
  BonusTrait,
  Filters,
  RequiredTrait,
  SortDirection,
  SortableFieldKey,
  Sorting,
} from "@/types";

export const FiltersContext = createContext<
  | {
      filters: Filters;
      sorting: Sorting;

      setTeamSize: (size: number) => void;

      setSortField: (field: SortableFieldKey) => void;
      setSortDirection: (direction: SortDirection) => void;

      setMinActive2Traits: (count: number | null) => void;
      setMinActive4Traits: (count: number | null) => void;
      setMinActive6Traits: (count: number | null) => void;
      setMaxOrbTroops: (count: number | null) => void;
      setBonusTraits: (traits: string[]) => void;
      setBonusTraitCount: (traitId: number, count: number) => void;
      toggleTrait: (traitId: number) => void;
      setTraitCount: (traitId: number, count: number) => void;
      setRequiredTroops: (troops: string[]) => void;
      setBannedTroops: (troops: string[]) => void;
      setSelectedTeam: (troops: number[]) => void;

      resetFilters: () => void;
      resetSorting: () => void;

      resultsCount: number | null;
      setResultsCount: (count: number | null) => void;
    }
  | undefined
>(undefined);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [teamSize, setTeamSize] = useState<number>(6);
  const [sortField, setSortField] = useState<SortableFieldKey>("id");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [minActive2Traits, setMinActive2Traits] = useState<number | null>(null);
  const [minActive4Traits, setMinActive4Traits] = useState<number | null>(null);
  const [minActive6Traits, setMinActive6Traits] = useState<number | null>(null);
  const [maxOrbTroops, setMaxOrbTroops] = useState<number | null>(null);
  const [bonusTraits, setBonusTraitsState] = useState<BonusTrait[]>([]);
  const [requiredTraits, setRequiredTraits] = useState<RequiredTrait[]>([]);
  const [requiredTroops, setRequiredTroopsState] = useState<number[]>([]);
  const [bannedTroops, setBannedTroopsState] = useState<number[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<number[]>([]);
  const [resultsCount, setResultsCount] = useState<number | null>(null);

  function toggleTrait(traitId: number) {
    setRequiredTraits((prev) => {
      const exists = prev.some((trait) => trait.id === traitId);

      if (exists) {
        return prev.filter((trait) => trait.id !== traitId);
      }

      return [...prev, { id: traitId, count: 2 }];
    });
  }

  function setTraitCount(traitId: number, count: number) {
    setRequiredTraits((prev) =>
      prev.map((trait) => (trait.id === traitId ? { ...trait, count } : trait)),
    );
  }

  function setBonusTraits(traits: string[]) {
    setBonusTraitsState((prev) =>
      traits
        .map(Number)
        .map((id) => prev.find((bonus) => bonus.id === id) ?? { id, count: 1 }),
    );
  }

  function setBonusTraitCount(traitId: number, count: number) {
    setBonusTraitsState((prev) =>
      prev.map((bonus) => (bonus.id === traitId ? { ...bonus, count } : bonus)),
    );
  }

  function setRequiredTroops(troops: string[]) {
    setRequiredTroopsState(troops.map(Number));
  }

  function setBannedTroops(troops: string[]) {
    setBannedTroopsState(troops.map(Number));
  }

  function resetFilters() {
    setTeamSize(6);
    setMinActive2Traits(null);
    setMinActive4Traits(null);
    setMinActive6Traits(null);
    setMaxOrbTroops(null);
    setBonusTraitsState([]);
    setRequiredTraits([]);
    setSelectedTeam([]);
    setRequiredTroopsState([]);
    setBannedTroopsState([]);
  }

  function resetSorting() {
    setSortField("id");
    setSortDirection("asc");
  }

  return (
    <FiltersContext
      value={{
        filters: {
          teamSize,
          minActive2Traits,
          minActive4Traits,
          minActive6Traits,
          maxOrbTroops,
          bonusTraits,
          requiredTraits,
          requiredTroops,
          bannedTroops,
          selectedTeam,
        },
        sorting: { field: sortField, direction: sortDirection },
        setSortField,
        setSortDirection,
        setTeamSize,
        setMinActive2Traits,
        setMinActive4Traits,
        setMinActive6Traits,
        setMaxOrbTroops,
        setBonusTraits,
        setBonusTraitCount,
        setSelectedTeam,
        toggleTrait,
        setTraitCount,
        setRequiredTroops,
        setBannedTroops,
        resetFilters,
        resetSorting,

        resultsCount,
        setResultsCount,
      }}
    >
      {children}
    </FiltersContext>
  );
}
