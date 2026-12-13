"use client";

import type { EventType } from "@prisma/client";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiClientError, apiClient } from "@/lib/api-client";
import { EVENT_TYPE_LABELS } from "@/lib/constants";
import type { TimelineEvent } from "../types";

type IconName =
  | "plus"
  | "tag"
  | "check"
  | "pencil"
  | "refresh"
  | "trash"
  | "bag"
  | "check-circle"
  | "x-circle";

const EVENT_STYLES: Record<
  EventType,
  { icon: IconName; circle: string }
> = {
  LOT_CREATED: {
    icon: "plus",
    circle: "bg-eco-100 text-eco-700 ring-eco-200",
  },
  LABEL_SET_MANUALLY: {
    icon: "tag",
    circle: "bg-violet-100 text-violet-700 ring-violet-200",
  },
  LABEL_CONFIRMED: {
    icon: "check",
    circle: "bg-sky-100 text-sky-700 ring-sky-200",
  },
  LABEL_CORRECTED: {
    icon: "pencil",
    circle: "bg-amber-100 text-amber-700 ring-amber-200",
  },
  LOT_UPDATED: {
    icon: "refresh",
    circle: "bg-cyan-100 text-cyan-700 ring-cyan-200",
  },
  LOT_REMOVED: {
    icon: "trash",
    circle: "bg-stone-200 text-stone-600 ring-stone-300",
  },
  ORDER_PLACED: {
    icon: "bag",
    circle: "bg-orange-100 text-orange-700 ring-orange-200",
  },
  HANDOVER_CONFIRMED: {
    icon: "check-circle",
    circle: "bg-eco-100 text-eco-700 ring-eco-200",
  },
  ORDER_CANCELLED: {
    icon: "x-circle",
    circle: "bg-red-100 text-red-700 ring-red-200",
  },
};

const ICON_PATHS: Record<IconName, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  tag: (
    <>
      <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
      <circle cx="7" cy="7" r="1" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  pencil: (
    <>
      <path d="m15 5 4 4" />
      <path d="M4 20l4-1 11-11a2.83 2.83 0 0 0-4-4L4 15l0 5Z" />
    </>
  ),
  refresh: (
    <>
      <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
      <path d="M3 21v-5h5" />
      <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
      <path d="M21 3v5h-5" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  bag: (
    <>
      <path d="M6 7h12l1 13H5L6 7Z" />
      <path d="M9 7a3 3 0 0 1 6 0" />
    </>
  ),
  "check-circle": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  "x-circle": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
};

const absoluteFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();

  if (diff < 60_000) {
    return "Just now";
  }

  const minutes = Math.floor(diff / 60_000);

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 30) {
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }

  const months = Math.floor(days / 30);

  if (months < 12) {
    return `${months} month${months === 1 ? "" : "s"} ago`;
  }

  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

function EventIcon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

export function Timeline({ lotId }: { lotId: number | string }) {
  const [events, setEvents] = useState<TimelineEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (window.location.hash === "#history") {
      sectionRef.current?.scrollIntoView({ block: "start" });
    }
  }, []);

  useEffect(() => {
    let active = true;

    apiClient
      .get<{ events: TimelineEvent[] }>(
        `/api/lots/${encodeURIComponent(String(lotId))}/timeline`,
      )
      .then((response) => {
        if (!active) return;
        setEvents(response.events);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(
          caught instanceof ApiClientError
            ? caught.message
            : "Unable to load this lot's history. Please try again.",
        );
      });

    return () => {
      active = false;
    };
  }, [lotId, reloadKey]);

  function retry() {
    setEvents(null);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  return (
    <section
      ref={sectionRef}
      id="history"
      aria-labelledby="history-heading"
      className="scroll-mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="history-heading"
            className="text-base font-semibold text-stone-900"
          >
            Lot history
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Append-only record of this lot&apos;s lifecycle.
          </p>
        </div>
        {events ? (
          <Badge variant="neutral">
            {events.length} {events.length === 1 ? "event" : "events"}
          </Badge>
        ) : null}
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center">
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={retry}
          >
            Try again
          </Button>
        </div>
      ) : !events ? (
        <div className="mt-6 space-y-4">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex gap-4">
              <div className="size-10 shrink-0 animate-pulse rounded-full bg-stone-200" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-4 w-40 animate-pulse rounded bg-stone-200" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-stone-100" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-500">
          No history has been recorded for this lot yet.
        </p>
      ) : (
        <ol className="mt-6">
          {events.map((event, index) => {
            const style = EVENT_STYLES[event.type];

            return (
              <li
                key={event.id}
                className="relative flex gap-4 pb-6 last:pb-0"
              >
                {index < events.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-10 left-5 h-[calc(100%-2.5rem)] w-px bg-stone-200"
                  />
                ) : null}

                <span
                  className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-1 ${style.circle}`}
                >
                  <EventIcon name={style.icon} />
                </span>

                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold text-stone-900">
                      {EVENT_TYPE_LABELS[event.type]}
                    </p>
                    <time
                      dateTime={event.createdAt}
                      className="text-xs text-stone-500"
                    >
                      {relativeTime(event.createdAt)}
                    </time>
                    <span aria-hidden="true" className="text-xs text-stone-300">
                      ·
                    </span>
                    <time
                      dateTime={event.createdAt}
                      className="text-xs text-stone-400"
                    >
                      {absoluteFormatter.format(new Date(event.createdAt))}
                    </time>
                  </div>
                  <p className="mt-1 text-sm text-stone-600">{event.note}</p>
                  <p className="mt-1 text-xs text-stone-400">
                    Actor: {event.actorName}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
