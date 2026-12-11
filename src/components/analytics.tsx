"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Fire-and-forget first-party event tracking. Never blocks the UI. */
export function track(
  name: string,
  props?: Record<string, unknown>,
  path?: string,
): void {
  try {
    const body = JSON.stringify({
      name,
      path: path ?? (typeof window !== "undefined" ? window.location.pathname : undefined),
      props,
    });
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    /* analytics must never break the app */
  }
}

export function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    track("page_view", undefined, pathname);
  }, [pathname]);

  return null;
}
