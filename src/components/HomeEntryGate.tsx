"use client";

import { useEffect, useState } from "react";
import { DiscoveryFeed } from "@/components/DiscoveryFeed";
import { MingleIcon } from "@/components/MingleLogo";
import { OnboardingGate } from "@/components/OnboardingIntro";
import { subscribeToAuthSession } from "@/lib/auth-service";

type EntryStage = "splash" | "onboarding" | "home";

/**
 * Entry flow at `/`:
 * - New / signed-out user: Mingle icon splash animation -> 3-screen Onboarding -> Sign-Up / Sign-In
 * - Signed-up / returning user: straight to the Discovery home page
 */
export function HomeEntryGate() {
  const [stage, setStage] = useState<EntryStage>("splash");
  const [authResolved, setAuthResolved] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuthSession((session) => {
      setIsSignedIn(session.isSignedIn);
      setAuthResolved(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authResolved) return;

    // Returning signed-up users skip splash/onboarding and land straight on Discovery
    if (isSignedIn) {
      setStage("home");
      return;
    }

    // New users see the Mingle icon splash animation first, then Onboarding -> Sign-Up
    const timer = setTimeout(() => {
      setStage("onboarding");
    }, 1150);

    return () => clearTimeout(timer);
  }, [authResolved, isSignedIn]);

  if (stage === "splash") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFBF7] px-4">
        <div className="animate-pop-in flex flex-col items-center gap-3.5">
          <div className="animate-logo-loader flex h-24 w-24 items-center justify-center rounded-full border border-white bg-white shadow-[0_14px_45px_rgba(232,74,95,0.22)]">
            <MingleIcon className="h-14 w-14" />
          </div>
          <span className="font-serif text-2xl font-normal italic tracking-tight text-[#1C1520]">
            Mingle
          </span>
        </div>
      </div>
    );
  }

  if (stage === "onboarding") {
    return <OnboardingGate />;
  }

  return <DiscoveryFeed />;
}
