"use client";

import { useEffect, useRef, useState } from "react";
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

const ORBIT_ITEMS = [
  {
    type: "icon" as const,
    left: "50%",
    top: "3.125%",
    bg: "bg-emerald-500",
    icon: "send" as const,
  },
  {
    type: "avatar" as const,
    left: "83.14%",
    top: "16.86%",
    size: "h-10 w-10",
    profileIdx: 1,
  },
  {
    type: "icon" as const,
    left: "96.875%",
    top: "50%",
    bg: "bg-amber-500",
    icon: "sparkles" as const,
  },
  {
    type: "avatar" as const,
    left: "83.14%",
    top: "83.14%",
    size: "h-10 w-10",
    profileIdx: 3,
  },
  {
    type: "icon" as const,
    left: "50%",
    top: "96.875%",
    bg: "bg-[#E84A5F]",
    icon: "message" as const,
  },
  {
    type: "avatar" as const,
    left: "16.86%",
    top: "83.14%",
    size: "h-9 w-9",
    profileIdx: 4,
  },
  {
    type: "icon" as const,
    left: "3.125%",
    top: "50%",
    bg: "bg-blue-500",
    icon: "heart" as const,
  },
  {
    type: "avatar" as const,
    left: "16.86%",
    top: "16.86%",
    size: "h-11 w-11",
    profileIdx: 5,
  },
];

