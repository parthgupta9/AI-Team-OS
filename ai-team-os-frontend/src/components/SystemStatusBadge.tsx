"use client";

import { useEffect, useState } from "react";
import { getApiHealth, getDbHealth } from "@/services/health.service";

type StatusState = "checking" | "online" | "offline";

async function fetchStatuses(): Promise<{
  api: StatusState;
  db: StatusState;
  checkedAt: string;
}> {
  const [apiResult, dbResult] = await Promise.allSettled([
    getApiHealth(),
    getDbHealth(),
  ]);

  return {
    api:
      apiResult.status === "fulfilled" && apiResult.value.success
        ? "online"
        : "offline",
    db:
      dbResult.status === "fulfilled" &&
      dbResult.value.database === "connected"
        ? "online"
        : "offline",
    checkedAt: new Date().toLocaleTimeString(),
  };
}

export function SystemStatusBadge() {
  const [apiStatus, setApiStatus] = useState<StatusState>("checking");
  const [dbStatus, setDbStatus] = useState<StatusState>("checking");
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void fetchStatuses().then((result) => {
      if (!active) return;
      setApiStatus(result.api);
      setDbStatus(result.db);
      setLastChecked(result.checkedAt);
    });

    return () => {
      active = false;
    };
  }, []);

  async function handleRefresh() {
    setApiStatus("checking");
    setDbStatus("checking");

    const result = await fetchStatuses();
    setApiStatus(result.api);
    setDbStatus(result.db);
    setLastChecked(result.checkedAt);
  }

  const badgeClass = (state: StatusState) => {
    if (state === "online") {
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    }
    if (state === "offline") {
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
    }
    return "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30";
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5 text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Backend Status:
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass(apiStatus)}`}
        >
          API: {apiStatus}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass(dbStatus)}`}
        >
          PostgreSQL: {dbStatus}
        </span>
        {lastChecked && (
          <span className="text-xs text-zinc-500">
            Checked at {lastChecked}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => void handleRefresh()}
        className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
      >
        Refresh
      </button>
    </div>
  );
}
