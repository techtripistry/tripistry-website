"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatINR } from "@/lib/utils";

export interface TimeSeriesPoint {
  dateKey: string;
  label: string;
  grossRevenue: number;
  commission: number;
  hostPayout: number;
  internalRevenue: number;
  externalRevenue: number;
  bookingsCount: number;
}

export interface ServiceBreakdownPoint {
  serviceType: string;
  revenue: number;
  commission: number;
  count: number;
}

const trendConfig: ChartConfig = {
  grossRevenue: { label: "Gross Revenue", color: "#056CB9" },
  commission: { label: "Platform Commission", color: "#23865A" },
  hostPayout: { label: "Net Host Payout", color: "#F59E0B" },
};

const serviceConfig: ChartConfig = {
  revenue: { label: "Revenue", color: "#056CB9" },
  commission: { label: "Commission", color: "#23865A" },
};

const splitConfig: ChartConfig = {
  internal: { label: "Internal (0% Comm.)", color: "#056CB9" },
  external: { label: "External (Host)", color: "#23865A" },
};

export function AdminChartsSection({
  timeSeries,
  serviceTypeBreakdown,
  internalRevenue,
  externalRevenue,
}: {
  timeSeries: TimeSeriesPoint[];
  serviceTypeBreakdown: ServiceBreakdownPoint[];
  internalRevenue: number;
  externalRevenue: number;
}) {
  const splitData = [
    { name: "internal", value: internalRevenue, fill: "#056CB9" },
    { name: "external", value: externalRevenue, fill: "#23865A" },
  ].filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Trend Area Chart */}
      <Card hoverable={false} className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Revenue, Commission &amp; Host Payout Trend</CardTitle>
          <CardDescription>
            Paid bookings performance across the selected timeframe
          </CardDescription>
        </CardHeader>
        <CardContent>
          {timeSeries.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-[13px] text-[#666666]">
              No paid bookings in this timeframe yet.
            </div>
          ) : (
            <ChartContainer config={trendConfig} className="h-[260px]">
              <AreaChart
                data={timeSeries}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                  width={52}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(val) => formatINR(Number(val))}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="grossRevenue"
                  stroke="#056CB9"
                  fill="#056CB9"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="commission"
                  stroke="#23865A"
                  fill="#23865A"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="hostPayout"
                  stroke="#F59E0B"
                  fill="#F59E0B"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Internal vs External Split */}
      <Card hoverable={false} className="lg:col-span-5">
        <CardHeader>
          <CardTitle>Internal vs External Revenue Split</CardTitle>
          <CardDescription>
            Internal (0% commission) vs Host-owned (commission-bearing)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {splitData.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-[13px] text-[#666666]">
              No revenue split data for this timeframe.
            </div>
          ) : (
            <ChartContainer config={splitConfig} className="h-[260px]">
              <PieChart>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(val) => formatINR(Number(val))}
                    />
                  }
                />
                <Pie
                  data={splitData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {splitData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <ChartLegend content={<ChartLegendContent />} />
              </PieChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Service-Type Bar Chart */}
      <Card hoverable={false} className="lg:col-span-12">
        <CardHeader>
          <CardTitle>Revenue &amp; Commission by Service Type</CardTitle>
          <CardDescription>
            Breakdown across Stays, Experiences, Rentals, and Store
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={serviceConfig} className="h-[240px]">
            <BarChart
              data={serviceTypeBreakdown}
              margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="serviceType"
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => String(v).toUpperCase()}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                width={52}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(val) => formatINR(Number(val))}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="revenue" fill="#056CB9" radius={[6, 6, 0, 0]} />
              <Bar dataKey="commission" fill="#23865A" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