export function OnboardingGate({ onComplete }: OnboardingGateProps = {}) {
  const [authView, setAuthView] = useState<"onboarding" | "signup" | "signin">(
    "onboarding"
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [photoOffset, setPhotoOffset] = useState(0);
  const [isFlippingOut, setIsFlippingOut] = useState(false);

  // Swipe / drag state for cards & slides
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(
    null
  );
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const hasMoved = useRef(false);

  const totalProfiles = DEMO_OAUSTECH_PROFILES.length;

  useEffect(() => {
    if (
      authView !== "onboarding" ||
      (slideIndex !== 0 && slideIndex !== 1) ||
      isDragging ||
      exitDirection
    ) {
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const intervalId = setInterval(() => {
      setIsFlippingOut(true);
      timeoutId = setTimeout(() => {
        setPhotoOffset((o) => (o + 1) % totalProfiles);
        setIsFlippingOut(false);
      }, 280);
    }, 5000);

    return () => {
      clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [authView, slideIndex, isDragging, exitDirection, totalProfiles]);

  if (authView === "signup" || authView === "signin") {
    return (
      <div className="animate-step-in">
        <SignupFlow initialAuthMode={authView} />
      </div>
    );
  }

  const isLast = slideIndex === 2;
  const p0 = DEMO_OAUSTECH_PROFILES[photoOffset % totalProfiles];
  const p1 = DEMO_OAUSTECH_PROFILES[(photoOffset + 1) % totalProfiles];
  const p2 = DEMO_OAUSTECH_PROFILES[(photoOffset + 2) % totalProfiles];
  const p4 = DEMO_OAUSTECH_PROFILES[(photoOffset + 4) % totalProfiles];

  function goToAuth(mode: "signup" | "signin") {
    if (onComplete && mode === "signup") {
      onComplete();
      return;
    }
    setAuthView(mode);
  }

  function triggerSwipe(direction: "left" | "right") {
    if (exitDirection) return;

    if (direction === "left") {
      if (slideIndex < 2) {
        setExitDirection("left");
        setTimeout(() => {
          setSlideIndex((i) => Math.min(2, i + 1));
          setExitDirection(null);
          setDragX(0);
          setDragY(0);
        }, 240);
      } else {
        setPhotoOffset((o) => (o + 1) % totalProfiles);
        setDragX(0);
        setDragY(0);
      }
      return;
    }

    // Swiping right
    if (slideIndex > 0) {
      setExitDirection("right");
      setTimeout(() => {
        setSlideIndex((i) => Math.max(0, i - 1));
        setExitDirection(null);
        setDragX(0);
        setDragY(0);
      }, 240);
    } else {
      // On first slide, rotate featured campus photos
      setPhotoOffset((o) => (o + 1) % totalProfiles);
      setDragX(0);
      setDragY(0);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (exitDirection) return;
    pointerStart.current = { x: e.clientX, y: e.clientY };
    hasMoved.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || !pointerStart.current) return;
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      hasMoved.current = true;
    }
    setDragX(dx);
    setDragY(dy * 0.25);
  }

  function handlePointerEnd() {
    if (!isDragging) return;
    setIsDragging(false);
    pointerStart.current = null;

    if (dragX < -60) {
      triggerSwipe("left");
    } else if (dragX > 60) {
      triggerSwipe("right");
    } else {
      if (!hasMoved.current && slideIndex < 2) {
        // Quick tap on card rotates/cycles the featured campus images
        setPhotoOffset((o) => (o + 1) % totalProfiles);
      }
      setDragX(0);
      setDragY(0);
    }
  }

  const cardTransform =
    exitDirection === "left"
      ? "translate3d(-240px, 14px, 0) rotate(-16deg) scale(0.95)"
      : exitDirection === "right"
        ? "translate3d(240px, 14px, 0) rotate(16deg) scale(0.95)"
        : isFlippingOut
          ? "perspective(1000px) rotateY(90deg) scale(0.94)"
          : `perspective(1000px) translate3d(${dragX}px, ${dragY}px, 0) rotate(${dragX * 0.08}deg)`;

  const cardOpacity = exitDirection || isFlippingOut ? 0 : 1;

  const cardTransition =
    isDragging && !exitDirection
      ? "none"
      : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease-out";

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
          {/* ================= SCREEN 1 ARTWORK: Swipable Stacked Community Cards ================= */}
          {slideIndex === 0 && (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className="relative mb-10 flex h-64 w-64 cursor-grab touch-pan-y select-none items-center justify-center active:cursor-grabbing"
            >
              {/* Soft circular aura */}
              <div className="pointer-events-none absolute inset-2 rounded-full bg-gradient-to-b from-[#FFF0F2] to-transparent" />

              {/* Tilted back cards that react to drag */}
              <div
                style={{
                  transform: `translateX(${-28 - dragX * 0.05}px) rotate(${-12 - dragX * 0.03}deg)`,
                  transition: isDragging
                    ? "none"
                    : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="pointer-events-none absolute h-44 w-36 rounded-3xl bg-gradient-to-br from-[#FDE68A] via-[#FCA5A5] to-[#F9A8D4] opacity-80 shadow-md"
              />
              <div
                style={{
                  transform: `translateX(${28 - dragX * 0.05}px) rotate(${12 - dragX * 0.03}deg)`,
                  transition: isDragging
                    ? "none"
                    : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="pointer-events-none absolute h-44 w-36 rounded-3xl bg-gradient-to-br from-[#C4B5FD] via-[#FBCFE8] to-[#FDE68A] opacity-80 shadow-md"
              />

              {/* Main swipable front card */}
              <div
                style={{
                  transform: cardTransform,
                  opacity: cardOpacity,
                  transition: cardTransition,
                }}
                className="animate-pop-in relative flex h-48 w-40 flex-col justify-between overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br from-[#FECDD3] via-[#F472B6] to-[#A855F7] p-3.5 text-left text-white shadow-xl"
              >
                {/* Centered overlapping campus student circles */}
                <div className="relative mx-auto mt-1 flex h-24 w-full items-center justify-center">
                  <div className="absolute top-1 left-2 h-12 w-12 overflow-hidden rounded-full border-2 border-white shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p0.photos[0].url}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover object-[50%_20%]"
                    />
                  </div>
                  <div className="absolute right-2 bottom-1 z-10 h-14 w-14 overflow-hidden rounded-full border-2 border-white shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p4.photos[0].url}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover object-[50%_20%]"
                    />
                  </div>
                  <div className="absolute bottom-0.5 left-4 z-20 h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p1.photos[0].url}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover object-[50%_20%]"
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
              <div className="animate-pop-in pointer-events-none absolute top-6 right-5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
                <ShieldCheck className="h-3.5 w-3.5" />
              </div>
              <div className="animate-pop-in pointer-events-none absolute bottom-3 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[#E84A5F] text-white shadow-md">
                <Send className="h-3.5 w-3.5" />
              </div>
            </div>
          )}

          {/* ================= SCREEN 2 ARTWORK: Swipable Stacked Profile Card ================= */}
          {slideIndex === 1 && (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className="relative mb-10 flex h-64 w-64 cursor-grab touch-pan-y select-none items-center justify-center active:cursor-grabbing"
            >
              <div className="pointer-events-none absolute inset-2 rounded-full bg-gradient-to-b from-[#ECFDF5] to-transparent" />

              {/* Tilted back cards */}
              <div
                style={{
                  transform: `translateX(${-28 - dragX * 0.05}px) rotate(${-12 - dragX * 0.03}deg)`,
                  transition: isDragging
                    ? "none"
                    : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="pointer-events-none absolute h-44 w-36 rounded-3xl bg-gradient-to-br from-[#FDE68A] to-[#FCA5A5] opacity-85 shadow-md"
              />
              <div
                style={{
                  transform: `translateX(${28 - dragX * 0.05}px) rotate(${12 - dragX * 0.03}deg)`,
                  transition: isDragging
                    ? "none"
                    : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="pointer-events-none absolute h-44 w-36 rounded-3xl bg-gradient-to-br from-[#F9A8D4] to-[#C084FC] opacity-85 shadow-md"
              />

              {/* Main swipable profile card */}
              <div
                style={{
                  transform: cardTransform,
                  opacity: cardOpacity,
                  transition: cardTransition,
                }}
                className="animate-pop-in relative h-48 w-40 overflow-hidden rounded-3xl border border-white/90 bg-[#1C1520] shadow-xl"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p2.photos[0].url}
                  alt="OAUSTECH student"
                  draggable={false}
                  className="h-full w-full object-cover object-[50%_20%]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1520]/95 via-[#1C1520]/55 to-transparent p-3 text-left text-white">
                  <div className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span className="text-[9px] text-white/80">Active</span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold">
                    {p2.display_name}, 21
                  </p>
                  <p className="flex items-center gap-1 text-[9px] text-white/75">
                    <MapPin className="h-2.5 w-2.5" />
                    Okitipupa, OAUSTECH
                  </p>
                </div>
              </div>

              {/* Floating micro badges */}
              <div className="animate-pop-in pointer-events-none absolute top-6 right-5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
                <BadgeCheck className="h-3.5 w-3.5" />
              </div>
              <div className="animate-pop-in pointer-events-none absolute bottom-3 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-md">
                <MessageCircle className="h-3.5 w-3.5" />
              </div>
            </div>
          )}

          {/* ================= SCREEN 3 ARTWORK: Centered & Rotating Concentric Orbit Rings ================= */}
          {slideIndex === 2 && (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              style={{
                transform: cardTransform,
                opacity: exitDirection ? 0 : 1,
                transition: cardTransition,
              }}
              className="relative mb-10 flex h-64 w-64 cursor-grab touch-pan-y select-none items-center justify-center active:cursor-grabbing"
            >
              {/* Concentric orbit rings */}
              <div className="pointer-events-none absolute inset-2 rounded-full border border-[#EFE4E6]" />
              <div className="pointer-events-none absolute inset-9 rounded-full border border-[#F2E6E8]" />

              {/* Center circular student portrait */}
              <div className="animate-pop-in relative z-10 h-28 w-28 overflow-hidden rounded-full border-4 border-white shadow-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p0.photos[0].url}
                  alt="Welcome to Mingle"
                  draggable={false}
                  className="h-full w-full object-cover object-[50%_20%]"
                />
              </div>

              {/* Rotating outer orbit layer with counter-rotating upright avatars & icons */}
              <div className="animate-orbit-slow pointer-events-none absolute inset-0">
                {ORBIT_ITEMS.map((item, idx) => (
                  <div
                    key={idx}
                    style={{ left: item.left, top: item.top }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <div className="animate-orbit-counter-slow">
                      {item.type === "avatar" ? (
                        <div
                          className={`${item.size} overflow-hidden rounded-full border-2 border-white shadow-md`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              DEMO_OAUSTECH_PROFILES[
                                (item.profileIdx + photoOffset) % totalProfiles
                              ].photos[0].url
                            }
                            alt=""
                            draggable={false}
                            className="h-full w-full object-cover object-[50%_20%]"
                          />
                        </div>
                      ) : (
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full ${item.bg} text-white shadow-sm`}
                        >
                          {item.icon === "send" && <Send className="h-3 w-3" />}
                          {item.icon === "heart" && (
                            <Heart className="h-3 w-3 fill-current" />
                          )}
                          {item.icon === "sparkles" && (
                            <Sparkles className="h-3 w-3" />
                          )}
                          {item.icon === "message" && (
                            <MessageCircle className="h-3 w-3" />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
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
