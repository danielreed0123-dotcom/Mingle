"use client";

import { useEffect, useState } from "react";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { subscribeToAuthSession } from "@/lib/auth-service";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { loadCurrentProfile } from "@/lib/profile-service";
import type { MingleProfile } from "@/types/mingle";

const STALE_PRESENCE_MS = 10 * 60 * 1000;

function extractMillis(value: unknown): number | null {
  if (!value) return null;
  if (typeof value === "number") return value;
  if (typeof value === "object" && "toMillis" in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === "function") return fn();
  }
  if (typeof value === "object" && "seconds" in value) {
    const sec = (value as { seconds?: number }).seconds;
    if (typeof sec === "number") return sec * 1000;
  }
  return null;
}

/**
 * Determines whether a student profile should display as Online (green) or Offline (grey).
 */
export function isProfileOnline(
  profile?: Pick<MingleProfile, "is_online" | "last_seen"> | null
): boolean {
  if (!profile || profile.is_online !== true) return false;
  const lastSeenMs = extractMillis(profile.last_seen);
  if (lastSeenMs === null) return true;
  return Date.now() - lastSeenMs < STALE_PRESENCE_MS;
}

/**
 * Updates the signed-in user's online/offline status in Firestore.
 * Safe to call even if the user hasn't created a profile doc yet.
 */
export async function updateMyPresence(online: boolean): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) return;
  try {
    await updateDoc(doc(db, "profiles", auth.currentUser.uid), {
      is_online: online,
      last_seen: serverTimestamp(),
    });
  } catch {
    // Ignore if profile doc doesn't exist yet or user is signing out
  }
}

/**
 * Subscribes to the logged-in user's live online status and primary profile photo.
 */
export function useMyDockPresence() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const refreshProfile = async () => {
      try {
        const profile = await loadCurrentProfile();
        if (!mounted) return;
        setAvatarUrl(profile?.photos?.[0]?.url ?? null);
        setDisplayName(profile?.display_name ?? null);
      } catch {
        if (!mounted) return;
        setAvatarUrl(null);
        setDisplayName(null);
      }
    };

    const unsubAuth = subscribeToAuthSession((session) => {
      if (!mounted) return;
      setIsSignedIn(session.isSignedIn);
      if (session.isSignedIn) {
        void updateMyPresence(
          typeof navigator !== "undefined" ? navigator.onLine : true
        );
        void refreshProfile();
      } else {
        setAvatarUrl(null);
        setDisplayName(null);
      }
    });

    if (typeof navigator !== "undefined") {
      setBrowserOnline(navigator.onLine);
    }

    const handleOnline = () => {
      setBrowserOnline(true);
      void updateMyPresence(true);
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      void updateMyPresence(false);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void updateMyPresence(navigator.onLine);
        void refreshProfile();
      } else {
        void updateMyPresence(false);
      }
    };
    const handlePageHide = () => {
      void updateMyPresence(false);
    };
    const handleProfileChanged = () => {
      void refreshProfile();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("mingle-profile-changed", handleProfileChanged);
    window.addEventListener("storage", handleProfileChanged);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      unsubAuth();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("mingle-profile-changed", handleProfileChanged);
      window.removeEventListener("storage", handleProfileChanged);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return {
    isOnline: isSignedIn && browserOnline,
    isSignedIn,
    avatarUrl,
    displayName,
  };
}
