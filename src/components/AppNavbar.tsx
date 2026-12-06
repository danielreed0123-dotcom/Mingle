"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Menu,
  MessageCircleHeart,
  MessageSquarePlus,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { MingleLogo } from "@/components/MingleLogo";
import { NotificationBell } from "@/components/NotificationBell";
import { signOutStudent, subscribeToAuthSession } from "@/lib/auth-service";
import { checkHasUnreadMessages } from "@/lib/chat-service";

interface AppNavbarProps {
  activePage:
    | "discover"
    | "matches"
    | "profile"
    | "ai"
    | "settings"
    | "admin"
    | "ask";
  rightAction?: ReactNode;
}

export function AppNavbar({ activePage, rightAction }: AppNavbarProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthSession((session) => {
      setIsSignedIn(session.isSignedIn);
      setSignedInEmail(session.email);
    });
    return () => unsubscribe();
  }, []);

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
  }, [activePage]);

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
      key: "matches" as const,
      href: "/matches",
      label: "Chat",
      icon: MessageCircleHeart,
      showPulse: hasUnread,
    },
    {
      key: "profile" as const,
      href: "/profile",
      label: "Profile",
      icon: User,
      showPulse: false,
    },
    {
      key: "ask" as const,
      href: "/ask",
      label: "Campus Ask (NGL)",
      icon: MessageSquarePlus,
      showPulse: false,
    },
    {
      key: "settings" as const,
      href: "/settings",
      label: "Safety & Privacy",
      icon: ShieldCheck,
      showPulse: false,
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
          <NotificationBell />

          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="btn-glass relative flex h-10 w-10 items-center justify-center rounded-full text-[#1C1520] transition active:scale-95"
            >
              {menuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}

              {/* Pulsing dot on hamburger when user has unread messages */}
              {hasUnread && !menuOpen && (
                <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E84A5F] opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-[#E84A5F]" />
                </span>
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
                        className={`flex items-center justify-between rounded-full px-4 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? "bg-[#FFF0F2] font-semibold text-[#E84A5F]"
                            : "text-[#1C1520] hover:bg-[#FAF5F6]"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon
                            className={`h-4 w-4 ${
                              isActive ? "text-[#E84A5F]" : "text-[#6E6273]"
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>

                        {item.showPulse && (
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E84A5F] opacity-75" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#E84A5F]" />
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>

                <div className="my-2 border-t border-[#F4EAEC]" />

                {isSignedIn ? (
                  <div className="space-y-1.5">
                    {signedInEmail && (
                      <p className="truncate px-4 text-[11px] text-[#7D7082]">
                        Signed in as {signedInEmail}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={async () => {
                        setSigningOut(true);
                        try {
                          await signOutStudent();
                          setMenuOpen(false);
                          router.push("/signup");
                        } finally {
                          setSigningOut(false);
                        }
                      }}
                      className="btn-glass flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-[#E84A5F] transition active:scale-[0.98] disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C] active:scale-[0.98]"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Create Account</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
