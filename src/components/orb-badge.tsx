import { Orbit } from "lucide-react";

import { cn } from "@/lib/utils";

export function OrbBadge({
  className,
  withLabel = false,
}: {
  className?: string;
  withLabel?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full bg-violet-600 px-1 py-0.5 text-[0.55rem] leading-none font-bold text-white shadow-sm",
        className,
      )}
      title="Orb-only: not in the normal shop"
    >
      <Orbit className="size-2.5" />
      {withLabel && <span>Orb-only</span>}
    </span>
  );
}
