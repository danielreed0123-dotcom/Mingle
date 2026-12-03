"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MingleIcon } from "@/components/MingleLogo";

/**
 * Displays a smooth Mingle logo loading overlay whenever navigating between screens.
 */
export function RouteTransitionLoader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const prevPathnameRef = useRef(pathname);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function clearTimers() {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    }

    function startLoader() {
      clearTimers();
      setVisible(true);
      // Safety fallback so loader never stays stuck
      safetyTimerRef.current = setTimeout(() => {
        setVisible(false);
      }, 2500);
    }

    function handleDocumentClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || anchor.target === "_blank") return;

      const targetPath = href.split("?")[0].split("#")[0];
      if (targetPath === pathname) return;

      startLoader();
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("mingle-route-start", startLoader);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("mingle-route-start", startLoader);
      clearTimers();
    };
  }, [pathname]);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        setVisible(false);
      }, 260);
    }
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Loading screen"
      className="animate-backdrop-in fixed inset-0 z-[100] flex items-center justify-center bg-[#FFFBF7]/75 backdrop-blur-md"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="animate-logo-loader flex h-20 w-20 items-center justify-center rounded-full border border-white bg-white shadow-[0_12px_40px_rgba(232,74,95,0.22)]">
          <MingleIcon className="h-12 w-12" />
        </div>
        <span className="font-serif text-lg font-normal italic tracking-tight text-[#1C1520]">
          Mingle
        </span>
      </div>
    </div>
  );
}
