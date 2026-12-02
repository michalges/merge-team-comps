"use client";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFilters } from "@/hooks/use-filters";

export function TraitCounts() {
  const {
    filters,
    setMinActive2Traits,
    setMinActive4Traits,
    setMinActive6Traits,
  } = useFilters();

  const counts = [
    {
      label: "2-trait counts",
      value: filters.minActive2Traits,
      setValue: setMinActive2Traits,
      maxOption: 6,
    },
    {
      label: "4-trait counts",
      value: filters.minActive4Traits,
      setValue: setMinActive4Traits,
      maxOption: 3,
    },
    {
      label: "6-trait counts",
      value: filters.minActive6Traits,
      setValue: setMinActive6Traits,
      maxOption: 2,
    },
  ];

  return (
    <div className="flex w-full flex-col gap-2">
      {counts.map(({ label, value, setValue, maxOption }) => (
        <div key={label} className="space-y-2">
          <Label className="text-muted-foreground text-xs">{label}</Label>
          <Select
            value={value ? String(value) : "0"}
            onValueChange={(val) => setValue(val === "0" ? null : Number(val))}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select count" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>{label}</SelectLabel>
                <SelectItem value="0">Any</SelectItem>
                {Array.from({ length: maxOption }, (_, i) => i + 1).map(
                  (num) => (
                    <SelectItem key={num} value={String(num)}>
                      {num}
                    </SelectItem>
                  ),
                )}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      ))}
    </div>
  );
}
