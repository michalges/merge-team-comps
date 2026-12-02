import { TraitActivation } from "@/types";

/**
 * Trait breakpoints, e.g. maxCount 2 -> [2], 4 -> [2, 4], 6 -> [2, 4, 6].
 */
export function getTraitBreakpoints(maxCount: number): number[] {
  const breakpoints: number[] = [];
  for (let count = 2; count < maxCount; count += 2) {
    breakpoints.push(count);
  }
  breakpoints.push(Math.max(maxCount, 1));
  return breakpoints;
}

export function getTraitsActivation(
  maxCount: number,
): { value: number; label: TraitActivation }[] {
  const breakpoints = getTraitBreakpoints(maxCount);

  return [
    { value: 0, label: "Banned" as TraitActivation },
    ...(breakpoints[0] > 1
      ? [{ value: 1, label: "Inactive" as TraitActivation }]
      : []),
    ...breakpoints.map((value, index) => ({
      value,
      label: (index === breakpoints.length - 1
        ? "Maxed"
        : "Active") as TraitActivation,
    })),
  ];
}

export function getTraitActivation(
  count: number,
  maxCount: number,
): { value: number; label: TraitActivation } {
  const traits = getTraitsActivation(maxCount);
  const applicableTraits = traits.filter((trait) => trait.value <= count);
  return applicableTraits[applicableTraits.length - 1] || traits[0];
}
