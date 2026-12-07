"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  Camera,
  Check,
  Compass,
  Flag,
  GraduationCap,
  Heart,
  Loader2,
  MessageCircleHeart,
  MoreHorizontal,
  RotateCcw,
  Search,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";
import { AppNavbar } from "@/components/AppNavbar";
import { BottomDock } from "@/components/BottomDock";
import { subscribeToAuthSession } from "@/lib/auth-service";
import { CAMPUSES } from "@/lib/campuses";
import { filterDiscoveryProfiles } from "@/lib/discovery-filter";
import {
  blockUserInDiscovery,
  fetchDiscoveryData,
  fetchLikedProfiles,
  getLocalMatches,
  recordSwipe,
  reportUserInDiscovery,
  resetDemoSwipes,
  startChatWithProfile,
  type MatchRecord,
  type SwipeAction,
} from "@/lib/discovery-service";
import { INTENT_OPTIONS, LOOKING_FOR_GENDER_OPTIONS } from "@/lib/profile-options";
import { isProfileOnline } from "@/lib/presence";
import { loadCurrentProfile } from "@/lib/profile-service";
import type { GenderPreference, MingleProfile } from "@/types/mingle";

const REPORT_REASONS = [
  "Fake profile or catfishing",
  "Harassment or disrespectful behavior",
  "Inappropriate photos or content",
  "Suspected underage user",
  "Spam or scam",
] as const;

