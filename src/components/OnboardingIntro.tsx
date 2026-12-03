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

const COMMUNITY_CARD_GRADIENTS = [
  "from-[#FECDD3] via-[#F472B6] to-[#A855F7]",
  "from-[#FDE68A] via-[#FCA5A5] to-[#F9A8D4]",
  "from-[#C4B5FD] via-[#FBCFE8] to-[#FDE68A]",
] as const;

const PROFILE_CARD_GRADIENTS = [
  "from-[#1C1520] to-[#312638]",
  "from-[#FDE68A] to-[#FCA5A5]",
  "from-[#F9A8D4] to-[#C084FC]",
] as const;

export function OnboardingGate({ onComplete }: OnboardingGateProps = {}) {
  const [authView, setAuthView] = useState<"onboarding" | "signup" | "signin">(
    "onboarding"
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [stackStep, setStackStep] = useState(0);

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

    const intervalId = setInterval(() => {
      setStackStep((s) => s + 1);
    }, 3000);

    return () => clearInterval(intervalId);
  }, [authView, slideIndex, isDragging, exitDirection]);

  if (authView === "signup" || authView === "signin") {
    return (
      <div className="animate-step-in">
        <SignupFlow initialAuthMode={authView} />
      </div>
    );
  }

  const isLast = slideIndex === 2;
  const p0 = DEMO_OAUSTECH_PROFILES[stackStep % totalProfiles];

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
        setStackStep((s) => s + 1);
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
      // On first slide, cycle the stacked card underneath to the front
      setStackStep((s) => s + 1);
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
        // Quick tap flips the next card from underneath to the front
        setStackStep((s) => s + 1);
      }
      setDragX(0);
      setDragY(0);
    }
  }

  const cardTransform =
    exitDirection === "left"
      ? "perspective(1000px) translate3d(-240px, 14px, 0) rotate(-16deg) scale(0.95)"
      : exitDirection === "right"
        ? "perspective(1000px) translate3d(240px, 14px, 0) rotate(16deg) scale(0.95)"
        : `perspective(1000px) translate3d(${dragX}px, ${dragY}px, 0) rotate(${dragX * 0.08}deg)`;

  const cardOpacity = exitDirection ? 0 : 1;

  const cardTransition =
    isDragging && !exitDirection
      ? "none"
      : "transform 750ms cubic-bezier(0.22, 1, 0.36, 1), opacity 750ms cubic-bezier(0.22, 1, 0.36, 1)";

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

              {/* 3-Card Stack: cards underneath flip/rotate to the front every 3s */}
              {[0, 1, 2].map((cardIdx) => {
                const pos = (cardIdx - (stackStep % 3) + 3) % 3;
                const isFront = pos === 0;
                const isNext = pos === 1;

                const transform = isFront
                  ? cardTransform
                  : isNext
                    ? `perspective(1000px) translate3d(${28 - dragX * 0.05}px, 0, 0) rotate(${12 - dragX * 0.03}deg) scale(0.95)`
                    : `perspective(1000px) translate3d(${-28 - dragX * 0.05}px, 0, 0) rotate(${-12 - dragX * 0.03}deg) scale(0.92)`;

                const opacity = isFront ? cardOpacity : isNext ? 0.85 : 0.78;
                const zIndex = isFront ? 30 : isNext ? 20 : 10;

                const c0 =
                  DEMO_OAUSTECH_PROFILES[(cardIdx * 3) % totalProfiles];
                const c1 =
                  DEMO_OAUSTECH_PROFILES[(cardIdx * 3 + 1) % totalProfiles];
                const c2 =
                  DEMO_OAUSTECH_PROFILES[(cardIdx * 3 + 2) % totalProfiles];

                return (
                  <div
                    key={cardIdx}
                    style={{
                      transform,
                      opacity,
                      zIndex,
                      transition: cardTransition,
                    }}
                    className={`absolute flex h-48 w-40 flex-col justify-between overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br ${COMMUNITY_CARD_GRADIENTS[cardIdx]} p-3.5 text-left text-white shadow-xl`}
                  >
                    <div
                      className={`flex h-full flex-col justify-between transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isFront ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      {/* Centered overlapping campus student circles */}
                      <div className="relative mx-auto mt-1 flex h-24 w-full items-center justify-center">
                        <div className="absolute top-1 left-2 h-12 w-12 overflow-hidden rounded-full border-2 border-white shadow-md">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={c0.photos[0].url}
                            alt=""
                            draggable={false}
                            className="h-full w-full object-cover object-[50%_20%]"
                          />
                        </div>
                        <div className="absolute right-2 bottom-1 z-10 h-14 w-14 overflow-hidden rounded-full border-2 border-white shadow-md">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={c2.photos[0].url}
                            alt=""
                            draggable={false}
                            className="h-full w-full object-cover object-[50%_20%]"
                          />
                        </div>
                        <div className="absolute bottom-0.5 left-4 z-20 h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-md">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={c1.photos[0].url}
                            alt=""
                            draggable={false}
                            className="h-full w-full object-cover object-[50%_20%]"
                          />
                        </div>
                      </div>

                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-xs font-semibold leading-tight">
                            Campus
                          </p>
                          <p className="text-[10px] text-white/80">Students</p>
                        </div>
                        <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[9px] font-medium backdrop-blur-xs">
                          Verified
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Floating micro badges */}
              <div className="animate-pop-in pointer-events-none absolute top-6 right-5 z-40 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
                <ShieldCheck className="h-3.5 w-3.5" />
              </div>
              <div className="animate-pop-in pointer-events-none absolute bottom-3 left-1/2 z-40 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[#E84A5F] text-white shadow-md">
                <Send className="h-3.5 w-3.5" />
              </div>
            </div>
          )}

          {/* ================= SCREEN 2 ARTWORK: Swipable Stacked Profile Cards ================= */}
          {slideIndex === 1 && (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className="relative mb-10 flex h-64 w-64 cursor-grab touch-pan-y select-none items-center justify-center active:cursor-grabbing"
            >
              <div className="pointer-events-none absolute inset-2 rounded-full bg-gradient-to-b from-[#ECFDF5] to-transparent" />

              {/* 3-Card Stack: cards underneath flip/rotate to the front every 3s */}
              {[0, 1, 2].map((cardIdx) => {
                const pos = (cardIdx - (stackStep % 3) + 3) % 3;
                const isFront = pos === 0;
                const isNext = pos === 1;

                const transform = isFront
                  ? cardTransform
                  : isNext
                    ? `perspective(1000px) translate3d(${28 - dragX * 0.05}px, 0, 0) rotate(${12 - dragX * 0.03}deg) scale(0.95)`
                    : `perspective(1000px) translate3d(${-28 - dragX * 0.05}px, 0, 0) rotate(${-12 - dragX * 0.03}deg) scale(0.92)`;

                const opacity = isFront ? cardOpacity : isNext ? 0.85 : 0.78;
                const zIndex = isFront ? 30 : isNext ? 20 : 10;

                const student =
                  DEMO_OAUSTECH_PROFILES[(cardIdx * 2 + 2) % totalProfiles];

                return (
                  <div
                    key={cardIdx}
                    style={{
                      transform,
                      opacity,
                      zIndex,
                      transition: cardTransition,
                    }}
                    className={`absolute h-48 w-40 overflow-hidden rounded-3xl border border-white/90 bg-gradient-to-br ${PROFILE_CARD_GRADIENTS[cardIdx]} shadow-xl`}
                  >
                    <div
                      className={`relative h-full w-full transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isFront ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={student.photos[0].url}
                        alt="Campus student"
                        draggable={false}
                        className="h-full w-full object-cover object-[50%_20%]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1520]/95 via-[#1C1520]/55 to-transparent p-3 text-left text-white">
                        <div className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          <span className="text-[9px] text-white/80">
                            Active
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-semibold">
                          {student.display_name}, 21
                        </p>
                        <p className="flex items-center gap-1 text-[9px] text-white/75">
                          <MapPin className="h-2.5 w-2.5" />
                          On campus
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Floating micro badges */}
              <div className="animate-pop-in pointer-events-none absolute top-6 right-5 z-40 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
                <BadgeCheck className="h-3.5 w-3.5" />
              </div>
              <div className="animate-pop-in pointer-events-none absolute bottom-3 left-1/2 z-40 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-md">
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
                  src="/avatars/amaka-1.jpg"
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
                                (item.profileIdx + stackStep) % totalProfiles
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
                Meet verified students who share your vibe, interests, and
                campus life. Real people, zero noise.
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
                Where students come together for dating, new friends, and
                genuine connections on campus.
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
