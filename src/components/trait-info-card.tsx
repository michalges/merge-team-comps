import Image from "next/image";
import { ReactNode } from "react";

import { Trait } from "@/types";
import { getTraitsActivation } from "@/utils/getTraitsActivation";

import { DescriptionText } from "./description-text";
import { InfoCard, InfoCardContent, InfoCardTrigger } from "./ui/info-card";

function getTraitTierDescriptions(trait: Trait) {
  return getTraitsActivation(trait.maxCount).flatMap((tier) => {
    switch (tier.label) {
      case "Active":
        return [{ count: tier.value, description: trait.descriptionActive }];
      case "Maxed":
        return [{ count: tier.value, description: trait.descriptionMaxed }];
      default:
        return [];
    }
  });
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
          <DescriptionText text={trait.description} />
          {getTraitTierDescriptions(trait).map((tier) => (
            <DescriptionText
              key={tier.count}
              text={tier.description}
              prefix={`[${tier.count}] `}
            />
          ))}
        </div>
      </InfoCardContent>
    </InfoCard>
  );
}
