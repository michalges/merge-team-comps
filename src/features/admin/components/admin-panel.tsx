"use client";

import { LogOut, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { OrbBadge } from "@/components/orb-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trait, TroopWithTraits } from "@/types";

import { logout } from "../api/auth";
import { generateCombinations } from "../api/combinations";
import { deleteTrait } from "../api/traits";
import { deleteTroop } from "../api/troops";
import { DeleteButton } from "./delete-button";
import { TraitDialog } from "./trait-dialog";
import { TroopDialog } from "./troop-dialog";

export function AdminPanel({
  initialTroops,
  initialTraits,
}: {
  initialTroops: TroopWithTraits[];
  initialTraits: Trait[];
}) {
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();

  async function handleGenerateCombinations() {
    setIsGenerating(true);
    toast.info("Generating combinations... This may take a while.", {
      duration: 10000,
    });
    try {
      await generateCombinations();
      toast.success("Combinations generated successfully!");
    } catch {
      toast.error("Failed to generate combinations.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <Button
          onClick={handleGenerateCombinations}
          disabled={isGenerating}
          variant="destructive"
        >
          {isGenerating ? "Generating..." : "Run Combinations Generation"}
        </Button>
        <Button onClick={handleLogout} variant="outline" size="icon">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Troops ({initialTroops.length})</CardTitle>
            <TroopDialog allTraits={initialTraits}>
              <Button>
                <Plus /> Add Troop
              </Button>
            </TroopDialog>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2">
              {initialTroops.map((troop) => (
                <div
                  key={troop.id}
                  className="flex items-center justify-between rounded-lg border p-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{troop.name}</span>
                    {troop.orbOnly && <OrbBadge withLabel />}
                  </div>
                  <div className="flex gap-2">
                    <TroopDialog troop={troop} allTraits={initialTraits}>
                      <Button variant="outline" size="sm" className="px-4">
                        Edit
                      </Button>
                    </TroopDialog>
                    <DeleteButton
                      onDelete={() => deleteTroop(troop.id)}
                      itemName={troop.name}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Traits ({initialTraits.length})</CardTitle>
            <TraitDialog>
              <Button>
                <Plus /> Add Trait
              </Button>
            </TraitDialog>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2">
              {initialTraits.map((trait) => (
                <div
                  key={trait.id}
                  className="flex items-center justify-between rounded-lg border p-2"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="size-4 rounded-full"
                      style={{ backgroundColor: trait.color }}
                    />
                    <span className="font-semibold">{trait.name}</span>
                  </div>
                  <div className="flex gap-2">
                    <TraitDialog trait={trait}>
                      <Button variant="outline" size="sm" className="px-4">
                        Edit
                      </Button>
                    </TraitDialog>
                    <DeleteButton
                      onDelete={() => deleteTrait(trait.id)}
                      itemName={trait.name}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
