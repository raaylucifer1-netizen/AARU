"use client";

import { useEffect } from "react";

export default function PresenceHeartbeat({ enabled = true }: { enabled?: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const ping = async () => {
      if (!active || document.visibilityState === "hidden") return;
      try {
        const res = await fetch("/api/presence", {
          method: "POST",
          keepalive: true,
        });
        if (res.status === 403) {
          const data = await res.json().catch(() => ({}));
          if (data?.code === "ACCOUNT_SUSPENDED") {
            window.location.assign("/login?error=suspended");
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    ping();
    const interval = setInterval(ping, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") ping();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  return null;
}
