"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Bell,
  BellRing,
  Compass,
  Flag,
  Heart,
  HeartCrack,
  Loader2,
  MessageCircleHeart,
  MoreHorizontal,
  Search,
  Send,
  UserX,
} from "lucide-react";
import { doc, getDoc } from "firebase/firestore";
import { AppNavbar } from "@/components/AppNavbar";
import { BottomDock } from "@/components/BottomDock";
import { subscribeToAuthSession } from "@/lib/auth-service";
import { CAMPUSES } from "@/lib/campuses";
import {
  fetchActiveMatches,
  markMatchMessagesRead,
  sendChatMessage,
  subscribeToMatchMessages,
  unmatchUser,
  type ChatMessage,
} from "@/lib/chat-service";
import { DEMO_OAUSTECH_PROFILES } from "@/lib/demo-students";
import {
  blockUserInDiscovery,
  fetchLikedProfiles,
  reportUserInDiscovery,
  startChatWithProfile,
  type MatchRecord,
} from "@/lib/discovery-service";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { isProfileOnline } from "@/lib/presence";
import { subscribeToCampusDirectory } from "@/lib/safety-service";
import {
  containsPhoneNumber,
  PHONE_RESTRICTION_MESSAGE,
} from "@/lib/validation";
import type { MingleProfile } from "@/types/mingle";

function formatMsgTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function MatchesChat() {
  const launchCampus = CAMPUSES[0];

  const [loading, setLoading] = useState(true);
  const [authReadyKey, setAuthReadyKey] = useState("init");
  const [currentUserId, setCurrentUserId] = useState("demo_student");
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [likedProfiles, setLikedProfiles] = useState<MingleProfile[]>([]);
  const [directory, setDirectory] = useState<MingleProfile[]>([]);
  const [sidebarTab, setSidebarTab] = useState<"matches" | "liked">("matches");
  const [startingLikedChatId, setStartingLikedChatId] = useState<string | null>(
    null
  );
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Active thread state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Safety / Unmatch / Notifications
  const [showThreadMenu, setShowThreadMenu] = useState(false);
  const [showUnmatchModal, setShowUnmatchModal] = useState(false);
  const [unmatching, setUnmatching] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [notifEnabled, setNotifEnabled] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifEnabled(Notification.permission === "granted");
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuthSession((session) => {
      setAuthReadyKey(
        session.isSignedIn ? `user_${session.email ?? "in"}` : "guest"
      );
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToCampusDirectory(launchCampus.id, (list) => {
      setDirectory(list);
    });
    return () => unsubscribe();
  }, [launchCampus.id]);

  useEffect(() => {
    let mounted = true;
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const urlChatId = params?.get("chat") ?? null;
    const urlWithId = params?.get("with") ?? null;
    const urlTab = params?.get("tab") ?? null;

    Promise.all([fetchActiveMatches(), fetchLikedProfiles()])
      .then(async ([{ currentUserId: uid, matches: list }, likedList]) => {
        if (!mounted) return;

        let resolvedMatches = list;

        // If navigated directly from Discovery's Chat button (?chat=...&with=...),
        // ensure that match is in the list and immediately open that user's inbox.
        if (urlChatId && !resolvedMatches.some((m) => m.id === urlChatId) && urlWithId) {
          let targetProfile =
            likedList.find((p) => p.user_id === urlWithId) ??
            DEMO_OAUSTECH_PROFILES.find((p) => p.user_id === urlWithId);

          if (!targetProfile && isFirebaseConfigured && db) {
            try {
              const pSnap = await getDoc(doc(db, "profiles", urlWithId));
              if (pSnap.exists()) {
                targetProfile = pSnap.data() as MingleProfile;
              }
            } catch {
              // ignore
            }
          }

          if (targetProfile) {
            try {
              const ensured = await startChatWithProfile(targetProfile);
              resolvedMatches = [
                ensured,
                ...resolvedMatches.filter((m) => m.id !== ensured.id),
              ];
            } catch {
              // ignore
            }
          }
        }

        if (!mounted) return;
        setCurrentUserId(uid);
        setMatches(resolvedMatches);

        const matchedUserIds = new Set(
          resolvedMatches.map((m) => m.other_profile.user_id)
        );
        const pendingLiked = likedList.filter(
          (p) => !matchedUserIds.has(p.user_id)
        );
        setLikedProfiles(pendingLiked);

        if (urlChatId && resolvedMatches.some((m) => m.id === urlChatId)) {
          setActiveMatchId(urlChatId);
          setSidebarTab("matches");
        } else if (
          urlWithId &&
          resolvedMatches.some((m) => m.other_profile.user_id === urlWithId)
        ) {
          const found = resolvedMatches.find(
            (m) => m.other_profile.user_id === urlWithId
          );
          if (found) {
            setActiveMatchId(found.id);
            setSidebarTab("matches");
          }
        } else if (
          urlTab === "liked" ||
          (resolvedMatches.length === 0 && pendingLiked.length > 0)
        ) {
          setSidebarTab("liked");
        } else if (
          resolvedMatches.length > 0 &&
          typeof window !== "undefined" &&
          window.innerWidth >= 768
        ) {
          setActiveMatchId((prev) => prev ?? resolvedMatches[0].id);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [authReadyKey]);

  const activeMatch = useMemo(
    () => matches.find((m) => m.id === activeMatchId) ?? null,
    [matches, activeMatchId]
  );

  useEffect(() => {
    if (!activeMatch) {
      setMessages([]);
      return;
    }

    const unsubscribe = subscribeToMatchMessages(
      activeMatch.id,
      activeMatch.other_profile.user_id,
      (list) => {
        setMessages(list);
        markMatchMessagesRead(activeMatch.id);
      }
    );

    return () => unsubscribe();
  }, [activeMatch]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeMatchId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matches;
    return matches.filter(
      (m) =>
        m.other_profile.display_name.toLowerCase().includes(q) ||
        m.other_profile.department.toLowerCase().includes(q)
    );
  }, [matches, searchQuery]);

  const filteredLiked = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return likedProfiles;
    return likedProfiles.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
    );
  }, [likedProfiles, searchQuery]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matchedIds = new Set(matches.map((m) => m.other_profile.user_id));
    const likedIds = new Set(likedProfiles.map((p) => p.user_id));
    return directory.filter(
      (p) =>
        !matchedIds.has(p.user_id) &&
        !likedIds.has(p.user_id) &&
        (p.display_name.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.level.toLowerCase().includes(q))
    );
  }, [directory, matches, likedProfiles, searchQuery]);

  async function handleStartChatFromLiked(person: MingleProfile) {
    if (startingLikedChatId) return;
    setStartingLikedChatId(person.user_id);
    try {
      const match = await startChatWithProfile(person);
      setMatches((prev) =>
        prev.some((m) => m.id === match.id) ? prev : [match, ...prev]
      );
      setLikedProfiles((prev) =>
        prev.filter((p) => p.user_id !== person.user_id)
      );
      setActiveMatchId(match.id);
      setSidebarTab("matches");
      setShowThreadMenu(false);
    } catch {
      setToast("Could not open chat right now. Please try again.");
    } finally {
      setStartingLikedChatId(null);
    }
  }

  async function handleEnableNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setToast("Browser notifications aren't supported on this device.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifEnabled(perm === "granted");
    setToast(
      perm === "granted"
        ? "Notifications enabled for new matches and messages!"
        : "Notification permission was dismissed."
    );
  }

  const hasPhoneInDraft = containsPhoneNumber(draft);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMatch || !draft.trim() || sending) return;

    const text = draft.trim();
    if (containsPhoneNumber(text)) {
      setSendError(PHONE_RESTRICTION_MESSAGE);
      return;
    }

    setSendError(null);
    setDraft("");
    setSending(true);
    try {
      const sent = await sendChatMessage(
        activeMatch.id,
        activeMatch.other_profile.user_id,
        text
      );
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
      );
    } catch (err) {
      setDraft(text);
      setSendError(
        err instanceof Error ? err.message : "Could not send message."
      );
    } finally {
      setSending(false);
    }
  }

  async function handleConfirmUnmatch() {
    if (!activeMatch) return;
    setUnmatching(true);
    const targetId = activeMatch.id;
    const targetName = activeMatch.other_profile.display_name;
    try {
      await unmatchUser(targetId);
      setMatches((prev) => {
        const next = prev.filter((m) => m.id !== targetId);
        setActiveMatchId(next[0]?.id ?? null);
        return next;
      });
      setShowUnmatchModal(false);
      setShowThreadMenu(false);
      setToast(`Unmatched with ${targetName}.`);
    } finally {
      setUnmatching(false);
    }
  }

  async function handleBlockFromChat() {
    if (!activeMatch) return;
    const targetName = activeMatch.other_profile.display_name;
    const targetUserId = activeMatch.other_profile.user_id;
    const targetMatchId = activeMatch.id;
    setShowThreadMenu(false);
    await Promise.all([
      blockUserInDiscovery(targetUserId),
      unmatchUser(targetMatchId),
    ]);
    setMatches((prev) => {
      const next = prev.filter((m) => m.id !== targetMatchId);
      setActiveMatchId(next[0]?.id ?? null);
      return next;
    });
    setToast(`${targetName} has been blocked.`);
  }

  async function handleReportFromChat() {
    if (!activeMatch) return;
    const targetName = activeMatch.other_profile.display_name;
    const targetUserId = activeMatch.other_profile.user_id;
    const targetMatchId = activeMatch.id;
    setShowThreadMenu(false);
    await Promise.all([
      reportUserInDiscovery(targetUserId, "Reported from chat"),
      unmatchUser(targetMatchId),
    ]);
    setMatches((prev) => {
      const next = prev.filter((m) => m.id !== targetMatchId);
      setActiveMatchId(next[0]?.id ?? null);
      return next;
    });
    setToast(`Reported ${targetName}. Moderators will review within 24h.`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFBF7] pb-24">
      <AppNavbar
        activePage="matches"
        rightAction={
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="btn-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1C1520] transition active:scale-[0.98]"
          >
            {notifEnabled ? (
              <BellRing className="h-3.5 w-3.5 text-[#15803D]" />
            ) : (
              <Bell className="h-3.5 w-3.5 text-[#E84A5F]" />
            )}
            <span className="hidden sm:inline">
              {notifEnabled ? "Alerts On" : "Enable Alerts"}
            </span>
          </button>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 sm:px-6">
        <div className="animate-header-in mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/discover"
              aria-label="Back to Discovery"
              title="Back to Discovery"
              className="btn-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#1C1520] transition hover:text-[#E84A5F] active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-3xl">
                Your{" "}
                <span className="font-serif font-normal italic text-[#E84A5F]">
                  matches
                </span>
              </h1>
              <p className="mt-0.5 text-xs text-[#6E6273]">
                Real-time 1-to-1 chat with your verified OAUSTECH matches —
                always free.
              </p>
            </div>
          </div>
        </div>

        {toast && (
          <div className="animate-pop-in mb-4 rounded-full border border-[#EAE0E2] bg-white px-4 py-2.5 text-xs font-medium text-[#463B4C] shadow-xs">
            {toast}
          </div>
        )}

        {loading ? (
          <div className="flex flex-1 items-center justify-center py-20 text-sm text-[#6E6273]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#E84A5F]" />
            Loading your matches...
          </div>
        ) : matches.length === 0 &&
          likedProfiles.length === 0 &&
          directory.length === 0 ? (
          <div className="animate-fade-up flex flex-1 flex-col items-center justify-center rounded-3xl border border-[#F1E4E6] bg-white p-10 text-center shadow-sm">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0F2] text-[#E84A5F]">
              <MessageCircleHeart className="h-7 w-7" />
            </div>
            <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520]">
              No matches{" "}
              <span className="font-serif font-normal italic">yet</span>
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#6E6273]">
              Head back to Discovery and like students on OAUSTECH — mutual
              likes appear right here.
            </p>
            <Link
              href="/discover"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#E84A5F] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C] active:scale-[0.98]"
            >
              <Compass className="h-4 w-4" />
              Go to Discovery
            </Link>
          </div>
        ) : (
          <div className="animate-fade-up grid flex-1 gap-5 md:grid-cols-12">
            {/* Left Sidebar: Matches List */}
            <aside
              className={`flex flex-col overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white shadow-sm md:col-span-5 lg:col-span-4 ${
                activeMatch ? "hidden md:flex" : "flex"
              }`}
            >
              <div className="space-y-3 border-b border-[#F4EAEC] p-4">
                <div className="grid grid-cols-2 gap-1.5 rounded-full bg-[#FAF5F6] p-1">
                  <button
                    type="button"
                    onClick={() => setSidebarTab("matches")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      sidebarTab === "matches"
                        ? "bg-white text-[#1C1520] shadow-xs"
                        : "text-[#6E6273] hover:text-[#1C1520]"
                    }`}
                  >
                    <MessageCircleHeart className="h-3.5 w-3.5 text-[#E84A5F]" />
                    <span>Matches</span>
                    <span className="rounded-full bg-[#FFF0F2] px-1.5 py-0.5 text-[10px] font-bold text-[#E84A5F]">
                      {matches.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSidebarTab("liked")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      sidebarTab === "liked"
                        ? "bg-white text-[#1C1520] shadow-xs"
                        : "text-[#6E6273] hover:text-[#1C1520]"
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5 text-[#E84A5F]" />
                    <span>Liked</span>
                    <span className="rounded-full bg-[#FFF0F2] px-1.5 py-0.5 text-[10px] font-bold text-[#E84A5F]">
                      {likedProfiles.length}
                    </span>
                  </button>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#8A7D90]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search users, matches, or departments..."
                    className="w-full rounded-full border border-[#EAE0E2] bg-[#FCF9FA] py-2.5 pr-4 pl-10 text-xs text-[#1C1520] outline-none transition focus:border-[#E84A5F] focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex-1 divide-y divide-[#F7EFF1] overflow-y-auto">
                {sidebarTab === "matches" ? (
                  filteredMatches.length === 0 && filteredDirectory.length === 0 ? (
                    <div className="px-6 py-10 text-center text-xs text-[#6E6273]">
                      {searchQuery.trim()
                        ? "No matching users found."
                        : (
                          <>
                            No matches yet. Check the <strong>Liked</strong> tab
                            or swipe on Discovery!
                          </>
                        )}
                    </div>
                  ) : (
                    filteredMatches.map((match) => {
                      const selected = match.id === activeMatchId;
                      const person = match.other_profile;
                      return (
                        <button
                          key={match.id}
                          type="button"
                          onClick={() => {
                            setActiveMatchId(match.id);
                            setShowThreadMenu(false);
                          }}
                          className={`flex w-full items-center gap-3.5 p-4 text-left transition ${
                            selected ? "bg-[#FFF5F6]" : "hover:bg-[#FCF9FA]"
                          }`}
                        >
                          <div className="relative h-12 w-12 shrink-0">
                            <div className="h-12 w-12 overflow-hidden rounded-full bg-[#1C1520]">
                              {person.photos[0] && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={person.photos[0].url}
                                  alt={person.display_name}
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>
                            <span
                              aria-label={isProfileOnline(person) ? "Online" : "Offline"}
                              title={isProfileOnline(person) ? "Online" : "Offline"}
                              className={`absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white ${
                                isProfileOnline(person)
                                  ? "bg-emerald-500"
                                  : "bg-[#9CA3AF]"
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-[#1C1520]">
                                {person.display_name}, {person.age}
                              </span>
                              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            </div>
                            <p className="mt-0.5 truncate text-xs text-[#6E6273]">
                              {person.department} · {person.level}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )
                ) : filteredLiked.length === 0 && filteredDirectory.length === 0 ? (
                  <div className="px-6 py-10 text-center text-xs text-[#6E6273]">
                    {searchQuery.trim()
                      ? "No matching users found."
                      : "No liked profiles yet. Swipe right on Discovery to see them here!"}
                  </div>
                ) : (
                  filteredLiked.map((person) => {
                    const isStarting = startingLikedChatId === person.user_id;
                    return (
                      <div
                        key={person.user_id}
                        className="flex w-full items-center gap-3.5 p-4 transition hover:bg-[#FCF9FA]"
                      >
                        <div className="relative h-12 w-12 shrink-0">
                          <div className="h-12 w-12 overflow-hidden rounded-full bg-[#1C1520]">
                            {person.photos[0] && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={person.photos[0].url}
                                alt={person.display_name}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <span
                            aria-label={isProfileOnline(person) ? "Online" : "Offline"}
                            title={isProfileOnline(person) ? "Online" : "Offline"}
                            className={`absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white ${
                              isProfileOnline(person)
                                ? "bg-emerald-500"
                                : "bg-[#9CA3AF]"
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-[#1C1520]">
                              {person.display_name}, {person.age}
                            </span>
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[#6E6273]">
                            {person.department} · {person.level}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartChatFromLiked(person)}
                          disabled={isStarting}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E84A5F] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#D1364C] active:scale-95 disabled:opacity-60"
                        >
                          {isStarting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <MessageCircleHeart className="h-3.5 w-3.5" />
                          )}
                          Chat
                        </button>
                      </div>
                    );
                  })
                )}

                {filteredDirectory.length > 0 && (
                  <>
                    <div className="bg-[#FCF9FA] px-4 py-2 text-[10px] font-semibold tracking-wider text-[#8A7D90] uppercase">
                      Campus Students
                    </div>
                    {filteredDirectory.map((person) => {
                      const isStarting =
                        startingLikedChatId === person.user_id;
                      return (
                        <div
                          key={person.user_id}
                          className="flex w-full items-center gap-3.5 p-4 transition hover:bg-[#FCF9FA]"
                        >
                          <div className="relative h-12 w-12 shrink-0">
                            <div className="h-12 w-12 overflow-hidden rounded-full bg-[#1C1520]">
                              {person.photos[0] && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={person.photos[0].url}
                                  alt={person.display_name}
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>
                            <span
                              aria-label={
                                isProfileOnline(person) ? "Online" : "Offline"
                              }
                              title={
                                isProfileOnline(person) ? "Online" : "Offline"
                              }
                              className={`absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white ${
                                isProfileOnline(person)
                                  ? "bg-emerald-500"
                                  : "bg-[#9CA3AF]"
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-[#1C1520]">
                                {person.display_name}, {person.age}
                              </span>
                              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            </div>
                            <p className="mt-0.5 truncate text-xs text-[#6E6273]">
                              {person.department} · {person.level}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleStartChatFromLiked(person)}
                            disabled={isStarting}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E84A5F] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#D1364C] active:scale-95 disabled:opacity-60"
                          >
                            {isStarting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <MessageCircleHeart className="h-3.5 w-3.5" />
                            )}
                            Chat
                          </button>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </aside>

            {/* Right Pane: Active 1-to-1 Chat Thread */}
            <section
              className={`flex h-[70vh] min-h-[480px] flex-col overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white shadow-sm md:col-span-7 lg:col-span-8 ${
                activeMatch ? "flex" : "hidden md:flex"
              }`}
            >
              {activeMatch ? (
                <>
                  {/* Thread Header */}
                  <div className="flex items-center justify-between border-b border-[#F4EAEC] px-4 py-3.5 sm:px-6">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveMatchId(null)}
                        aria-label="Back to matches"
                        className="btn-glass flex h-9 w-9 items-center justify-center rounded-full text-[#1C1520] md:hidden"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>

                      <div className="relative h-10 w-10 shrink-0">
                        <div className="h-10 w-10 overflow-hidden rounded-full bg-[#1C1520]">
                          {activeMatch.other_profile.photos[0] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={activeMatch.other_profile.photos[0].url}
                              alt={activeMatch.other_profile.display_name}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <span
                          aria-label={
                            isProfileOnline(activeMatch.other_profile)
                              ? "Online"
                              : "Offline"
                          }
                          className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white ${
                            isProfileOnline(activeMatch.other_profile)
                              ? "bg-emerald-500"
                              : "bg-[#9CA3AF]"
                          }`}
                        />
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-base leading-tight font-medium tracking-tight text-[#1C1520]">
                            {activeMatch.other_profile.display_name},{" "}
                            <span className="font-serif font-normal italic">
                              {activeMatch.other_profile.age}
                            </span>
                          </h2>
                          <BadgeCheck className="h-4 w-4 text-emerald-600" />
                        </div>
                        <p className="flex items-center gap-1.5 text-[11px] text-[#6E6273]">
                          <span
                            className={
                              isProfileOnline(activeMatch.other_profile)
                                ? "font-medium text-emerald-600"
                                : "text-[#8A7D90]"
                            }
                          >
                            {isProfileOnline(activeMatch.other_profile)
                              ? "Online"
                              : "Offline"}
                          </span>
                          <span>·</span>
                          <span>
                            {activeMatch.other_profile.department} ·{" "}
                            {activeMatch.other_profile.level}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Safety & Unmatch Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowThreadMenu((v) => !v)}
                        aria-label="Chat options"
                        className="btn-glass flex h-9 w-9 items-center justify-center rounded-full text-[#5A4D61] transition"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      {showThreadMenu && (
                        <div className="animate-pop-in absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-2xl border border-[#F1E4E6] bg-white py-1.5 text-xs shadow-xl">
                          <button
                            type="button"
                            onClick={() => {
                              setShowThreadMenu(false);
                              setShowUnmatchModal(true);
                            }}
                            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-medium text-[#1C1520] transition hover:bg-[#FAF5F6]"
                          >
                            <HeartCrack className="h-3.5 w-3.5 text-[#E84A5F]" />
                            Unmatch {activeMatch.other_profile.display_name}
                          </button>
                          <button
                            type="button"
                            onClick={handleReportFromChat}
                            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-medium text-[#1C1520] transition hover:bg-[#FAF5F6]"
                          >
                            <Flag className="h-3.5 w-3.5 text-amber-600" />
                            Report user
                          </button>
                          <button
                            type="button"
                            onClick={handleBlockFromChat}
                            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left font-medium text-red-600 transition hover:bg-red-50"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            Block user
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Messages Stream */}
                  <div
                    style={{
                      backgroundImage: "url('/chat-bg.jpg')",
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                    className="flex-1 space-y-3 overflow-y-auto bg-[#FCF9FA] p-4 sm:p-6"
                  >
                    {messages.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[#6E6273]">
                        <div className="rounded-3xl border border-white/80 bg-white/85 px-6 py-4 shadow-sm backdrop-blur-md">
                          <p className="font-semibold text-[#1C1520]">
                            You matched with{" "}
                            {activeMatch.other_profile.display_name}!
                          </p>
                          <p className="mt-1">
                            Say hi — ask about their department or favorite spot
                            on campus.
                          </p>
                        </div>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isMine = msg.sender_id === currentUserId;
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                                isMine
                                  ? "rounded-br-sm bg-[#E84A5F] text-white"
                                  : "rounded-bl-sm border border-[#EFE4E6] bg-white text-[#1C1520]"
                              }`}
                            >
                              <p>{msg.body}</p>
                              <p
                                className={`mt-1 text-[10px] ${
                                  isMine ? "text-white/75" : "text-[#8A7D90]"
                                }`}
                              >
                                {formatMsgTime(msg.created_at)}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Composer */}
                  {(hasPhoneInDraft || sendError) && (
                    <div className="flex items-center gap-2 border-t border-red-100 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 sm:px-5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {hasPhoneInDraft ? PHONE_RESTRICTION_MESSAGE : sendError}
                      </span>
                    </div>
                  )}
                  <form
                    onSubmit={handleSend}
                    className="flex items-center gap-2.5 border-t border-[#F4EAEC] bg-white p-3.5 sm:px-5"
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        if (sendError) setSendError(null);
                      }}
                      placeholder={`Message ${activeMatch.other_profile.display_name}...`}
                      className="flex-1 rounded-full border border-[#E5D8DB] bg-[#FCF9FA] px-5 py-3 text-sm text-[#1C1520] outline-none transition focus:border-[#E84A5F] focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim() || sending || hasPhoneInDraft}
                      aria-label="Send message"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E84A5F] text-white shadow-sm transition hover:bg-[#D1364C] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#6E6273]">
                  Select a match to start chatting.
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Unmatch Confirmation Modal */}
      {showUnmatchModal && activeMatch && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowUnmatchModal(false)}
        >
          <div
            className="animate-modal-in w-full max-w-sm rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl leading-tight font-medium tracking-tight text-[#1C1520]">
              Unmatch{" "}
              <span className="font-serif font-normal italic">
                {activeMatch.other_profile.display_name}?
              </span>
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6E6273]">
              You&apos;ll no longer see each other&apos;s messages or appear in
              each other&apos;s match list.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUnmatchModal(false)}
                className="btn-glass rounded-full px-4 py-2.5 text-xs font-semibold text-[#5A4D61] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={unmatching}
                onClick={handleConfirmUnmatch}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E84A5F] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D1364C] disabled:opacity-60"
              >
                {unmatching && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Unmatch
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomDock active="chat" />
    </div>
  );
}
