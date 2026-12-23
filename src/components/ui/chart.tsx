"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
  };
};

type ChartContextProps = {
  config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }
  return context;
}

export function ChartContainer({
  id,
  className,
  children,
  config,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >["children"];
}) {
  const uniqueId = React.useId();
  const chartId = `chart-${id || uniqueId.replace(/:/g, "")}`;

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        className={cn(
          "flex aspect-video w-full justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-[#666666] [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-[#E8E7E2] [&_.recharts-tooltip-cursor]:stroke-[#E8E7E2]",
          className
        )}
        style={
          Object.fromEntries(
            Object.entries(config)
              .filter(([, v]) => Boolean(v.color))
              .map(([k, v]) => [`--color-${k}`, v.color!])
          ) as React.CSSProperties
        }
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;
export const ChartLegend = RechartsPrimitive.Legend;

export function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  formatter,
}: {
  active?: boolean;
  payload?: Array<{
    name?: string;
    dataKey?: string | number;
    value?: number | string;
    color?: string;
  }>;
  label?: string;
  className?: string;
  formatter?: (value: number | string, name: string) => string;
}) {
  const { config } = useChart();

  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div
      className={cn(
        "min-w-[160px] rounded-[10px] border border-[#E8E7E2] bg-white px-3 py-2 text-[12px] shadow-lg",
        className
      )}
    >
      {label && (
        <div className="mb-1.5 font-semibold text-[#171717] border-b border-[#E8E7E2]/60 pb-1">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const key = String(entry.dataKey || entry.name || idx);
          const itemConfig = config[key];
          const displayName = String(
            itemConfig?.label || entry.name || key
          );
          const displayVal =
            formatter && entry.value !== undefined
              ? formatter(entry.value, displayName)
              : String(entry.value ?? "");

          return (
            <div
              key={`${key}-${idx}`}
              className="flex items-center justify-between gap-3"
            >
              <span className="inline-flex items-center gap-1.5 text-[#666666]">
                <span
                  className="h-2.5 w-2.5 rounded-[3px]"
                  style={{
                    backgroundColor: entry.color || itemConfig?.color || "#056CB9",
                  }}
                />
                {displayName}
              </span>
              <span className="font-semibold text-[#171717]">{displayVal}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ChartLegendContent({
  payload,
  className,
}: {
  payload?: Array<{
    value?: string;
    dataKey?: string;
    color?: string;
  }>;
  className?: string;
}) {
  const { config } = useChart();
  if (!payload?.length) return null;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-4 pt-2 text-[12px]",
        className
      )}
    >
      {payload.map((item, idx) => {
        const key = String(item.dataKey || item.value || idx);
        const itemConfig = config[key];
        return (
          <div key={`${key}-${idx}`} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{
                backgroundColor: item.color || itemConfig?.color || "#056CB9",
              }}
            />
            <span className="text-[#666666]">
              {itemConfig?.label || item.value || key}
            </span>
          </div>
        );
      })}
    </div>
  );
}
