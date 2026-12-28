import { Lock } from "lucide-react";
import { ReactNode } from "react";

import { TroopWithTraits } from "@/types";

import { DescriptionText } from "./description-text";
import { Badge } from "./ui/badge";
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
            {troop.isUnlockable && (
              <Badge>
                <Lock /> Unlockable
              </Badge>
            )}
          </div>
          <p className="font-bold">{troop.name}</p>
          <DescriptionText text={troop.description} />
        </div>
      </InfoCardContent>
    </InfoCard>
  );
}
