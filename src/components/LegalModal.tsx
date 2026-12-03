"use client";

import { ShieldCheck, X } from "lucide-react";

interface LegalModalProps {
  type: "terms" | "privacy" | null;
  onClose: () => void;
}

export function LegalModal({ type, onClose }: LegalModalProps) {
  if (!type) return null;

  const isTerms = type === "terms";

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in w-full max-w-lg rounded-2xl border border-[#F1E4E6] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F2] text-[#E84A5F]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="legal-modal-title"
                className="text-lg leading-tight font-semibold tracking-tight text-[#1C1520]"
              >
                {isTerms ? "Mingle Terms of Service" : "Mingle Privacy Policy"}
              </h2>
              <p className="text-xs text-[#6E6273]">
                Draft v0.1 · Campus-only community rules
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6E6273] transition hover:bg-[#FAF5F6] hover:text-[#1C1520]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1 text-sm leading-relaxed text-[#463B4C]">
          {isTerms ? (
            <>
              <p>
                <strong>1. Verified 18+ Students Only:</strong> You must be at
                least 18 years old and a currently enrolled student at an active
                Mingle campus. Impersonation, fake profiles, or underage
                accounts are permanently banned.
              </p>
              <p>
                <strong>2. Respect &amp; Zero Harassment:</strong> Mingle is
                built for respectful dating, friendships, and campus community.
                Harassment, non-consensual explicit content, hate speech, or
                solicitation will result in immediate suspension or ban.
              </p>
              <p>
                <strong>3. Safety First:</strong> You can report or block any
                user at any time. Reports are reviewed by campus moderators with
                a target resolution time under 24 hours.
              </p>
              <p>
                <strong>4. Core Experience Stays Free:</strong> Matching and
                messaging with your matches will never be locked behind a
                paywall.
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>1. Minimal Data Collection:</strong> We only collect the
                information needed to verify your student status, confirm you
                are 18+, and power your campus profile and matches.
              </p>
              <p>
                <strong>2. Student ID Protection:</strong> If you verify with a
                Student ID photo, it is stored privately and used solely for
                admin verification. It is never shown to other students.
              </p>
              <p>
                <strong>3. No Selling Your Data:</strong> We never sell or rent
                your personal information to third parties.
              </p>
              <p>
                <strong>4. Full Control &amp; Deletion:</strong> You can pause
                your profile, hide yourself from specific users, or permanently
                delete your account and data at any time.
              </p>
            </>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#1C1520] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#312638]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
