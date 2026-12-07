"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const LOCAL_INSTALLED_KEY = "mingle_pwa_installed_v1";

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function readPersistedInstalled(): boolean {
  if (typeof window === "undefined") return false;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true;
  if (standalone) return true;
  try {
    return window.localStorage.getItem(LOCAL_INSTALLED_KEY) === "1";
  } catch {
    return false;
  }
}

function writePersistedInstalled(installed: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (installed) {
      window.localStorage.setItem(LOCAL_INSTALLED_KEY, "1");
    } else {
      window.localStorage.removeItem(LOCAL_INSTALLED_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(cachedDeferredPrompt);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    readPersistedInstalled()
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const standalone =
      mediaQuery.matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;

    if (standalone) {
      writePersistedInstalled(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(ua);
    const safari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);

    const sync = () => {
      setDeferredPrompt(cachedDeferredPrompt);
      setIsIosSafari(ios && safari);
    };
    listeners.add(sync);

    // Sync iOS Safari detection asynchronously to satisfy react-hooks/set-state-in-effect
    const initTimer = window.setTimeout(() => {
      setIsIosSafari(ios && safari);
      if (standalone) {
        setIsInstalled(true);
      }
    }, 0);

    function onBeforeInstall(e: Event) {
      e.preventDefault();
      cachedDeferredPrompt = e as BeforeInstallPromptEvent;
      // If beforeinstallprompt fires, the app is not installed (or was uninstalled)
      writePersistedInstalled(false);
      setIsInstalled(false);
      notifyListeners();
    }

    function onAppInstalled() {
      cachedDeferredPrompt = null;
      writePersistedInstalled(true);
      setIsInstalled(true);
      notifyListeners();
    }

    function onDisplayModeChange(e: MediaQueryListEvent) {
      if (e.matches) {
        writePersistedInstalled(true);
        setIsInstalled(true);
      }
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    mediaQuery.addEventListener("change", onDisplayModeChange);

    return () => {
      window.clearTimeout(initTimer);
      listeners.delete(sync);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      mediaQuery.removeEventListener("change", onDisplayModeChange);
    };
  }, []);

  async function triggerInstall(): Promise<"prompted" | "ios" | "unavailable"> {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        cachedDeferredPrompt = null;
        writePersistedInstalled(true);
        setIsInstalled(true);
        notifyListeners();
      }
      return "prompted";
    }
    if (isIosSafari) {
      return "ios";
    }
    return "unavailable";
  }

  const canShowInstall = !isInstalled;

  return { canShowInstall, isInstalled, isIosSafari, triggerInstall };
}
