import { ReactNode } from "react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_ROW_COUNT = 8;
const SKELETON_ACTION_COUNT = 3;
const SKELETON_RELATED_COUNT = 3;

function SkeletonListCard({ preview }: { preview: ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-7 w-24" />
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROW_COUNT }, (_, rowIndex) => (
            <div
              key={rowIndex}
              className="flex items-center gap-3 rounded-lg border p-2"
            >
              <div className="flex items-center gap-2">{preview}</div>
              <Skeleton className="h-4 w-28" />
              <div className="flex flex-1 items-center gap-1">
                {Array.from({ length: SKELETON_RELATED_COUNT }, (_, index) => (
                  <Skeleton key={index} className="size-5 rounded-full" />
                ))}
              </div>
              <div className="flex gap-1">
                {Array.from({ length: SKELETON_ACTION_COUNT }, (_, index) => (
                  <Skeleton key={index} className="size-8" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="size-7" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonListCard
          preview={<Skeleton className="size-10 rounded-full" />}
        />
        <SkeletonListCard
          preview={
            <>
              <Skeleton className="size-8" />
              <Skeleton className="size-8" />
            </>
          }
        />
      </div>
    </div>
  );
}
