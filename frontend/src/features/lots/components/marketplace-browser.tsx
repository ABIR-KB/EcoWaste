"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  LOT_STATUS_BADGE_COLOURS,
  LOT_STATUS_LABELS,
  MATERIAL_BADGE_COLOURS,
  MATERIAL_LABELS,
  MATERIAL_OPTIONS,
} from "@/lib/constants";
import type { MarketplaceLot, Paginated } from "@/lib/types";

type SortOption = "newest" | "quantity";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "quantity", label: "Largest quantity" },
];

function formatQuantity(quantity: number) {
  return Number.isInteger(quantity)
    ? String(quantity)
    : String(Number(quantity.toFixed(3)));
}

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof ApiClientError ? caught.message : fallback;
}

function LotCard({ lot }: { lot: MarketplaceLot }) {
  return (
    <Link
      href={`/lots/${lot.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eco-600"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
        {lot.photoPath ? (
          <Image
            src={lot.photoPath}
            alt={`${MATERIAL_LABELS[lot.material]} lot photo`}
            width={640}
            height={480}
            unoptimized
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-stone-100 to-eco-50 text-stone-400">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-9"
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="8.5" cy="9.5" r="1.5" />
              <path d="m21 15-4.5-4.5L9 18" />
            </svg>
            <span className="text-xs font-medium">No photo</span>
          </div>
        )}
        <div className="absolute top-3 left-3">
          <Badge className={MATERIAL_BADGE_COLOURS[lot.material]}>
            {MATERIAL_LABELS[lot.material]}
          </Badge>
        </div>
      </div>

      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-lg font-semibold text-stone-950">
            {formatQuantity(lot.quantity)} {lot.unit}
          </p>
          <Badge className={LOT_STATUS_BADGE_COLOURS[lot.status]}>
            {LOT_STATUS_LABELS[lot.status]}
          </Badge>
        </div>

        <div className="space-y-1 text-sm text-stone-600">
          <p className="flex items-start gap-1.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="mt-0.5 size-4 shrink-0 text-stone-400"
            >
              <path
                fillRule="evenodd"
                d="m9.69 18.933.003.001a.75.75 0 0 0 .614 0l.003-.001.009-.005.03-.015a10.3 10.3 0 0 0 .497-.272c.322-.185.772-.462 1.22-.82 1.004-.8 2.03-1.9 2.782-3.19C15.598 13.35 16.25 11.79 16.25 10a6.25 6.25 0 1 0-12.5 0c0 1.79.652 3.35 1.602 4.63.752 1.29 1.778 2.39 2.782 3.19.448.358.898.635 1.22.82a10.3 10.3 0 0 0 .526.287l.03.015.01.005ZM10 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"
                clipRule="evenodd"
              />
            </svg>
            <span className="line-clamp-2">{lot.location}</span>
          </p>
          <p className="text-xs text-stone-500">Listed by {lot.sellerName}</p>
        </div>

        <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-eco-700">
          View lot
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </span>
      </CardContent>
    </Link>
  );
}

function LoadingGrid() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="overflow-hidden">
          <div className="aspect-[4/3] animate-pulse bg-stone-200" />
          <CardContent className="space-y-3">
            <div className="h-5 w-24 animate-pulse rounded bg-stone-200" />
            <div className="h-4 w-full animate-pulse rounded bg-stone-100" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-stone-100" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function MarketplaceBrowser() {
  const [material, setMaterial] = useState("");
  const [location, setLocation] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");

  const [appliedMaterial, setAppliedMaterial] = useState("");
  const [appliedLocation, setAppliedLocation] = useState("");
  const [appliedSort, setAppliedSort] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [result, setResult] = useState<Paginated<MarketplaceLot> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      sort: appliedSort,
      page: String(page),
      limit: "12",
    });

    if (appliedMaterial) {
      params.set("material", appliedMaterial);
    }

    if (appliedLocation.trim()) {
      params.set("location", appliedLocation.trim());
    }

    apiClient
      .get<Paginated<MarketplaceLot>>(`/api/lots?${params.toString()}`)
      .then((response) => {
        if (!active) return;
        setResult(response);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(
          errorMessage(caught, "Unable to load the marketplace. Try again."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedMaterial, appliedLocation, appliedSort, page, reloadKey]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setPage(1);
    setAppliedMaterial(material);
    setAppliedLocation(location);
    setAppliedSort(sort);
    setReloadKey((key) => key + 1);
  }

  function resetFilters() {
    setMaterial("");
    setLocation("");
    setSort("newest");
    setAppliedMaterial("");
    setAppliedLocation("");
    setAppliedSort("newest");
    setPage(1);
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  function goToPage(target: number) {
    setLoading(true);
    setPage(target);
  }

  function retry() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent>
          <form
            onSubmit={applyFilters}
            className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1fr_auto] lg:items-end"
          >
            <Select
              label="Material"
              name="material"
              options={MATERIAL_OPTIONS}
              placeholder="All materials"
              value={material}
              onChange={(event) => setMaterial(event.target.value)}
            />
            <Input
              label="Location"
              name="location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="e.g. Riverside"
            />
            <Select
              label="Sort"
              name="sort"
              options={SORT_OPTIONS}
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
            />
            <div className="flex items-center gap-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Searching…" : "Apply filters"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                disabled={loading}
              >
                Reset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? (
        <Card>
          <CardContent className="space-y-4 py-12 text-center">
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
            <Button type="button" variant="outline" onClick={retry}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : loading ? (
        <LoadingGrid />
      ) : result && result.items.length === 0 ? (
        <Card>
          <CardContent className="space-y-4 py-12 text-center">
            <p className="text-base font-semibold text-stone-900">
              No lots match these filters.
            </p>
            <p className="text-sm text-stone-500">
              Try a different material or a wider location.
            </p>
            <Button type="button" variant="outline" onClick={resetFilters}>
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : result ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-stone-500">
              {result.total} {result.total === 1 ? "lot" : "lots"} found
            </p>
            <p className="text-sm text-stone-500">
              Page {result.page} of {result.pages}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((lot) => (
              <LotCard key={lot.id} lot={lot} />
            ))}
          </div>

          {result.pages > 1 ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={result.page <= 1 || loading}
                onClick={() => goToPage(result.page - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-stone-600">
                Page {result.page} of {result.pages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={result.page >= result.pages || loading}
                onClick={() => goToPage(result.page + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
