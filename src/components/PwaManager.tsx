"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { MingleIcon } from "@/components/MingleLogo";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "mingle_pwa_prompt_dismissed_v1";

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in restricted contexts
      });
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    if (isStandalone) return;

    const alreadyDismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
    setDismissed(alreadyDismissed);

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    // Detect iOS Safari (no beforeinstallprompt event)
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    if (isIos && isSafari && !alreadyDismissed) {
      setShowIosHint(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  function handleDismiss() {
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIosHint(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  }

  if (dismissed || (!deferredPrompt && !showIosHint)) {
    return null;
  }

  return (
    <div className="animate-pop-in pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
      <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-full border border-white/90 bg-white/90 py-2 pr-2 pl-3.5 shadow-[0_10px_35px_rgba(28,21,32,0.12)] backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF0F2]">
            <MingleIcon className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#1C1520]">
              Install Mingle App
            </p>
            <p className="truncate text-[11px] text-[#6E6273]">
              {showIosHint ? (
                <span className="inline-flex items-center gap-1">
                  Tap <Share className="inline h-3 w-3" /> then &ldquo;Add to
                  Home Screen&rdquo;
                </span>
              ) : (
                "Fast access right from your home screen"
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1 rounded-full bg-[#E84A5F] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#D1364C] active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#7D7082] transition hover:bg-[#FAF5F6] hover:text-[#1C1520]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
