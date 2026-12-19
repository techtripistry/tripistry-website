"use client";

import dynamic from "next/dynamic";
import type { MapListingItem } from "@/components/map/GoaListingsMapClient";
import { Skeleton } from "@/components/ui/Card";

const GoaListingsMapClient = dynamic(
  () => import("@/components/map/GoaListingsMapClient"),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="h-[340px] sm:h-[420px] w-full rounded-[16px]" />
    ),
  }
);

export type { MapListingItem };

export function GoaListingsMap({
  items,
  heightClass,
  singleMode = false,
}: {
  items: MapListingItem[];
  heightClass?: string;
  singleMode?: boolean;
}) {
  return (
    <GoaListingsMapClient
      items={items}
      heightClass={heightClass}
      singleMode={singleMode}
    />
  );
}
