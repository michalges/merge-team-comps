"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function HiddenToggleButton({
  isHidden,
  onToggle,
  itemName,
}: {
  isHidden: boolean;
  onToggle: (isHidden: boolean) => Promise<void>;
  itemName: string;
}) {
  const [isToggling, setIsToggling] = useState(false);

  async function handleToggle() {
    setIsToggling(true);
    try {
      await onToggle(!isHidden);
      toast.success(
        `${itemName} ${isHidden ? "shown" : "hidden"}. Regenerate combinations to apply.`,
      );
    } catch {
      toast.error(`Failed to ${isHidden ? "show" : "hide"} ${itemName}`);
    } finally {
      setIsToggling(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isToggling}
      onClick={handleToggle}
      aria-label={isHidden ? `Show ${itemName}` : `Hide ${itemName}`}
      title={isHidden ? "Show (back in rotation)" : "Hide (out of rotation)"}
      className="px-4"
    >
      {isHidden ? <EyeOff /> : <Eye />}
    </Button>
  );
}