export function DiscoveryFeed() {
  const router = useRouter();
  const launchCampus = CAMPUSES[0];

  const [loading, setLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [currentUserId, setCurrentUserId] = useState("demo_student");
  const [myProfile, setMyProfile] = useState<MingleProfile | null>(null);
  const [allCandidates, setAllCandidates] = useState<MingleProfile[]>([]);
  const [swipedIds, setSwipedIds] = useState<Set<string>>(new Set());
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [matchCount, setMatchCount] = useState(0);
  const [likedCount, setLikedCount] = useState(0);
  const [startingChat, setStartingChat] = useState(false);

  // Basic Filters (PRD 1.3) & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [genderFilter, setGenderFilter] =
    useState<GenderPreference>("everyone");
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(30);
  const [showFilters, setShowFilters] = useState(false);

  // Active card photo & swipe gesture state
  const [photoIndex, setPhotoIndex] = useState(0);
  const [hasSwipedOnce, setHasSwipedOnce] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(
    null
  );
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const isDragging = useRef(false);
  const hasMoved = useRef(false);

  // Safety & Match Modals
  const [showCardMenu, setShowCardMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState<string>(
    REPORT_REASONS[0]
  );
  const [safetyToast, setSafetyToast] = useState<string | null>(null);
  const [newMatch, setNewMatch] = useState<MatchRecord | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthSession((session) => {
      setIsSignedIn(session.isSignedIn);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      const [profile, discovery, liked] = await Promise.all([
        loadCurrentProfile(),
        fetchDiscoveryData(launchCampus.id),
        fetchLikedProfiles(),
      ]);
      if (!mounted) return;

      setMyProfile(profile);
      if (profile?.looking_for_gender) {
        setGenderFilter(profile.looking_for_gender);
      }
      setCurrentUserId(discovery.currentUserId);
      setAllCandidates(discovery.candidates);
      setSwipedIds(new Set());
      setBlockedIds(discovery.blockedIds);
      setMatchCount(getLocalMatches().length);
      setLikedCount(liked.length);
      setLoading(false);
    }

    init();
    return () => {
      mounted = false;
    };
  }, [launchCampus.id, isSignedIn]);

  const fullDeck = useMemo(() => {
    const base = filterDiscoveryProfiles(allCandidates, {
      currentUserId,
      campusId: launchCampus.id,
      lookingForGender: genderFilter,
      minAge,
      maxAge,
      blockedUserIds: blockedIds,
    });

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;

    return base.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        (p.faculty?.toLowerCase().includes(q) ?? false) ||
        p.department.toLowerCase().includes(q) ||
        p.level.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q) ||
        p.interests.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [
    allCandidates,
    currentUserId,
    launchCampus.id,
    genderFilter,
    minAge,
    maxAge,
    blockedIds,
    searchQuery,
  ]);

  const deck = useMemo(
    () => fullDeck.filter((p) => !swipedIds.has(p.user_id)),
    [fullDeck, swipedIds]
  );

  const activeCard = deck[0] ?? null;
  const nextCard =
    deck[1] ?? (fullDeck.length > 1 && fullDeck[0]?.user_id !== activeCard?.user_id ? fullDeck[0] : null);

  useEffect(() => {
    setPhotoIndex(0);
    setShowCardMenu(false);
  }, [activeCard?.user_id]);

  useEffect(() => {
    if (!safetyToast) return;
    const t = setTimeout(() => setSafetyToast(null), 3200);
    return () => clearTimeout(t);
  }, [safetyToast]);

  const triggerSwipe = useCallback(
    async (action: SwipeAction) => {
      if (!activeCard || exitDirection) return;

      const target = activeCard;
      setHasSwipedOnce(true);
      setExitDirection(action === "like" ? "right" : "left");

      // Wait for smooth exit fly-out before advancing deck
      setTimeout(async () => {
        if (deck.length <= 1) {
          // Loop back to the beginning once the user finishes the list
          setSwipedIds(new Set());
        } else {
          setSwipedIds((prev) => {
            const next = new Set(prev);
            next.add(target.user_id);
            return next;
          });
        }
        setExitDirection(null);
        setDragX(0);
        setDragY(0);

        const result = await recordSwipe(target, action);
        if (result.matched && result.match) {
          setNewMatch(result.match);
          setMatchCount((c) => c + 1);
        } else if (action === "like") {
          setLikedCount((c) => c + 1);
        }
      }, 280);
    },
    [activeCard, deck.length, exitDirection]
  );

  async function handleDirectChat() {
    if (!activeCard || startingChat || exitDirection) return;
    setStartingChat(true);
    try {
      const match = await startChatWithProfile(activeCard);
      setMatchCount((c) => c + 1);
      router.push(
        `/matches?chat=${encodeURIComponent(match.id)}&with=${encodeURIComponent(activeCard.user_id)}`
      );
    } catch {
      setSafetyToast("Could not open chat right now. Please try again.");
      setStartingChat(false);
    }
  }

  // Keyboard shortcuts (Left = Pass, Right = Like)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (showFilters || showReportModal || newMatch) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        triggerSwipe("pass");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        triggerSwipe("like");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerSwipe, showFilters, showReportModal, newMatch]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!activeCard || exitDirection) return;
    pointerStart.current = { x: e.clientX, y: e.clientY };
    isDragging.current = true;
    hasMoved.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging.current || !pointerStart.current) return;
    const dx = e.clientX - pointerStart.current.x;
    const dy = (e.clientY - pointerStart.current.y) * 0.25;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      hasMoved.current = true;
      setHasSwipedOnce(true);
    }
    setDragX(dx);
    setDragY(dy);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging.current || !pointerStart.current) return;
    const dx = e.clientX - pointerStart.current.x;
    isDragging.current = false;
    pointerStart.current = null;

    if (dx > 95) {
      triggerSwipe("like");
      return;
    }
    if (dx < -95) {
      triggerSwipe("pass");
      return;
    }

    // If user tapped without dragging, cycle photos on left/right half
    if (!hasMoved.current && activeCard && activeCard.photos.length > 1) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      if (clickX > rect.width / 2) {
        setPhotoIndex((i) => (i + 1) % activeCard.photos.length);
      } else {
        setPhotoIndex(
          (i) => (i - 1 + activeCard.photos.length) % activeCard.photos.length
        );
      }
    }

    setDragX(0);
    setDragY(0);
  }

  async function handleBlockActive() {
    if (!activeCard) return;
    const blockedName = activeCard.display_name;
    const blockedId = activeCard.user_id;
    setShowCardMenu(false);
    setBlockedIds((prev) => new Set(prev).add(blockedId));
    await blockUserInDiscovery(blockedId);
    setSafetyToast(`${blockedName} has been blocked and hidden from your feed.`);
  }

  async function handleSubmitReport() {
    if (!activeCard) return;
    const reportedName = activeCard.display_name;
    const reportedId = activeCard.user_id;
    setShowReportModal(false);
    setShowCardMenu(false);
    setBlockedIds((prev) => new Set(prev).add(reportedId));
    await reportUserInDiscovery(reportedId, selectedReportReason);
    setSafetyToast(
      `Report submitted for ${reportedName}. Campus moderators will review within 24h.`
    );
  }

  function handleResetDemoDeck() {
    resetDemoSwipes();
    setSwipedIds(new Set());
  }

  const needsProfileCompletion =
    !loading &&
    isSignedIn &&
    (!myProfile || (myProfile.photos?.length ?? 0) === 0);

  const cardTransform = useMemo(() => {
    if (exitDirection === "right") {
      return "translate3d(440px, -24px, 0) rotate(18deg)";
    }
    if (exitDirection === "left") {
      return "translate3d(-440px, -24px, 0) rotate(-18deg)";
    }
    const rotate = dragX * 0.045;
    return `translate3d(${dragX}px, ${dragY}px, 0) rotate(${rotate}deg)`;
  }, [dragX, dragY, exitDirection]);

  const likeStampOpacity =
    exitDirection === "right" ? 1 : Math.min(1, Math.max(0, (dragX - 24) / 80));
  const passStampOpacity =
    exitDirection === "left" ? 1 : Math.min(1, Math.max(0, (-dragX - 24) / 80));

  const genderFilterLabel =
    LOOKING_FOR_GENDER_OPTIONS.find((g) => g.value === genderFilter)?.label ??
    "Everyone";

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFBF7] pb-24">
      <AppNavbar activePage="discover" />

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-6 sm:px-6">
        {/* Compact Header + Active Filter Pills */}
        <div className="animate-header-in mb-4 flex items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-3xl">
              Discover on{" "}
              <span className="font-serif font-normal italic text-[#E84A5F]">
                {launchCampus.shortName}
              </span>
            </h1>
            <p className="mt-1 text-xs text-[#6E6273]">
              Showing <strong>{genderFilterLabel}</strong> · Ages {minAge}–
              {maxAge} · {deck.length} left
            </p>
          </div>

          {(matchCount > 0 || likedCount > 0) && (
            <Link
              href={matchCount === 0 && likedCount > 0 ? "/matches?tab=liked" : "/matches"}
              className="btn-glass animate-pop-in inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#E84A5F] transition"
            >
              <MessageCircleHeart className="h-3.5 w-3.5" />
              {matchCount > 0 && likedCount > 0
                ? `${matchCount} ${matchCount === 1 ? "Match" : "Matches"} · ${likedCount} Liked`
                : matchCount > 0
                  ? `${matchCount} ${matchCount === 1 ? "Match" : "Matches"}`
                  : `${likedCount} Liked`}
            </Link>
          )}
        </div>

        {/* Search Pill Bar between Header Text and Card */}
        <div
          style={{ animationDelay: "100ms" }}
          className="animate-header-in mb-5"
        >
          <div className="flex items-center gap-2 rounded-full border border-[#EFE2E5] bg-white/85 py-1.5 pr-1.5 pl-4 shadow-[0_2px_14px_rgba(28,21,32,0.05)] backdrop-blur-md transition focus-within:border-[#E84A5F]/60 focus-within:ring-2 focus-within:ring-[#E84A5F]/10">
            <Search className="h-4 w-4 shrink-0 text-[#8A7D90]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students, departments, interests..."
              className="min-w-0 flex-1 bg-transparent text-xs text-[#1C1520] placeholder:text-[#8A7D90] outline-none sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8A7D90] transition hover:bg-[#FAF5F6] hover:text-[#1C1520]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              aria-label="Open discovery filters"
              className="btn-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1C1520] transition active:scale-95"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#E84A5F]" />
            </button>
          </div>
        </div>

        {/* Safety feedback toast */}
        {safetyToast && (
          <div className="animate-pop-in mb-4 rounded-2xl border border-[#EAE0E2] bg-white px-4 py-3 text-xs font-medium text-[#463B4C] shadow-sm">
            {safetyToast}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center py-20 text-sm text-[#6E6273]">
            <Loader2 className="mb-2 h-5 w-5 animate-spin text-[#E84A5F]" />
            Loading {launchCampus.shortName} students...
          </div>
        ) : activeCard ? (
          /* ================= SWIPE DECK ================= */
          <div
            style={{ animationDelay: "140ms" }}
            className="animate-fade-up flex flex-1 flex-col items-center"
          >
            <div className="relative aspect-[3/4.2] w-full max-w-[410px]">
              {/* Next card peeking underneath */}
              {nextCard && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-y-3 scale-[0.95] overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white opacity-65 shadow-md"
                >
                  {nextCard.photos[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={nextCard.photos[0].url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
              )}

              {/* Active draggable card */}
              <div
                key={activeCard.user_id}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                  isDragging.current = false;
                  setDragX(0);
                  setDragY(0);
                }}
                style={{
                  transform: cardTransform,
                  opacity: exitDirection ? 0 : 1,
                  transition:
                    isDragging.current && !exitDirection
                      ? "none"
                      : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease-out",
                }}
                className="absolute inset-0 cursor-grab overflow-hidden rounded-3xl border border-[#F1E4E6] bg-[#1C1520] shadow-xl shadow-[#1C1520]/10 select-none touch-pan-y active:cursor-grabbing"
              >
                {/* Current Photo */}
                {activeCard.photos[photoIndex] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeCard.photos[photoIndex].url}
                    alt={`${activeCard.display_name} photo`}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}

                {/* Landing Swipe Hand Gesture Overlay */}
                {!hasSwipedOnce && !exitDirection && (
                  <div
                    aria-hidden="true"
                    className="animate-pop-in pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 pb-14"
                  >
                    <svg
                      viewBox="0 0 140 150"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="animate-swipe-hand h-28 w-28 drop-shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
                    >
                      <path
                        d="M96 34C78 24 56 24 38 35"
                        stroke="rgba(255,255,255,0.88)"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M46 21L35 36L52 40"
                        stroke="rgba(255,255,255,0.88)"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M46 49C42.5 41.5 52.5 36.5 56.5 44L69 69V63.5C69 57.5 77.5 55.5 80.5 61L83.5 66.5C85.5 61.5 93 60.5 96 66L98.5 70.5C101 66.5 107.5 67 110 72.5L116 86.5C122.5 101.5 117 121.5 101.5 130C85.5 138.5 66 135 55.5 121.5L38 99C33.5 93.2 41 85.2 47.5 89.2L57.5 95.5L46 49Z"
                        fill="rgba(255,255,255,0.84)"
                      />
                    </svg>
                    <span className="rounded-full border border-white/25 bg-black/50 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white shadow-lg backdrop-blur-md">
                      Flip left to pass · Flip right to like
                    </span>
                  </div>
                )}

                {/* LIKE / PASS Stamp Overlays */}
                {likeStampOpacity > 0.05 && (
                  <div
                    style={{ opacity: likeStampOpacity }}
                    className="pointer-events-none absolute top-14 left-5 z-20 -rotate-12 rounded-xl border-4 border-emerald-400 bg-emerald-500/20 px-4 py-1 text-2xl font-bold tracking-widest text-emerald-300 backdrop-blur-xs"
                  >
                    LIKE
                  </div>
                )}
                {passStampOpacity > 0.05 && (
                  <div
                    style={{ opacity: passStampOpacity }}
                    className="pointer-events-none absolute top-14 right-5 z-20 rotate-12 rounded-xl border-4 border-rose-400 bg-rose-500/20 px-4 py-1 text-2xl font-bold tracking-widest text-rose-300 backdrop-blur-xs"
                  >
                    PASS
                  </div>
                )}

                {/* Top Photo Progress Bars */}
                {activeCard.photos.length > 1 && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute inset-x-3.5 top-3 z-20 flex gap-1.5"
                  >
                    {activeCard.photos.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPhotoIndex(idx)}
                        aria-label={`Photo ${idx + 1}`}
                        className={`h-1 flex-1 rounded-full transition-all ${
                          idx === photoIndex
                            ? "bg-white"
                            : "bg-white/40 hover:bg-white/70"
                        }`}
                      />
                    ))}
                  </div>
                )}

                {/* Top-Right Safety Menu (Report / Block) */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute top-6 right-3.5 z-30"
                >
                  <button
                    type="button"
                    onClick={() => setShowCardMenu((v) => !v)}
                    aria-label="Safety options"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition hover:bg-black/60"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>

                  {showCardMenu && (
                    <div className="animate-pop-in absolute right-0 mt-2 w-44 overflow-hidden rounded-2xl border border-[#F1E4E6] bg-white py-1.5 text-xs shadow-xl">
                      <button
                        type="button"
                        onClick={() => setShowReportModal(true)}
                        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-medium text-[#1C1520] transition hover:bg-[#FAF5F6]"
                      >
                        <Flag className="h-3.5 w-3.5 text-[#E84A5F]" />
                        Report profile
                      </button>
                      <button
                        type="button"
                        onClick={handleBlockActive}
                        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-medium text-red-600 transition hover:bg-red-50"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Block {activeCard.display_name}
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom Profile Info Gradient */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1520]/95 via-[#1C1520]/65 to-transparent p-5 pt-24 text-white">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isProfileOnline(activeCard)
                            ? "bg-emerald-400"
                            : "bg-[#9CA3AF]"
                        }`}
                      />
                      {isProfileOnline(activeCard) ? "Online" : "Offline"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <h2 className="text-3xl leading-tight font-medium tracking-tight">
                      {activeCard.display_name},{" "}
                      <span className="font-serif font-normal italic">
                        {activeCard.age}
                      </span>
                    </h2>
                    <BadgeCheck className="h-5 w-5 text-[#6EE7B7]" />
                  </div>

                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#E5DCE8]">
                    <GraduationCap className="h-3.5 w-3.5 text-[#FF8C9B]" />
                    {activeCard.department} · {activeCard.level}
                  </p>

                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-white/90">
                    {activeCard.bio}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E84A5F]/90 px-2.5 py-1 text-[11px] font-medium text-white">
                      {INTENT_OPTIONS.find((i) => i.value === activeCard.intent)
                        ?.label ?? "Dating"}
                    </span>
                    {activeCard.interests.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Tactile Action Buttons */}
            <div className="mt-7 flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => triggerSwipe("pass")}
                aria-label="Pass"
                className="btn-glass flex h-16 w-16 items-center justify-center rounded-full text-[#6E6273] transition-all duration-200 hover:scale-105 hover:text-rose-500 active:scale-95"
              >
                <X className="h-7 w-7" />
              </button>

              <button
                type="button"
                onClick={handleDirectChat}
                disabled={startingChat}
                aria-label="Chat"
                title="Chat now"
                className="btn-glass flex h-14 w-14 items-center justify-center rounded-full border border-[#F1E4E6] bg-white text-[#E84A5F] shadow-md transition-all duration-200 hover:scale-105 hover:bg-[#FFF5F6] active:scale-95 disabled:opacity-60"
              >
                {startingChat ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <MessageCircleHeart className="h-6 w-6" />
                )}
              </button>

              <button
                type="button"
                onClick={() => triggerSwipe("like")}
                aria-label="Like"
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E84A5F] text-white shadow-lg shadow-[#E84A5F]/30 transition-all duration-200 hover:scale-105 hover:bg-[#D1364C] active:scale-95"
              >
                <Heart className="h-7 w-7 fill-current" />
              </button>
            </div>

            <p className="mt-4 text-center text-[11px] text-[#8A7D90]">
              Flip left to pass, flip right to like · Tap photo edges to browse
              photos
            </p>
          </div>
        ) : (
          /* ================= EMPTY STATE ================= */
          <div className="animate-fade-up flex flex-1 flex-col items-center justify-center rounded-3xl border border-[#F1E4E6] bg-white p-8 text-center shadow-sm">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0F2] text-[#E84A5F]">
              <Compass className="h-7 w-7" />
            </div>
            <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520]">
              You&apos;ve seen{" "}
              <span className="font-serif font-normal italic">everyone</span>
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#6E6273]">
              No more {genderFilterLabel.toLowerCase()} matching ages {minAge}–
              {maxAge} on {launchCampus.shortName} right now. Adjust your
              filters or check back soon.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowFilters(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E84A5F] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#D1364C] active:scale-[0.98]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Adjust Filters
              </button>
              <button
                type="button"
                onClick={handleResetDemoDeck}
                className="btn-glass inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-xs font-semibold text-[#5A4D61] transition active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Deck
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ================= FILTERS MODAL ================= */}
      {showFilters && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowFilters(false)}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520]">
                Discovery{" "}
                <span className="font-serif font-normal italic">filters</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-[#6E6273] transition hover:bg-[#FAF5F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Gender Preference */}
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-[#1C1520]">
                  Show me
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {LOOKING_FOR_GENDER_OPTIONS.map((opt) => {
                    const active = genderFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setGenderFilter(opt.value)}
                        className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition active:scale-[0.98] ${
                          active
                            ? "border-[#E84A5F] bg-[#FFF5F6] text-[#1C1520] ring-2 ring-[#E84A5F]/15"
                            : "border-[#EAE0E2] bg-white text-[#5A4D61] hover:border-[#D6C3C8]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Age Range */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm font-semibold text-[#1C1520]">
                  <span>Age range</span>
                  <span className="text-xs font-medium text-[#E84A5F]">
                    {minAge} – {maxAge} yrs
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="min-age"
                      className="mb-1 block text-xs text-[#6E6273]"
                    >
                      Min age (18+)
                    </label>
                    <input
                      id="min-age"
                      type="number"
                      min={18}
                      max={maxAge}
                      value={minAge}
                      onChange={(e) => {
                        const val = Math.max(18, Number(e.target.value) || 18);
                        setMinAge(Math.min(val, maxAge));
                      }}
                      className="w-full rounded-xl border border-[#E5D8DB] px-3.5 py-2.5 text-sm text-[#1C1520] outline-none focus:border-[#E84A5F]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="max-age"
                      className="mb-1 block text-xs text-[#6E6273]"
                    >
                      Max age
                    </label>
                    <input
                      id="max-age"
                      type="number"
                      min={minAge}
                      max={35}
                      value={maxAge}
                      onChange={(e) => {
                        const val = Math.min(35, Number(e.target.value) || 35);
                        setMaxAge(Math.max(val, minAge));
                      }}
                      className="w-full rounded-xl border border-[#E5D8DB] px-3.5 py-2.5 text-sm text-[#1C1520] outline-none focus:border-[#E84A5F]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#D1364C] active:scale-[0.98]"
            >
              <Check className="h-4 w-4" />
              Apply Filters ({deck.length} available)
            </button>
          </div>
        </div>
      )}

      {/* ================= REPORT MODAL ================= */}
      {showReportModal && activeCard && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowReportModal(false)}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520]">
              Report{" "}
              <span className="font-serif font-normal italic">
                {activeCard.display_name}
              </span>
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6E6273]">
              Your report is private. They will be immediately removed from your
              feed and reviewed by campus moderators.
            </p>

            <div className="mt-4 space-y-2">
              {REPORT_REASONS.map((reason) => {
                const active = selectedReportReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setSelectedReportReason(reason)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                      active
                        ? "border-[#E84A5F] bg-[#FFF5F6] text-[#1C1520]"
                        : "border-[#EAE0E2] text-[#463B4C] hover:bg-[#FCF9FA]"
                    }`}
                  >
                    <span>{reason}</span>
                    {active && <Check className="h-3.5 w-3.5 text-[#E84A5F]" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="btn-glass rounded-full px-4 py-2.5 text-xs font-semibold text-[#5A4D61] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitReport}
                className="rounded-full bg-[#E84A5F] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D1364C]"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MUTUAL MATCH MODAL ================= */}
      {newMatch && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setNewMatch(null)}
        >
          <div
            className="animate-modal-in w-full max-w-sm rounded-3xl border border-[#F1E4E6] bg-white p-7 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex items-center justify-center -space-x-3">
              <div className="h-16 w-16 overflow-hidden rounded-full border-4 border-white bg-[#FFF0F2] shadow-md">
                {myProfile?.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={myProfile.photos[0].url}
                    alt="You"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#E84A5F]">
                    <User className="h-7 w-7" />
                  </div>
                )}
              </div>
              <div className="h-16 w-16 overflow-hidden rounded-full border-4 border-white bg-[#1C1520] shadow-md">
                {newMatch.other_profile.photos[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={newMatch.other_profile.photos[0].url}
                    alt={newMatch.other_profile.display_name}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>

            <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
              It&apos;s a{" "}
              <span className="font-serif font-normal italic text-[#E84A5F]">
                Match!
              </span>
            </h2>
            <p className="mt-2 text-sm text-[#6E6273]">
              You and <strong>{newMatch.other_profile.display_name}</strong>{" "}
              liked each other on {launchCampus.shortName}.
            </p>

            <div className="mt-6 space-y-2.5">
              <Link
                href={`/matches?chat=${encodeURIComponent(newMatch.id)}`}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C] active:scale-[0.98]"
              >
                <MessageCircleHeart className="h-4 w-4" />
                Send a Message
              </Link>
              <button
                type="button"
                onClick={() => setNewMatch(null)}
                className="btn-glass flex w-full items-center justify-center rounded-full px-5 py-3 text-xs font-semibold text-[#5A4D61] transition active:scale-[0.98]"
              >
                Keep Swiping
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= REQUIRED PROFILE UPDATE PROMPT ================= */}
      {needsProfileCompletion && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complete-profile-title"
        >
          <div className="animate-modal-in w-full max-w-sm rounded-3xl border border-[#F1E4E6] bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0F2] text-[#E84A5F]">
              <Camera className="h-7 w-7" />
            </div>

            <h2
              id="complete-profile-title"
              className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520]"
            >
              Add your{" "}
              <span className="font-serif font-normal italic text-[#E84A5F]">
                photo
              </span>
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6E6273]">
              Before you start matching, you must add at least one{" "}
              <strong>photo</strong> so students can see who you are. You can
              always change it later in Profile.
            </p>

            <Link
              href="/profile/setup"
              className="group mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C] active:scale-[0.98]"
            >
              <span>Add Photo Now</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      )}

      <BottomDock active="discover" />
    </div>
  );
}
