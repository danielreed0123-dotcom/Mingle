"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { DEMO_OAUSTECH_PROFILES } from "@/lib/demo-students";
import { SignupFlow } from "@/components/SignupFlow";

interface OnboardingGateProps {
  onComplete?: () => void;
}

export function OnboardingGate({ onComplete }: OnboardingGateProps = {}) {
  const [authView, setAuthView] = useState<"onboarding" | "signup" | "signin">(
    "onboarding"
  );
  const [slideIndex, setSlideIndex] = useState(0);

  if (authView === "signup" || authView === "signin") {
    return (
      <div className="animate-step-in">
        <SignupFlow initialAuthMode={authView} />
      </div>
    );
  }

  const isLast = slideIndex === 2;

  function goToAuth(mode: "signup" | "signin") {
    if (onComplete && mode === "signup") {
      onComplete();
      return;
    }
    setAuthView(mode);
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#FFFBF7] px-5 py-6 sm:px-8 sm:py-10">
      {/* Subtle soft glow behind artwork */}
      <div
        aria-hidden="true"
        className="animate-float-slow pointer-events-none absolute top-10 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#E84A5F]/10 blur-3xl"
      />

      {/* Top Navigation Row (Back arrow on slides 2 & 3, Skip on top right) */}
      <header className="animate-hero-in relative z-10 mx-auto flex w-full max-w-md items-center justify-between">
        {slideIndex > 0 ? (
          <button
            type="button"
            onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
            aria-label="Previous onboarding screen"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#1C1520] transition hover:bg-[#FAF5F6] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <div className="h-9 w-9" />
        )}

        <button
          type="button"
          onClick={() => goToAuth("signup")}
          className="px-2 py-1 text-xs font-medium text-[#6E6273] transition hover:text-[#1C1520]"
        >
          Skip
        </button>
      </header>

      {/* Center Content Matching Reference 3-Screen Layout */}
      <main className="relative z-10 mx-auto my-auto flex w-full max-w-md flex-col items-center py-6 text-center">
        <div
          key={slideIndex}
          className="animate-step-in flex w-full flex-col items-center"
        >
          {/* ================= SCREEN 1 ARTWORK: Stacked Community Cards ================= */}
          {slideIndex === 0 && (
            <div className="relative mb-10 flex h-64 w-64 items-center justify-center">
              {/* Soft circular aura */}
              <div className="absolute inset-2 rounded-full bg-gradient-to-b from-[#FFF0F2] to-transparent" />

              {/* Tilted back cards */}
              <div className="absolute h-44 w-36 -translate-x-7 -rotate-12 rounded-3xl bg-gradient-to-br from-[#FDE68A] via-[#FCA5A5] to-[#F9A8D4] opacity-80 shadow-md" />
              <div className="absolute h-44 w-36 translate-x-7 rotate-12 rounded-3xl bg-gradient-to-br from-[#C4B5FD] via-[#FBCFE8] to-[#FDE68A] opacity-80 shadow-md" />

              {/* Main front card */}
              <div className="animate-pop-in relative flex h-48 w-40 flex-col justify-between overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br from-[#FECDD3] via-[#F472B6] to-[#A855F7] p-3.5 text-left text-white shadow-xl">
                {/* Overlapping campus student circles */}
                <div className="relative mx-auto mt-1 flex h-24 w-28 items-center justify-center">
                  <div className="h-12 w-12 -translate-x-5 -translate-y-2 overflow-hidden rounded-full border-2 border-white shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={DEMO_OAUSTECH_PROFILES[0].photos[0].url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="h-14 w-14 translate-x-4 translate-y-2 overflow-hidden rounded-full border-2 border-white shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={DEMO_OAUSTECH_PROFILES[4].photos[0].url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="absolute bottom-0 left-1 h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={DEMO_OAUSTECH_PROFILES[1].photos[0].url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs font-semibold leading-tight">
                      OAUSTECH
                    </p>
                    <p className="text-[10px] text-white/80">Campus</p>
                  </div>
                  <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[9px] font-medium backdrop-blur-xs">
                    Verified
                  </span>
                </div>
              </div>

              {/* Floating micro badges */}
              <div className="animate-pop-in absolute top-6 right-5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
                <ShieldCheck className="h-3.5 w-3.5" />
              </div>
              <div className="animate-pop-in absolute bottom-3 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[#E84A5F] text-white shadow-md">
                <Send className="h-3.5 w-3.5" />
              </div>
            </div>
          )}

          {/* ================= SCREEN 2 ARTWORK: Stacked Profile Card ================= */}
          {slideIndex === 1 && (
            <div className="relative mb-10 flex h-64 w-64 items-center justify-center">
              <div className="absolute inset-2 rounded-full bg-gradient-to-b from-[#ECFDF5] to-transparent" />

              {/* Tilted back cards */}
              <div className="absolute h-44 w-36 -translate-x-7 -rotate-12 rounded-3xl bg-gradient-to-br from-[#FDE68A] to-[#FCA5A5] opacity-85 shadow-md" />
              <div className="absolute h-44 w-36 translate-x-7 rotate-12 rounded-3xl bg-gradient-to-br from-[#F9A8D4] to-[#C084FC] opacity-85 shadow-md" />

              {/* Main profile card */}
              <div className="animate-pop-in relative h-48 w-40 overflow-hidden rounded-3xl border border-white/90 bg-[#1C1520] shadow-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={DEMO_OAUSTECH_PROFILES[2].photos[0].url}
                  alt="OAUSTECH student"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1520]/95 via-[#1C1520]/55 to-transparent p-3 text-left text-white">
                  <div className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span className="text-[9px] text-white/80">Active</span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold">
                    {DEMO_OAUSTECH_PROFILES[2].display_name}, 21
                  </p>
                  <p className="flex items-center gap-1 text-[9px] text-white/75">
                    <MapPin className="h-2.5 w-2.5" />
                    Okitipupa, OAUSTECH
                  </p>
                </div>
              </div>

              {/* Floating micro badges */}
              <div className="animate-pop-in absolute top-6 right-5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
                <BadgeCheck className="h-3.5 w-3.5" />
              </div>
              <div className="animate-pop-in absolute bottom-3 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-md">
                <MessageCircle className="h-3.5 w-3.5" />
              </div>
            </div>
          )}

          {/* ================= SCREEN 3 ARTWORK: Concentric Orbit Rings ================= */}
          {slideIndex === 2 && (
            <div className="relative mb-10 flex h-64 w-64 items-center justify-center">
              {/* Concentric orbit rings */}
              <div className="absolute inset-2 rounded-full border border-[#EFE4E6]" />
              <div className="absolute inset-9 rounded-full border border-[#F2E6E8]" />

              {/* Center circular student portrait */}
              <div className="animate-pop-in relative h-28 w-28 overflow-hidden rounded-full border-4 border-white shadow-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={DEMO_OAUSTECH_PROFILES[0].photos[0].url}
                  alt="Welcome to Mingle"
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Orbiting student avatars */}
              <div className="animate-pop-in absolute top-5 left-7 h-11 w-11 overflow-hidden rounded-full border-2 border-white shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={DEMO_OAUSTECH_PROFILES[5].photos[0].url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="animate-pop-in absolute top-7 right-6 h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={DEMO_OAUSTECH_PROFILES[1].photos[0].url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="animate-pop-in absolute bottom-9 left-5 h-8 w-8 overflow-hidden rounded-full border-2 border-white shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={DEMO_OAUSTECH_PROFILES[4].photos[0].url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="animate-pop-in absolute right-5 bottom-6 h-10 w-10 overflow-hidden rounded-full border-2 border-white shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={DEMO_OAUSTECH_PROFILES[3].photos[0].url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Orbiting micro icons */}
              <div className="absolute top-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                <Send className="h-3 w-3" />
              </div>
              <div className="absolute top-1/2 left-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-blue-500 text-white shadow-sm">
                <Heart className="h-3 w-3 fill-current" />
              </div>
              <div className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm">
                <Sparkles className="h-3 w-3" />
              </div>
              <div className="absolute bottom-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[#E84A5F] text-white shadow-sm">
                <MessageCircle className="h-3 w-3" />
              </div>
            </div>
          )}

          {/* ================= HEADING & COPY (Mingle Typography) ================= */}
          {slideIndex === 0 && (
            <>
              <h1 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-4xl">
                Connect With
                <br />
                Your{" "}
                <span className="font-serif font-normal italic text-[#E84A5F]">
                  Campus
                </span>
              </h1>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#6E6273] sm:text-sm">
                Meet verified OAUSTECH students who share your vibe, interests,
                and campus life. Real people, zero noise.
              </p>
            </>
          )}

          {slideIndex === 1 && (
            <>
              <h1 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-4xl">
                Join Real
                <br />
                <span className="font-serif font-normal italic text-[#E84A5F]">
                  Conversations
                </span>
              </h1>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#6E6273] sm:text-sm">
                Swipe, match, and chat 1-to-1 for free — with women&apos;s
                safety, block, and report controls built in from day one.
              </p>
            </>
          )}

          {slideIndex === 2 && (
            <>
              <h1 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-4xl">
                Welcome to
                <br />
                <span className="font-serif font-normal italic text-[#E84A5F]">
                  Mingle
                </span>
              </h1>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#6E6273] sm:text-sm">
                Where OAUSTECH students come together for dating, new friends,
                and genuine connections on campus.
              </p>
            </>
          )}
        </div>

        {/* 3-Dot Pill Progress Indicator */}
        <div className="mt-7 flex items-center justify-center gap-1.5">
          {[0, 1, 2].map((idx) => {
            const active = idx === slideIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Onboarding slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? "w-7 bg-[#E84A5F]"
                    : "w-1.5 bg-[#E2D4D7] hover:bg-[#CEB7BC]"
                }`}
              />
            );
          })}
        </div>

        {/* Full-Width Pill CTA Button */}
        <button
          type="button"
          onClick={() => {
            if (isLast) {
              goToAuth("signup");
            } else {
              setSlideIndex((i) => i + 1);
            }
          }}
          className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-6 py-4 text-sm font-semibold text-white shadow-md shadow-[#E84A5F]/20 transition-all duration-200 hover:bg-[#D1364C] active:scale-[0.98]"
        >
          <span>{isLast ? "Get Started" : "Continue"}</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>

        {/* Already have an account? Sign In */}
        <p className="mt-4 text-xs text-[#6E6273]">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => goToAuth("signin")}
            className="font-semibold text-[#1C1520] underline decoration-[#E84A5F]/50 underline-offset-2 transition hover:text-[#E84A5F]"
          >
            Sign In
          </button>
        </p>
      </main>

      <div className="h-4" />
    </div>
  );
}
