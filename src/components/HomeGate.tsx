"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { DiscoveryFeed } from "@/components/DiscoveryFeed";
import { MingleLogo } from "@/components/MingleLogo";
import { OnboardingGate } from "@/components/OnboardingIntro";
import { subscribeToAuthSession } from "@/lib/auth-service";

export function HomeGate() {
  const [authStatus, setAuthStatus] = useState<
    "loading" | "signed_in" | "signed_out"
  >("loading");
  const startedInOnboardingRef = useRef(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuthSession((session) => {
      if (session.isSignedIn) {
        // Keep the user in onboarding/signup if they began signing up on this page,
        // so Step 4 (verification / profile setup CTA) isn't interrupted mid-flow.
        if (!startedInOnboardingRef.current) {
          setAuthStatus("signed_in");
        }
      } else {
        startedInOnboardingRef.current = true;
        setAuthStatus("signed_out");
      }
    });

    return () => unsubscribe();
  }, []);

  if (authStatus === "loading") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FFFBF7] px-4">
        <MingleLogo size="md" />
        <Loader2 className="h-5 w-5 animate-spin text-[#E84A5F]" />
      </div>
    );
  }

  if (authStatus === "signed_out") {
    return <OnboardingGate />;
  }

  return <DiscoveryFeed />;
}
