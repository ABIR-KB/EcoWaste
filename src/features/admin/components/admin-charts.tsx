"use client";

import type { PieLabelRenderProps } from "recharts";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { DashboardStats } from "../service";

const MATERIAL_COLOURS: Record<string, string> = {
  Plastic: "#38bdf8",
  Paper: "#fbbf24",
  Cardboard: "#fb923c",
  Metal: "#94a3b8",
  Glass: "#34d399",
  Other: "#a8a29e",
};

const STATUS_COLOURS: Record<string, string> = {
  AVAILABLE: "#4ade80",
  RESERVED: "#fbbf24",
  SOLD: "#60a5fa",
  REMOVED: "#a8a29e",
};

export function KgByMaterialChart({
  data,
}: {
  data: DashboardStats["kgByMaterial"];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
        <XAxis dataKey="material" tick={{ fontSize: 12 }} />
        <YAxis unit=" kg" tick={{ fontSize: 11 }} width={56} />
        <Tooltip formatter={(v) => [`${Number(v).toFixed(1)} kg`, "Total"]} />
        <Bar dataKey="kg" radius={[4, 4, 0, 0]}>
          {data.map((entry) => (
            <Cell
              key={entry.material}
              fill={MATERIAL_COLOURS[entry.material] ?? "#6ee7b7"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LotsByStatusChart({
  data,
}: {
  data: DashboardStats["lotsByStatus"];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="status"
          cx="50%"
          cy="50%"
          outerRadius={90}
          innerRadius={48}
          label={(props: PieLabelRenderProps) => {
            const status = String(props.name ?? "");
            const pct = typeof props.percent === "number"
              ? `${(props.percent * 100).toFixed(0)}%`
              : "";
            return `${status} ${pct}`;
          }}
          labelLine={false}
        >
          {data.map((entry) => (
            <Cell
              key={entry.status}
              fill={STATUS_COLOURS[entry.status] ?? "#d6d3d1"}
            />
          ))}
        </Pie>
        <Tooltip formatter={(v) => [Number(v), "Lots"]} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function LotsPerDayChart({
  data,
}: {
  data: DashboardStats["lotsPerDay"];
}) {
  const display = data.map((d) => ({
    ...d,
    label: d.date.slice(5), // "MM-DD"
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart
        data={display}
        margin={{ top: 4, right: 8, bottom: 4, left: 8 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
        <Tooltip labelFormatter={(l) => `Date: ${String(l)}`} />
        <Line
          type="monotone"
          dataKey="count"
          stroke="#16a34a"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
          name="Lots created"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
