import { ReactNode } from "react";

import { TroopWithTraits } from "@/types";

import { OrbBadge } from "./orb-badge";
import { ImageBadge } from "./ui/image-badge";
import { InfoCard, InfoCardContent, InfoCardTrigger } from "./ui/info-card";

export function TroopInfoCard({
  children,
  troop,
  className,
  asChild,
}: {
  children: ReactNode;
  troop: TroopWithTraits;
  className?: string;
  asChild?: boolean;
}) {
  return (
    <InfoCard>
      <InfoCardTrigger className={className} asChild={asChild}>
        {children}
      </InfoCardTrigger>
      <InfoCardContent>
        <div className="flex flex-col gap-2">
          <div className="flex flex-row items-center gap-1">
            <ImageBadge
              src={`/elixir.png`}
              alt="elixir"
              text={String(troop.elixir)}
            />
            {troop.traits?.map((trait) => (
              <ImageBadge
                key={trait.name}
                src={trait.imageUrl}
                alt={trait.name}
                text={trait.name}
              />
            ))}
          </div>
          <p className="font-bold">{troop.name}</p>
          <p className="text-muted-foreground text-xs">{troop.description}</p>
          {troop.orbOnly && (
            <p className="text-muted-foreground flex items-center gap-1 text-xs">
              <OrbBadge withLabel />
              <span>Not in the normal shop, unlocked with orbs</span>
            </p>
          )}
        </div>
      </InfoCardContent>
    </InfoCard>
  );
}
