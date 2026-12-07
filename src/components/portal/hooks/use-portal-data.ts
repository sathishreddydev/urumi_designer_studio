"use client";

import { useEffect, useState } from "react";

export function usePortalData(token: string) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const hasData = Boolean(data);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch(`/api/portal/${token}`);
        if (!res.ok) {
          setError("Invalid or expired portal link");
          return;
        }
        setData(await res.json());
      } catch {
        setError("Failed to load your outfit records");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [token]);

  useEffect(() => {
    if (!hasData) return;

    let active = true;
    let lastTimestamp = Date.now();
    let pollsSinceRefresh = 0;

    function refetch() {
      fetch(`/api/portal/${token}`)
        .then((response) => (response.ok ? response.json() : null))
        .then((nextData) => {
          if (nextData) setData(nextData);
        });
    }

    async function poll() {
      if (!active) return;
      try {
        const response = await fetch(
          `/api/portal/${token}/events?since=${lastTimestamp}`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const body = await response.json();
        pollsSinceRefresh += 1;
        if (body.hasUpdates || pollsSinceRefresh >= 8) {
          refetch();
          pollsSinceRefresh = 0;
        }
        if (body.serverTime) lastTimestamp = body.serverTime;
      } catch {
        // Polling is best-effort; the initial request handles visible load errors.
      }
    }

    const intervalId = setInterval(poll, 4000);
    poll();
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [hasData, token]);

  return { data, loading, error };
}
