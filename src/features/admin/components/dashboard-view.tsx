"use client";

import { useEffect, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { DashboardStats } from "../service";
import {
  KgByMaterialChart,
  LotsByStatusChart,
  LotsPerDayChart,
} from "./admin-charts";

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-sm font-medium text-stone-500">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold text-stone-900">{value}</p>
        {sub ? <p className="mt-0.5 text-xs text-stone-400">{sub}</p> : null}
      </CardContent>
    </Card>
  );
}

export function DashboardView() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<DashboardStats>("/api/admin/stats")
      .then(setStats)
      .catch((e: unknown) => {
        setError(
          e instanceof ApiClientError
            ? e.message
            : "Could not load dashboard stats.",
        );
      });
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center">
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-stone-100"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Users"
          value={stats.users}
          sub={`${stats.activeUsers} active`}
        />
        <StatCard
          label="Lots"
          value={stats.lots}
          sub={`${stats.availableLots} available`}
        />
        <StatCard
          label="Orders"
          value={stats.orders}
          sub={`${stats.pendingOrders} pending`}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-stone-700">
              kg by material
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <KgByMaterialChart data={stats.kgByMaterial} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-stone-700">
              Lots by status
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <LotsByStatusChart data={stats.lotsByStatus} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-stone-700">
            Lots created — last 14 days
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <LotsPerDayChart data={stats.lotsPerDay} />
        </CardContent>
      </Card>
    </div>
  );
}
