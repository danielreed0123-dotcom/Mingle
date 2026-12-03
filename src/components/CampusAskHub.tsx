"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  Flag,
  Gift,
  Heart,
  Loader2,
  Lock,
  MessageSquarePlus,
  Send,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppNavbar } from "@/components/AppNavbar";
import { BottomDock } from "@/components/BottomDock";
import {
  dismissAskMessage,
  loadMyAskHubData,
  sendCampusAsk,
  unlockAskClue,
  type CampusAskMessage,
  type ReferralStats,
} from "@/lib/ask-referral-service";

const RANDOM_PROMPTS = [
  "What's your honest first impression of me?",
  "If we matched on Mingle, where are we going first?",
  "Drop a secret campus confession 👀",
  "Rate my vibe 1–10 and tell me why",
];

export function CampusAskHub() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("demo_student");
  const [displayName, setDisplayName] = useState("Student");
  const [asks, setAsks] = useState<CampusAskMessage[]>([]);
  const [referral, setReferral] = useState<ReferralStats>({
    code: "MINGLE-OAUST",
    signups: 0,
    ambassador_target: 10,
  });

  // Public Send Mode (?to=...)
  const [targetUserId, setTargetUserId] = useState<string | null>(null);
  const [targetName, setTargetName] = useState<string>("an OAUSTECH student");
  const [askBody, setAskBody] = useState("");
  const [mutualCrushOptIn, setMutualCrushOptIn] = useState(true);
  const [sendingAsk, setSendingAsk] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  // Inbox & Clue Unlock Modal
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [unlockTarget, setUnlockTarget] = useState<CampusAskMessage | null>(
    null
  );
  const [unlocking, setUnlocking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const to = params.get("to");
      const name = params.get("name");
      if (to) {
        setTargetUserId(to);
        if (name) setTargetName(name);
      }
    }

    let mounted = true;
    loadMyAskHubData()
      .then((data) => {
        if (!mounted) return;
        setUserId(data.userId);
        setDisplayName(data.displayName);
        setAsks(data.asks);
        setReferral(data.referral);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/ask?to=${encodeURIComponent(
          userId
        )}&name=${encodeURIComponent(displayName)}&ref=${encodeURIComponent(
          referral.code
        )}`
      : `/ask?to=${encodeURIComponent(userId)}`;

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setToast("Your Mingle Ask link is copied — paste it on WhatsApp Status!");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setToast("Copy link: " + shareUrl);
    }
  }

  async function handleCopyReferralCode() {
    try {
      await navigator.clipboard.writeText(referral.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  }

  function handleShareWhatsApp() {
    const text = encodeURIComponent(
      `Send me an anonymous question or secret crush on Mingle (OAUSTECH) 👀🔥\n${shareUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }

  async function handleSendPublicAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!targetUserId) return;
    setSendError(null);
    setSendingAsk(true);
    try {
      await sendCampusAsk({
        toUserId: targetUserId,
        toDisplayName: targetName,
        body: askBody,
        mutualCrushOptIn,
      });
      setAskBody("");
      setSentSuccess(true);
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Could not send message."
      );
    } finally {
      setSendingAsk(false);
    }
  }

  async function handleConfirmUnlockClue() {
    if (!unlockTarget) return;
    setUnlocking(true);
    const id = unlockTarget.id;
    try {
      await unlockAskClue(id);
      setAsks((prev) =>
        prev.map((a) => (a.id === id ? { ...a, clue_unlocked: true } : a))
      );
      setUnlockTarget(null);
      setToast("Campus clue unlocked!");
    } finally {
      setUnlocking(false);
    }
  }

  async function handleDismissAsk(id: string) {
    setAsks((prev) => prev.filter((a) => a.id !== id));
    await dismissAskMessage(id);
    setToast("Message removed.");
  }

  const ambassadorPercent = Math.min(
    100,
    Math.round((referral.signups / referral.ambassador_target) * 100)
  );

  // ================= PUBLIC SEND MODE (?to=...) =================
  if (targetUserId) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#FFFBF7] px-4 py-8 sm:px-6">
        <main className="mx-auto my-auto w-full max-w-md">
          <div className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-xl shadow-[#1C1520]/5 sm:p-8">
            <div className="mb-5 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0F2] px-3 py-1 text-xs font-semibold text-[#E84A5F]">
                <Sparkles className="h-3.5 w-3.5" />
                Mingle Anonymous Ask · OAUSTECH
              </span>
              <h1 className="mt-3 text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                Send to{" "}
                <span className="font-serif font-normal italic text-[#E84A5F]">
                  {targetName}
                </span>
              </h1>
              <p className="mt-1.5 text-xs text-[#6E6273]">
                Your identity stays anonymous. Keep it fun, respectful, and
                campus-safe.
              </p>
            </div>

            {sentSuccess ? (
              <div className="animate-pop-in space-y-5 py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#15803D]">
                  <Check className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-medium tracking-tight text-[#1C1520]">
                    Sent{" "}
                    <span className="font-serif font-normal italic">
                      anonymously!
                    </span>
                  </h2>
                  <p className="mt-1.5 text-xs text-[#6E6273]">
                    Want to get anonymous crushes &amp; questions on your own
                    WhatsApp Status?
                  </p>
                </div>

                <div className="space-y-2.5">
                  <Link
                    href="/signup"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C]"
                  >
                    Get Your Own Mingle Ask Link
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSentSuccess(false)}
                    className="btn-glass w-full rounded-full px-5 py-3 text-xs font-semibold text-[#5A4D61]"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendPublicAsk} className="space-y-4">
                <div className="relative">
                  <textarea
                    rows={4}
                    maxLength={280}
                    value={askBody}
                    onChange={(e) => {
                      setAskBody(e.target.value);
                      setSendError(null);
                    }}
                    placeholder="Send a secret crush note, compliment, or campus question..."
                    className="w-full resize-none rounded-2xl border border-[#E5D8DB] bg-[#FCF9FA] p-4 text-sm text-[#1C1520] outline-none transition focus:border-[#E84A5F] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const pick =
                        RANDOM_PROMPTS[
                          Math.floor(Math.random() * RANDOM_PROMPTS.length)
                        ];
                      setAskBody(pick);
                    }}
                    className="btn-glass absolute right-3 bottom-3 rounded-full px-3 py-1 text-[11px] font-semibold text-[#5A4D61]"
                  >
                    🎲 Random prompt
                  </button>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[#F1E4E6] bg-[#FCF9FA] px-3.5 py-2.5 text-xs text-[#463B4C]">
                  <input
                    type="checkbox"
                    checked={mutualCrushOptIn}
                    onChange={(e) => setMutualCrushOptIn(e.target.checked)}
                    className="h-4 w-4 accent-[#E84A5F]"
                  />
                  <span>
                    Allow <strong>Mutual Crush</strong> match if they like me
                    back
                  </span>
                </label>

                {sendError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{sendError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sendingAsk || !askBody.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C] active:scale-[0.98] disabled:opacity-50"
                >
                  {sendingAsk ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send Anonymously
                </button>

                <div className="pt-2 text-center">
                  <Link
                    href="/ask"
                    className="text-xs font-semibold text-[#6E6273] underline"
                  >
                    Open my own Mingle Ask inbox
                  </Link>
                </div>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ================= MY NGL INBOX & REFERRALS =================
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFFBF7] pb-24">
      <AppNavbar activePage="ask" />

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <div className="animate-hero-in mb-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0F2] px-3 py-1 text-xs font-semibold text-[#E84A5F]">
            <Sparkles className="h-3.5 w-3.5" />
            Mingle Ask (NGL) &amp; Campus Referrals
          </span>
          <h1 className="mt-2.5 text-3xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-4xl">
            Anonymous{" "}
            <span className="font-serif font-normal italic text-[#E84A5F]">
              campus ask
            </span>
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6273]">
            Share your link on WhatsApp Status to get anonymous crushes &amp;
            questions, and earn free Mingle Plus by inviting friends.
          </p>
        </div>

        {toast && (
          <div className="animate-pop-in mb-5 rounded-full border border-[#EAE0E2] bg-white px-4 py-2.5 text-xs font-medium text-[#1C1520] shadow-xs">
            {toast}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-[#6E6273]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#E84A5F]" />
            Loading your Mingle Ask hub...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top 2 Cards: Shareable NGL Link + Ambassador Referrals */}
            <div className="grid gap-5 md:grid-cols-2">
              {/* Shareable Link Card */}
              <section
                style={{ animationDelay: "0ms" }}
                className="animate-fade-up min-w-0 overflow-hidden rounded-3xl border border-[#F1E4E6] bg-gradient-to-br from-[#1C1520] to-[#312338] p-5 text-white shadow-lg sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-[#FFD1D7]">
                    Your NGL Link
                  </span>
                  <MessageSquarePlus className="h-5 w-5 shrink-0 text-[#FF8C9B]" />
                </div>

                <h2 className="mt-4 text-2xl leading-tight font-medium tracking-tight">
                  Get anonymous{" "}
                  <span className="font-serif font-normal italic text-[#FF8C9B]">
                    crushes
                  </span>
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#CFC6D4]">
                  Post this on your WhatsApp Status or IG Story. Friends on
                  OAUSTECH can send you questions or secret crush notes.
                </p>

                <div className="mt-4 w-full min-w-0 truncate rounded-full border border-white/15 bg-white/10 px-4 py-2.5 font-mono text-[11px] text-white/90">
                  {shareUrl}
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#E84A5F] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D1364C] active:scale-95"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" />
                    )}
                    {copiedLink ? "Copied!" : "Copy Link"}
                  </button>
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0" />
                    WhatsApp
                  </button>
                </div>
              </section>

              {/* Ambassador & Referral Code Card (PRD 2.1) */}
              <section
                style={{ animationDelay: "140ms" }}
                className="animate-fade-up flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm sm:p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] font-semibold text-[#15803D]">
                      <Gift className="h-3.5 w-3.5 shrink-0" />
                      Campus Ambassador
                    </span>
                    <span className="text-xs font-semibold text-[#E84A5F]">
                      {referral.signups}/{referral.ambassador_target} invites
                    </span>
                  </div>

                  <h2 className="mt-4 text-2xl leading-tight font-medium tracking-tight text-[#1C1520]">
                    Invite friends, earn{" "}
                    <span className="font-serif font-normal italic text-[#E84A5F]">
                      Plus
                    </span>
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6E6273]">
                    Invite {referral.ambassador_target} verified OAUSTECH
                    students with your code to unlock free Mingle Plus.
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="h-2 overflow-hidden rounded-full bg-[#EFE6E8]">
                    <div
                      style={{ width: `${ambassadorPercent}%` }}
                      className="h-full rounded-full bg-[#E84A5F] transition-all duration-700"
                    />
                  </div>

                  <div className="flex min-w-0 items-center justify-between gap-2 rounded-full border border-[#EAE0E2] bg-[#FCF9FA] py-1.5 pr-1.5 pl-4">
                    <span className="min-w-0 truncate font-mono text-xs font-semibold text-[#1C1520]">
                      {referral.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyReferralCode}
                      className="btn-glass inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1C1520]"
                    >
                      {copiedCode ? (
                        <Check className="h-3 w-3 text-[#15803D]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedCode ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              </section>
            </div>

            {/* Anonymous Inbox */}
            <section
              style={{ animationDelay: "280ms" }}
              className="animate-fade-up min-w-0 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl leading-tight font-medium tracking-tight text-[#1C1520]">
                  Your anonymous{" "}
                  <span className="font-serif font-normal italic">inbox</span>
                </h2>
                <Link
                  href={`/ask?to=${encodeURIComponent(
                    userId
                  )}&name=${encodeURIComponent(displayName)}`}
                  className="btn-glass shrink-0 rounded-full px-4 py-2 text-xs font-semibold text-[#1C1520]"
                >
                  Preview Send Page
                </Link>
              </div>

              {asks.length === 0 ? (
                <div className="rounded-3xl border border-[#F1E4E6] bg-white p-8 text-center text-sm text-[#6E6273] sm:p-10">
                  No anonymous messages yet. Share your Mingle Ask link on
                  WhatsApp Status!
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {asks.map((item) => (
                    <div
                      key={item.id}
                      className="flex min-w-0 flex-col justify-between rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0F2] px-2.5 py-1 text-[10px] font-semibold text-[#E84A5F]">
                            {item.mutual_crush_opt_in ? (
                              <>
                                <Heart className="h-3 w-3 fill-current" />
                                Secret Crush
                              </>
                            ) : (
                              "Anonymous Ask"
                            )}
                          </span>
                          <span className="text-[11px] text-[#8A7D90]">
                            {new Date(item.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <p className="mt-3 text-sm leading-relaxed font-medium text-[#1C1520]">
                          &ldquo;{item.body}&rdquo;
                        </p>
                      </div>

                      <div className="mt-5 space-y-3">
                        {item.clue_unlocked ? (
                          <div className="animate-pop-in rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                            <span className="font-semibold">Campus Clue: </span>
                            {item.safe_clue}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setUnlockTarget(item)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#E84A5F] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D1364C] active:scale-95"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Unlock Campus Clue · ₦250
                          </button>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              handleDismissAsk(item.id);
                              setToast(
                                "Reported & removed. Moderators review within 24h."
                              );
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7D7082] hover:text-[#E84A5F]"
                          >
                            <Flag className="h-3 w-3" />
                            Report
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissAsk(item.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7D7082] hover:text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Safe Clue Unlock Preview Modal (Paystack-ready) */}
      {unlockTarget && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setUnlockTarget(null)}
        >
          <div
            className="animate-modal-in w-full max-w-sm rounded-3xl border border-[#F1E4E6] bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F2] text-[#E84A5F]">
              <Eye className="h-6 w-6" />
            </div>
            <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520]">
              Unlock campus{" "}
              <span className="font-serif font-normal italic text-[#E84A5F]">
                clue
              </span>
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6E6273]">
              See safe hints like their <strong>department</strong>,{" "}
              <strong>academic level</strong>, and{" "}
              <strong>shared interest</strong> — without exposing their full
              identity.
            </p>

            <div className="mt-4 rounded-2xl bg-[#FCF9FA] p-3 text-xs text-[#463B4C]">
              Paystack impulse unlock: <strong>₦250</strong> (Card · Bank
              Transfer · USSD)
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                disabled={unlocking}
                onClick={handleConfirmUnlockClue}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#D1364C] active:scale-95"
              >
                {unlocking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Unlock Clue Now (Preview)
              </button>
              <button
                type="button"
                onClick={() => setUnlockTarget(null)}
                className="btn-glass w-full rounded-full px-5 py-2.5 text-xs font-semibold text-[#5A4D61]"
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomDock active="discover" />
    </div>
  );
}
