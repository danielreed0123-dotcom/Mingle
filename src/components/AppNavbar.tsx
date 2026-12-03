"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Compass,
  Menu,
  MessageCircleHeart,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { MingleLogo } from "@/components/MingleLogo";

interface AppNavbarProps {
  activePage: "discover" | "matches" | "profile";
  rightAction?: ReactNode;
}

export function AppNavbar({ activePage, rightAction }: AppNavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  const navItems = [
    {
      key: "discover" as const,
      href: "/",
      label: "Discover",
      icon: Compass,
    },
    {
      key: "matches" as const,
      href: "/matches",
      label: "Matches",
      icon: MessageCircleHeart,
    },
    {
      key: "profile" as const,
      href: "/profile",
      label: "Profile",
      icon: User,
    },
  ];

  return (
    <header className="animate-hero-in sticky top-0 z-30 border-b border-[#F2E6E8] bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="inline-flex items-center">
          <MingleLogo size="md" />
        </Link>

        <div className="flex items-center gap-2.5">
          {rightAction}

          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="btn-glass flex h-10 w-10 items-center justify-center rounded-full text-[#1C1520] transition active:scale-95"
            >
              {menuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            {menuOpen && (
              <div className="animate-pop-in absolute right-0 z-40 mt-2.5 w-60 overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white/95 p-2 shadow-2xl backdrop-blur-xl">
                <div className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activePage === item.key;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? "bg-[#FFF0F2] font-semibold text-[#E84A5F]"
                            : "text-[#1C1520] hover:bg-[#FAF5F6]"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${
                            isActive ? "text-[#E84A5F]" : "text-[#6E6273]"
                          }`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <div className="my-2 border-t border-[#F4EAEC]" />

                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C] active:scale-[0.98]"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Create Account</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
