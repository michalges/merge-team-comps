import Image from "next/image";
import { ReactNode } from "react";

import { Trait } from "@/types";
import { getTraitBreakpoints } from "@/utils/getTraitsActivation";

import { InfoCard, InfoCardContent, InfoCardTrigger } from "./ui/info-card";

/**
 * `descriptionActive` holds one line per breakpoint below the max
 * (e.g. "[2]" and "[4]" for a 2/4/6 trait), `descriptionMaxed` the max one.
 * Without per-tier lines, the maxed text applies to all breakpoints, and
 * without either only the description is shown.
 */
function getTierDescriptions(trait: Trait) {
  const breakpoints = getTraitBreakpoints(trait.maxCount);
  const activeLines = (trait.descriptionActive ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (activeLines.length === 0) {
    return trait.descriptionMaxed
      ? [{ label: breakpoints.join("/"), text: trait.descriptionMaxed }]
      : [];
  }

  return [
    ...activeLines.map((text, index) => ({
      label: String(breakpoints[index] ?? "?"),
      text,
    })),
    {
      label: String(breakpoints[breakpoints.length - 1]),
      text: trait.descriptionMaxed,
    },
  ];
}

export function TraitInfoCard({
  children,
  trait,
  className,
  asChild,
}: {
  children: ReactNode;
  trait: Trait;
  className?: string;
  asChild?: boolean;
}) {
  const tiers = getTierDescriptions(trait);

  return (
    <InfoCard>
      <InfoCardTrigger className={className} asChild={asChild}>
        {children}
      </InfoCardTrigger>
      <InfoCardContent>
        <div className="flex flex-col gap-2">
          <div className="flex flex-row items-center gap-1">
            <Image
              src={trait.imageUrl}
              width={64}
              height={64}
              alt={trait.name}
              className="size-6 object-contain"
            />
            <p className="font-bold">{trait.name}</p>
          </div>
          <p className="text-muted-foreground text-xs">
            {tiers.length === 0 && (
              <span>[{getTraitBreakpoints(trait.maxCount).join("/")}] </span>
            )}
            {trait.description}
          </p>

          {tiers.map((tier) => (
            <p key={tier.label} className="text-muted-foreground text-xs">
              <span>[{tier.label}] </span>
              <span>{tier.text}</span>
            </p>
          ))}
        </div>
      </InfoCardContent>
    </InfoCard>
  );
}
