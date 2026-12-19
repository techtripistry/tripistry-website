"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Card";

const GoaLocationPickerClient = dynamic(
  () => import("@/components/map/GoaLocationPickerClient"),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="h-[240px] w-full rounded-[12px]" />
    ),
  }
);

export function GoaLocationPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number;
  lng: number;
  onChange: (coords: { lat: number; lng: number }) => void;
}) {
  return <GoaLocationPickerClient lat={lat} lng={lng} onChange={onChange} />;
}
