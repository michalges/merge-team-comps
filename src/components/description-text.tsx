import { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function DescriptionText({
  text,
  prefix,
  className,
}: {
  text: string | null;
  prefix?: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-muted-foreground text-xs", className)}>
      {prefix}
      {text ?? <span className="italic opacity-60">No description yet</span>}
    </p>
  );
}
