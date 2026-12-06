"use client";

import { useEffect } from "react";

/**
 * Registers the Mingle PWA service worker on mount.
 * The install CTA lives as a separate pill beside BottomDock.
 */
export function PwaManager() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in restricted contexts
      });
    }
  }, []);

  return null;
}
