"use client";

import { ChevronDown } from "lucide-react";
import { ReactNode } from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function SidebarBox({
  label,
  defaultOpen = false,
  isActive = false,
  children,
}: {
  label: string;
  defaultOpen?: boolean;
  isActive?: boolean;
  children: ReactNode;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="group/collapsible">
      <SidebarGroup className="bg-sidebar-accent gap-1 rounded-lg group-data-[state=open]/collapsible:pb-2">
        <SidebarGroupLabel asChild className="px-0">
          <CollapsibleTrigger>
            <div className="flex items-center gap-2">
              {label}
              {isActive && (
                <div className="bg-primary size-1.5 shrink-0 rounded-full" />
              )}
            </div>
            <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
          </CollapsibleTrigger>
        </SidebarGroupLabel>
        <CollapsibleContent
          className={cn(
            "overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down",
          )}
        >
          <SidebarGroupContent className="space-y-1">
            {children}
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
}
