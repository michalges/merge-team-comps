"use client";

import { Pencil } from "lucide-react";
import { ComponentProps, ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { DeleteButton } from "./delete-button";
import { HiddenToggleButton } from "./hidden-toggle-button";

function EditButton({
  itemName,
  ...props
}: { itemName: string } & ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label={`Edit ${itemName}`}
      title="Edit"
      {...props}
    >
      <Pencil />
    </Button>
  );
}

function HiddenBadge() {
  return (
    <Badge
      variant="secondary"
      tooltip="Out of rotation: excluded from combinations and the site"
    >
      Hidden
    </Badge>
  );
}

export function AdminItemList({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_auto_1fr_auto] gap-x-3 gap-y-2">
      {children}
    </div>
  );
}

export function AdminItemRow({
  name,
  isHidden,
  preview,
  related,
  onToggleHidden,
  onDelete,
  renderEditDialog,
}: {
  name: string;
  isHidden: boolean;
  preview: ReactNode;
  related: ReactNode;
  onToggleHidden: (isHidden: boolean) => Promise<void>;
  onDelete: () => Promise<void>;
  renderEditDialog: (trigger: ReactNode) => ReactNode;
}) {
  return (
    <div
      className="col-span-full grid grid-cols-subgrid items-center rounded-lg border p-2 data-hidden:opacity-60"
      data-hidden={isHidden || undefined}
    >
      <div className="flex items-center gap-2">{preview}</div>
      <span className="font-semibold">{name}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {related}
        {isHidden && <HiddenBadge />}
      </div>
      <div className="flex gap-1">
        <HiddenToggleButton
          isHidden={isHidden}
          onToggle={onToggleHidden}
          itemName={name}
        />
        {renderEditDialog(<EditButton itemName={name} />)}
        <DeleteButton onDelete={onDelete} itemName={name} />
      </div>
    </div>
  );
}
