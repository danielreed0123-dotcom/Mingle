"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(cachedDeferredPrompt);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);
    if (standalone) return;

    const ua = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(ua);
    const safari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    setIsIosSafari(ios && safari);

    const sync = () => setDeferredPrompt(cachedDeferredPrompt);
    listeners.add(sync);

    function onBeforeInstall(e: Event) {
      e.preventDefault();
      cachedDeferredPrompt = e as BeforeInstallPromptEvent;
      notifyListeners();
    }

    function onAppInstalled() {
      cachedDeferredPrompt = null;
      setIsStandalone(true);
      notifyListeners();
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      listeners.delete(sync);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  async function triggerInstall(): Promise<"prompted" | "ios" | "unavailable"> {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        cachedDeferredPrompt = null;
        setIsStandalone(true);
        notifyListeners();
      }
      return "prompted";
    }
    if (isIosSafari) {
      return "ios";
    }
    return "unavailable";
  }

  const canShowInstall = !isStandalone;

  return { canShowInstall, isIosSafari, triggerInstall };
}
