"use client";

import Link from "next/link";
import { Compass, User } from "lucide-react";
import { MingleIcon } from "@/components/MingleLogo";

interface BottomDockProps {
  active: "discover" | "ai" | "profile" | "chat";
}

/**
 * Floating glassmorphic bottom dock: Discover · Mingle AI · Profile
 */
export function BottomDock({ active }: BottomDockProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
    >
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/90 bg-white/85 px-2.5 py-2 shadow-[0_10px_35px_rgba(28,21,32,0.12)] backdrop-blur-xl sm:gap-4 sm:px-3.5">
        {/* Discover */}
        <Link
          href="/"
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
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
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
            active === "profile"
              ? "bg-[#E84A5F] text-white shadow-sm shadow-[#E84A5F]/25"
              : "text-[#6E6273] hover:bg-[#FAF5F6] hover:text-[#1C1520]"
          }`}
        >
          <User className="h-4 w-4" />
          <span>Profile</span>
        </Link>
      </div>
    </nav>
  );
}
