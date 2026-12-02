import Image from "next/image";

import { TraitInfoCard } from "@/components/trait-info-card";
import { Trait, TraitActivation } from "@/types";
import { getTraitActivation } from "@/utils/getTraitsActivation";

export function TraitItem({
  trait,
}: {
  trait: Trait & { traitCount: number };
}) {
  const activation: TraitActivation = getTraitActivation(
    trait.traitCount,
    trait.maxCount,
  ).label;

  const activeImageUrl =
    activation === "Maxed" ? trait.whiteImageUrl : trait.imageUrl;

  return (
    <TraitInfoCard trait={trait} asChild>
      <div className="flex w-7 flex-col items-center border-none bg-transparent p-0">
        <div
          className={`flex size-7 items-center justify-center rounded-full border border-black ${
            activation === "Maxed" ? "" : "bg-black/75 dark:bg-black/40"
          }`}
          style={{
            backgroundColor: activation === "Maxed" ? `${trait.color}` : "",
          }}
        >
          {activeImageUrl ? (
            <Image
              src={activeImageUrl}
              width={64}
              height={64}
              alt={trait.name}
              loading="lazy"
              className={`w-5 ${activation === "Banned" || activation === "Inactive" ? "grayscale" : ""} ${
                activation === "Maxed"
                  ? "drop-shadow-sm drop-shadow-black/50"
                  : ""
              }`}
            />
          ) : (
            <div className="bg-muted size-5 rounded-full" />
          )}
        </div>
        <p
          className={`-mt-2 ml-7 rounded-full bg-black px-1.5 py-0.5 text-[0.6rem] font-bold ${
            activation === "Banned" || activation === "Inactive"
              ? "text-muted-foreground"
              : ""
          }`}
        >
          <span
            className={`dark ${
              activation === "Banned" || activation === "Inactive"
                ? "text-foreground"
                : "text-green-500"
            }`}
          >
            {trait.traitCount}
          </span>
          <span
            className={`dark ${
              activation === "Maxed" ? "text-green-500" : "text-foreground"
            }`}
          >
            /{trait.maxCount}
          </span>
        </p>
      </div>
    </TraitInfoCard>
  );
}
