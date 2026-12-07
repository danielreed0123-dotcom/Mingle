"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  Download,
  MessageCircleHeart,
  Share,
  User,
  X,
} from "lucide-react";
import { MingleIcon } from "@/components/MingleLogo";
import { checkHasUnreadMessages } from "@/lib/chat-service";
import { useMyDockPresence } from "@/lib/presence";
import { usePwaInstall } from "@/lib/use-pwa-install";

interface BottomDockProps {
  active: "discover" | "ai" | "profile" | "chat";
}

/**
 * Floating glassmorphic bottom dock: [Discover · Mingle AI · Profile] + separate [Install] pill beside it.
 */
export function BottomDock({ active }: BottomDockProps) {
  const { canShowInstall, isInstalled, triggerInstall } = usePwaInstall();
  const { isOnline, avatarUrl, displayName } = useMyDockPresence();
  const [installTip, setInstallTip] = useState<"ios" | "manual" | null>(null);
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    let mounted = true;
    const refreshUnread = () => {
      checkHasUnreadMessages().then((unread) => {
        if (mounted) setHasUnread(unread);
      });
    };
    refreshUnread();
    window.addEventListener("mingle-messages-changed", refreshUnread);
    window.addEventListener("storage", refreshUnread);
    return () => {
      mounted = false;
      window.removeEventListener("mingle-messages-changed", refreshUnread);
      window.removeEventListener("storage", refreshUnread);
    };
  }, [active]);

  async function handleInstall() {
    const result = await triggerInstall();
    if (result === "ios") {
      setInstallTip((prev) => (prev === "ios" ? null : "ios"));
    } else if (result === "unavailable") {
      setInstallTip((prev) => (prev === "manual" ? null : "manual"));
    }
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex flex-col items-center gap-2 px-4"
    >
      {installTip && (
        <div className="animate-pop-in pointer-events-auto flex items-center gap-2 rounded-full border border-white/90 bg-white/95 px-4 py-2 text-xs font-medium text-[#1C1520] shadow-lg backdrop-blur-xl">
          {installTip === "ios" ? (
            <span>
              Tap <Share className="inline h-3.5 w-3.5 text-[#E84A5F]" /> then{" "}
              <strong>Add to Home Screen</strong>
            </span>
          ) : (
            <span>
              Open browser menu (<strong>⋮</strong>) →{" "}
              <strong>Install app</strong> /{" "}
              <strong>Add to Home Screen</strong>
            </span>
          )}
          <button
            type="button"
            onClick={() => setInstallTip(null)}
            aria-label="Close tip"
            className="rounded-full p-0.5 text-[#7D7082] hover:text-[#1C1520]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-center gap-2.5">
        {/* Main Dock Container: Discover · Mingle AI · Profile */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-2.5 py-2 shadow-[0_10px_35px_rgba(28,21,32,0.12)] backdrop-blur-xl sm:gap-3 sm:px-3.5">
          {/* Discover */}
          <Link
            href="/"
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 active:scale-95 sm:px-4 ${
              active === "discover"
                ? "bg-[#E84A5F] text-white shadow-sm shadow-[#E84A5F]/25"
                : "text-[#6E6273] hover:bg-[#FAF5F6] hover:text-[#1C1520]"
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>Discover</span>
          </Link>

          {/* Center Glowing Mingle AI Button */}
          <Link
            href="/ai"
            aria-label="Mingle AI Wingman"
            className={`relative flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-300 hover:scale-105 active:scale-95 ${
              active === "ai"
                ? "border-[#E84A5F]/40 bg-white shadow-[0_0_26px_rgba(232,74,95,0.45)] ring-2 ring-[#E84A5F]/25"
                : "border-white bg-white shadow-[0_0_20px_rgba(232,74,95,0.28)] hover:shadow-[0_0_26px_rgba(232,74,95,0.42)]"
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-[#E84A5F]/15 via-transparent to-[#FF9A8B]/20"
            />
            <MingleIcon className="relative h-8 w-8" />
          </Link>

          {/* Profile */}
          <Link
            href="/profile"
            className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 sm:px-3.5 ${
              active === "profile"
                ? "bg-[#E84A5F] text-white shadow-sm shadow-[#E84A5F]/25"
                : "text-[#6E6273] hover:bg-[#FAF5F6] hover:text-[#1C1520]"
            }`}
          >
            <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={displayName || "Profile"}
                  className="h-6 w-6 rounded-full object-cover object-[50%_20%] ring-1 ring-white/80"
                />
              ) : (
                <User className="h-4 w-4" />
              )}
              <span
                aria-label={isOnline ? "Online" : "Offline"}
                title={isOnline ? "Online" : "Offline"}
                className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 ${
                  active === "profile" ? "border-[#E84A5F]" : "border-white"
                } ${isOnline ? "bg-emerald-500" : "bg-[#9CA3AF]"}`}
              />
            </span>
            <span>Profile</span>
          </Link>
        </div>

        {/* Separate Side Pill: Chat when PWA is installed, Install when not installed */}
        {isInstalled ? (
          <Link
            href="/matches"
            className={`animate-pop-in pointer-events-auto relative inline-flex items-center gap-1.5 rounded-full px-4 py-3.5 text-xs font-semibold shadow-[0_10px_30px_rgba(28,21,32,0.1)] transition active:scale-95 ${
              active === "chat"
                ? "bg-[#E84A5F] text-white shadow-[#E84A5F]/25"
                : "btn-glass text-[#1C1520] hover:text-[#E84A5F]"
            }`}
          >
            <MessageCircleHeart
              className={`h-4 w-4 ${
                active === "chat" ? "text-white" : "text-[#E84A5F]"
              }`}
            />
            <span>Chat</span>
            {hasUnread && active !== "chat" && (
              <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E84A5F] opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-[#E84A5F]" />
              </span>
            )}
          </Link>
        ) : canShowInstall ? (
          <button
            type="button"
            onClick={handleInstall}
            className="animate-pop-in btn-glass pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-4 py-3.5 text-xs font-semibold text-[#1C1520] shadow-[0_10px_30px_rgba(28,21,32,0.1)] transition hover:text-[#E84A5F] active:scale-95"
          >
            <Download className="h-4 w-4 text-[#E84A5F]" />
            <span>Install</span>
          </button>
        ) : null}
      </div>
    </nav>
  );
}
