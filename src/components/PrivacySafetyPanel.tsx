"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Ban,
  Check,
  EyeOff,
  Loader2,
  PauseCircle,
  PlayCircle,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { AppNavbar } from "@/components/AppNavbar";
import { BottomDock } from "@/components/BottomDock";
import { CAMPUSES } from "@/lib/campuses";
import {
  deleteAccountAndAllData,
  loadBlockedUsers,
  loadPrivacySettings,
  savePrivacySettings,
  subscribeToCampusDirectory,
  unblockUser,
  type PrivacySettings,
} from "@/lib/safety-service";
import type { MingleProfile } from "@/types/mingle";

export function PrivacySafetyPanel() {
  const router = useRouter();
  const launchCampus = CAMPUSES[0];

  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PrivacySettings>({
    paused: false,
    hidden_user_ids: [],
  });
  const [directory, setDirectory] = useState<MingleProfile[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<MingleProfile[]>([]);
  const [hideSearch, setHideSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Account deletion modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([loadPrivacySettings(), loadBlockedUsers()])
      .then(([privacy, blocked]) => {
        if (!mounted) return;
        setSettings(privacy);
        setBlockedUsers(blocked);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const unsubscribeDirectory = subscribeToCampusDirectory(
      launchCampus.id,
      (campusProfiles) => {
        if (mounted) setDirectory(campusProfiles);
      }
    );

    return () => {
      mounted = false;
      unsubscribeDirectory();
    };
  }, [launchCampus.id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredDirectory = useMemo(() => {
    const q = hideSearch.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
    );
  }, [directory, hideSearch]);

  async function handleTogglePause() {
    const next: PrivacySettings = {
      ...settings,
      paused: !settings.paused,
    };
    setSettings(next);
    setSaving(true);
    try {
      await savePrivacySettings(next);
      setToast(
        next.paused
          ? "Account paused. You won't appear in OAUSTECH Discovery."
          : "Account active! You're visible in OAUSTECH Discovery again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleHideUser(targetUserId: string, name: string) {
    const currentlyHidden = settings.hidden_user_ids.includes(targetUserId);
    const nextIds = currentlyHidden
      ? settings.hidden_user_ids.filter((id) => id !== targetUserId)
      : [...settings.hidden_user_ids, targetUserId];

    const next: PrivacySettings = {
      ...settings,
      hidden_user_ids: nextIds,
    };
    setSettings(next);
    setSaving(true);
    try {
      await savePrivacySettings(next);
      setToast(
        currentlyHidden
          ? `${name} can see your profile again.`
          : `Your profile is now hidden from ${name}.`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUnblock(targetUserId: string, name: string) {
    await unblockUser(targetUserId);
    setBlockedUsers((prev) =>
      prev.filter((u) => u.user_id !== targetUserId)
    );
    setToast(`Unblocked ${name}.`);
  }

  async function handleDeleteAccount() {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") return;
    setDeleting(true);
    try {
      await deleteAccountAndAllData();
      router.push("/signup");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFFBF7] pb-24">
      <AppNavbar activePage="profile" />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {/* Hero Header */}
        <div className="animate-hero-in mb-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#15803D]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Safety &amp; Privacy First
          </span>
          <h1 className="mt-2.5 text-3xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-4xl">
            Safety &amp;{" "}
            <span className="font-serif font-normal italic text-[#E84A5F]">
              privacy
            </span>
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6E6273]">
            Control who sees you on {launchCampus.shortName}, pause your account
            anytime, or permanently delete your data.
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
            Loading safety settings...
          </div>
        ) : (
          <div className="space-y-5">
            {/* 1. Pause Account */}
            <section
              style={{ animationDelay: "140ms" }}
              className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      settings.paused
                        ? "bg-amber-50 text-amber-600"
                        : "bg-[#FFF0F2] text-[#E84A5F]"
                    }`}
                  >
                    {settings.paused ? (
                      <PauseCircle className="h-5 w-5" />
                    ) : (
                      <PlayCircle className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg leading-tight font-medium tracking-tight text-[#1C1520]">
                      Pause{" "}
                      <span className="font-serif font-normal italic">
                        account
                      </span>
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E6273]">
                      {settings.paused
                        ? "Your profile is hidden from OAUSTECH Discovery. Your existing matches and chats stay active."
                        : "Take a break anytime. Pausing hides your card from Discovery without losing your matches."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleTogglePause}
                  className={`shrink-0 rounded-full px-5 py-2.5 text-xs font-semibold transition active:scale-95 ${
                    settings.paused
                      ? "bg-[#E84A5F] text-white hover:bg-[#D1364C]"
                      : "btn-glass text-[#1C1520]"
                  }`}
                >
                  {settings.paused ? "Resume Account" : "Pause Account"}
                </button>
              </div>
            </section>

            {/* 2. Hide Profile from Specific Users */}
            <section
              style={{ animationDelay: "280ms" }}
              className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-sm"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F2] text-[#E84A5F]">
                  <EyeOff className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h2 className="text-lg leading-tight font-medium tracking-tight text-[#1C1520]">
                    Hide profile from{" "}
                    <span className="font-serif font-normal italic">
                      specific users
                    </span>
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#6E6273]">
                    Select specific {launchCampus.shortName} students you&apos;d
                    prefer not to appear to (e.g. classmates or hostel mates).
                  </p>
                </div>
              </div>

              <div className="relative mt-4">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#8A7D90]" />
                <input
                  type="text"
                  value={hideSearch}
                  onChange={(e) => setHideSearch(e.target.value)}
                  placeholder="Search by name or department..."
                  className="w-full rounded-full border border-[#EAE0E2] bg-[#FCF9FA] py-2.5 pr-4 pl-10 text-xs text-[#1C1520] outline-none transition focus:border-[#E84A5F] focus:bg-white"
                />
              </div>

              <div className="mt-4 max-h-60 divide-y divide-[#F7EFF1] overflow-y-auto rounded-2xl border border-[#F2E6E8]">
                {filteredDirectory.map((person) => {
                  const isHidden = settings.hidden_user_ids.includes(
                    person.user_id
                  );
                  return (
                    <div
                      key={person.user_id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#1C1520]">
                          {person.photos[0] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={person.photos[0].url}
                              alt={person.display_name}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#1C1520]">
                            {person.display_name}, {person.age}
                          </p>
                          <p className="truncate text-[11px] text-[#6E6273]">
                            {person.department} · {person.level}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleHideUser(
                            person.user_id,
                            person.display_name
                          )
                        }
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                          isHidden
                            ? "bg-[#1C1520] text-white"
                            : "btn-glass text-[#5A4D61]"
                        }`}
                      >
                        {isHidden && <Check className="h-3 w-3" />}
                        {isHidden ? "Hidden" : "Hide"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3. Blocked Users */}
            <section
              style={{ animationDelay: "420ms" }}
              className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-sm"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FAF5F6] text-[#5A4D61]">
                  <Ban className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg leading-tight font-medium tracking-tight text-[#1C1520]">
                    Blocked{" "}
                    <span className="font-serif font-normal italic">users</span>
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#6E6273]">
                    Blocked users disappear from your feed and cannot see or
                    message you.
                  </p>
                </div>
              </div>

              {blockedUsers.length === 0 ? (
                <p className="mt-4 rounded-2xl bg-[#FCF9FA] px-4 py-3 text-xs text-[#7D7082]">
                  You haven&apos;t blocked anyone.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#F7EFF1] rounded-2xl border border-[#F2E6E8]">
                  {blockedUsers.map((person) => (
                    <div
                      key={person.user_id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#1C1520]">
                          {person.display_name}, {person.age}
                        </p>
                        <p className="truncate text-[11px] text-[#6E6273]">
                          {person.department} · {person.level}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleUnblock(person.user_id, person.display_name)
                        }
                        className="btn-glass rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-[#1C1520] transition active:scale-95"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Delete Account & All Data */}
            <section
              style={{ animationDelay: "560ms" }}
              className="animate-fade-up rounded-3xl border border-red-200/80 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg leading-tight font-medium tracking-tight text-[#1C1520]">
                      Delete account &amp;{" "}
                      <span className="font-serif font-normal italic text-red-600">
                        data
                      </span>
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E6273]">
                      Permanently remove your profile, photos, swipes, and
                      account data from Mingle. This cannot be undone.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="shrink-0 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 active:scale-95"
                >
                  Delete Account
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowDeleteModal(false)}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520]">
              Delete everything{" "}
              <span className="font-serif font-normal italic text-red-600">
                permanently?
              </span>
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6E6273]">
              Type <strong>DELETE</strong> below to confirm removing your
              profile, photos, matches, and account data.
            </p>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="mt-4 w-full rounded-full border border-[#E5D8DB] px-4 py-2.5 text-xs text-[#1C1520] outline-none focus:border-red-500"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText("");
                }}
                className="btn-glass rounded-full px-4 py-2.5 text-xs font-semibold text-[#5A4D61] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deleting ||
                  deleteConfirmText.trim().toUpperCase() !== "DELETE"
                }
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomDock active="profile" />
    </div>
  );
}
