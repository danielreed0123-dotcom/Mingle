"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MingleIcon } from "@/components/MingleLogo";
import { subscribeToAuthSession } from "@/lib/auth-service";

interface AuthGuardProps {
  children: ReactNode;
}

/**
 * Blocks unauthenticated visitors from accessing inner platform routes.
 * Redirects signed-out visitors to `/signup` (which supports both Sign Up and Sign In).
 */
export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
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
    if (authResolved && !isSignedIn) {
      router.replace("/signup");
    }
  }, [authResolved, isSignedIn, router]);

  if (!authResolved || !isSignedIn) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFBF7] px-4">
        <div className="flex flex-col items-center gap-3.5">
          <div className="animate-logo-loader flex h-20 w-20 items-center justify-center rounded-full border border-white bg-white shadow-[0_14px_45px_rgba(232,74,95,0.22)]">
            <MingleIcon className="h-11 w-11" />
          </div>
          <span className="text-xs font-medium text-[#7D7082]">
            {!authResolved ? "Checking your session..." : "Redirecting to sign in..."}
          </span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
