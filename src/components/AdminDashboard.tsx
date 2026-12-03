"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  Ban,
  Check,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Heart,
  IdCard,
  Loader2,
  Lock,
  LogOut,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { MingleLogo } from "@/components/MingleLogo";
import {
  fetchAdminDashboardData,
  resolveReportItem,
  reviewVerificationItem,
  updateUserAccountStatus,
  type AdminReportItem,
  type AdminStats,
  type AdminUserItem,
  type AdminVerificationItem,
} from "@/lib/admin-service";
import type { AccountStatus } from "@/types/mingle";

type AdminTab = "verifications" | "reports" | "users";

export function AdminDashboard() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("verifications");
  const [stats, setStats] = useState<AdminStats>({
    totalSignups: 0,
    verifiedUsers: 0,
    totalMatches: 0,
    dailyActiveUsers: 0,
    pendingVerifications: 0,
    openReports: 0,
  });
  const [verifications, setVerifications] = useState<AdminVerificationItem[]>(
    []
  );
  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);

  const [userSearch, setUserSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AccountStatus>("all");
  const [previewIdImage, setPreviewIdImage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/admin/auth")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean; email?: string | null }) => {
        if (!mounted) return;
        setAuthenticated(Boolean(data.authenticated));
        setAdminEmail(data.email || "");
      })
      .finally(() => {
        if (mounted) setAuthChecking(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let mounted = true;
    setLoading(true);
    fetchAdminDashboardData()
      .then((data) => {
        if (!mounted) return;
        setStats(data.stats);
        setVerifications(data.verifications);
        setReports(data.reports);
        setUsers(data.users);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [authenticated]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.display_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, statusFilter]);

  async function handleReviewVerification(
    item: AdminVerificationItem,
    decision: "approved" | "rejected"
  ) {
    setVerifications((prev) =>
      prev.map((v) =>
        v.user_id === item.user_id ? { ...v, status: decision } : v
      )
    );
    if (item.status === "pending") {
      setStats((s) => ({
        ...s,
        pendingVerifications: Math.max(0, s.pendingVerifications - 1),
        verifiedUsers:
          decision === "approved" ? s.verifiedUsers + 1 : s.verifiedUsers,
      }));
    }
    await reviewVerificationItem(item.user_id, decision);
    setToast(
      decision === "approved"
        ? `Approved Student ID for ${item.email}.`
        : `Rejected Student ID for ${item.email}.`
    );
  }

  async function handleResolveReport(
    report: AdminReportItem,
    action: "dismiss" | "suspend" | "ban"
  ) {
    const nextReportStatus = action === "dismiss" ? "dismissed" : "resolved";
    setReports((prev) =>
      prev.map((r) =>
        r.id === report.id ? { ...r, status: nextReportStatus } : r
      )
    );
    if (report.status === "open") {
      setStats((s) => ({
        ...s,
        openReports: Math.max(0, s.openReports - 1),
      }));
    }

    if (action === "suspend" || action === "ban") {
      const nextAccountStatus: AccountStatus =
        action === "ban" ? "banned" : "suspended";
      setUsers((prev) =>
        prev.map((u) =>
          u.id === report.reported_id ? { ...u, status: nextAccountStatus } : u
        )
      );
    }

    await resolveReportItem(report.id, report.reported_id, action);
    setToast(
      action === "dismiss"
        ? `Report dismissed.`
        : `${report.reported_name} has been ${
            action === "ban" ? "permanently banned" : "suspended"
          }.`
    );
  }

  async function handleSetUserStatus(
    user: AdminUserItem,
    nextStatus: AccountStatus
  ) {
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
    );
    await updateUserAccountStatus(user.id, nextStatus);
    setToast(`${user.display_name} status updated to ${nextStatus}.`);
  }

  const pendingVerifCount = verifications.filter(
    (v) => v.status === "pending"
  ).length;
  const openReportCount = reports.filter((r) => r.status === "open").length;

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setLoginError(data.error || "Invalid admin credentials.");
        return;
      }
      setAuthenticated(true);
      setAdminEmail(data.email || loginEmail);
      setLoginPassword("");
    } catch {
      setLoginError("Could not reach admin authentication service.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleAdminLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setAdminEmail("");
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFFBF7] text-sm text-[#6E6273]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#E84A5F]" />
        Checking admin session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#FFFBF7] px-4 py-8 sm:px-6">
        <header className="mx-auto flex w-full max-w-md items-center justify-between">
          <Link href="/" className="inline-flex items-center">
            <MingleLogo size="md" />
          </Link>
          <span className="rounded-full bg-[#1C1520] px-3 py-1 text-[11px] font-medium text-white">
            Admin Console
          </span>
        </header>

        <main className="mx-auto my-8 w-full max-w-md">
          <div className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-7 shadow-xl shadow-[#1C1520]/5 sm:p-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F2] text-[#E84A5F]">
              <Lock className="h-5 w-5" />
            </div>

            <h1 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
              Admin{" "}
              <span className="font-serif font-normal italic text-[#E84A5F]">
                sign in
              </span>
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6E6273]">
              Authorized OAUSTECH moderators only. Sign in to review ID
              verifications, safety reports, and user accounts.
            </p>

            <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-[#1C1520]"
                >
                  Admin email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="admin@mingle.ng"
                  className="w-full rounded-full border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] outline-none transition focus:border-[#E84A5F]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#1C1520]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      setLoginError(null);
                    }}
                    placeholder="Enter admin password"
                    className="w-full rounded-full border border-[#E5D8DB] bg-white px-4 py-3 pr-11 text-sm text-[#1C1520] outline-none transition focus:border-[#E84A5F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[#7D7082] hover:text-[#1C1520]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="animate-pop-in flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1364C] active:scale-[0.98] disabled:opacity-60"
              >
                {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In to Admin Panel
              </button>
            </form>
          </div>
        </main>

        <footer className="mx-auto w-full max-w-md text-center text-xs text-[#8A7D90]">
          Mingle Moderation · Restricted Access
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFBF7] pb-16">
      <header className="animate-hero-in sticky top-0 z-30 border-b border-[#F2E6E8] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex items-center">
              <MingleLogo size="md" />
            </Link>
            <span className="hidden rounded-full bg-[#1C1520] px-3 py-1 text-[11px] font-medium text-white sm:inline-flex">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-3">
            {adminEmail && (
              <span className="hidden text-xs text-[#6E6273] md:inline">
                {adminEmail}
              </span>
            )}
            <button
              type="button"
              onClick={handleAdminLogout}
              className="btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#E84A5F] transition active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="animate-hero-in mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1520] px-3 py-1 text-xs font-medium text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-[#FF8C9B]" />
              OAUSTECH Moderation Console
            </span>
            <h1 className="mt-2.5 text-3xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-4xl">
              Admin{" "}
              <span className="font-serif font-normal italic text-[#E84A5F]">
                panel
              </span>
            </h1>
            <p className="mt-1 text-sm text-[#6E6273]">
              Review student ID verifications, resolve safety reports within
              24h, and manage OAUSTECH accounts.
            </p>
          </div>
        </div>

        {toast && (
          <div className="animate-pop-in mb-5 rounded-full border border-[#EAE0E2] bg-white px-4 py-2.5 text-xs font-medium text-[#1C1520] shadow-xs">
            {toast}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24 text-sm text-[#6E6273]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#E84A5F]" />
            Loading admin dashboard...
          </div>
        ) : (
          <>
            {/* Basic Stats Grid (PRD 1.6) */}
            <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div
                style={{ animationDelay: "0ms" }}
                className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6E6273]">
                    Total Signups
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F2] text-[#E84A5F]">
                    <Users className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#1C1520]">
                  {stats.totalSignups}
                </p>
                <p className="mt-1 text-xs text-[#15803D]">
                  {stats.verifiedUsers} verified students
                </p>
              </div>

              <div
                style={{ animationDelay: "140ms" }}
                className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6E6273]">
                    Total Matches
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F2] text-[#E84A5F]">
                    <Heart className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#1C1520]">
                  {stats.totalMatches}
                </p>
                <p className="mt-1 text-xs text-[#6E6273]">
                  Mutual likes on OAUSTECH
                </p>
              </div>

              <div
                style={{ animationDelay: "280ms" }}
                className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6E6273]">
                    Daily Active Users
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                    <Activity className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#1C1520]">
                  {stats.dailyActiveUsers}
                </p>
                <p className="mt-1 text-xs text-[#6E6273]">
                  Active student profiles
                </p>
              </div>

              <div
                style={{ animationDelay: "420ms" }}
                className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6E6273]">
                    Moderation Queue
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <ShieldAlert className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#1C1520]">
                  {openReportCount + pendingVerifCount}
                </p>
                <p className="mt-1 text-xs text-[#6E6273]">
                  {pendingVerifCount} IDs · {openReportCount} reports open
                </p>
              </div>
            </div>

            {/* Tab Navigation Pills */}
            <div className="animate-header-in mb-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("verifications")}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition active:scale-95 ${
                  activeTab === "verifications"
                    ? "bg-[#E84A5F] text-white shadow-sm"
                    : "btn-glass text-[#463B4C]"
                }`}
              >
                <IdCard className="h-4 w-4" />
                <span>Verification Queue</span>
                {pendingVerifCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      activeTab === "verifications"
                        ? "bg-white/25 text-white"
                        : "bg-[#FFF0F2] text-[#E84A5F]"
                    }`}
                  >
                    {pendingVerifCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("reports")}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition active:scale-95 ${
                  activeTab === "reports"
                    ? "bg-[#E84A5F] text-white shadow-sm"
                    : "btn-glass text-[#463B4C]"
                }`}
              >
                <Flag className="h-4 w-4" />
                <span>Report Queue</span>
                {openReportCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      activeTab === "reports"
                        ? "bg-white/25 text-white"
                        : "bg-[#FFF0F2] text-[#E84A5F]"
                    }`}
                  >
                    {openReportCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("users")}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition active:scale-95 ${
                  activeTab === "users"
                    ? "bg-[#E84A5F] text-white shadow-sm"
                    : "btn-glass text-[#463B4C]"
                }`}
              >
                <Users className="h-4 w-4" />
                <span>User List ({users.length})</span>
              </button>
            </div>

            {/* ================= VERIFICATION QUEUE TAB ================= */}
            {activeTab === "verifications" && (
              <section className="animate-step-in space-y-4">
                {verifications.length === 0 ? (
                  <div className="rounded-3xl border border-[#F1E4E6] bg-white p-10 text-center text-sm text-[#6E6273]">
                    No Student ID verifications in the queue.
                  </div>
                ) : (
                  verifications.map((item) => (
                    <div
                      key={item.user_id}
                      className="flex flex-col justify-between gap-4 rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setPreviewIdImage(item.student_id_url)}
                          className="group relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border border-[#EAE0E2] bg-[#FAF5F6]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.student_id_url}
                            alt={`Student ID for ${item.email}`}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-[10px] font-medium text-white">
                            Tap to zoom
                          </span>
                        </button>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#1C1520]">
                              {item.email}
                            </p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                                item.status === "approved"
                                  ? "bg-[#ECFDF5] text-[#15803D]"
                                  : item.status === "rejected"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#6E6273]">
                            {item.campus_name} · DOB: {item.dob || "—"}
                          </p>
                        </div>
                      </div>

                      {item.status === "pending" && (
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleReviewVerification(item, "rejected")
                            }
                            className="btn-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-red-600 transition active:scale-95"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleReviewVerification(item, "approved")
                            }
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#166534] active:scale-95"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </section>
            )}

            {/* ================= REPORT QUEUE TAB ================= */}
            {activeTab === "reports" && (
              <section className="animate-step-in space-y-4">
                {reports.length === 0 ? (
                  <div className="rounded-3xl border border-[#F1E4E6] bg-white p-10 text-center text-sm text-[#6E6273]">
                    No safety reports to review right now.
                  </div>
                ) : (
                  reports.map((report) => (
                    <div
                      key={report.id}
                      className="flex flex-col justify-between gap-4 rounded-3xl border border-[#F1E4E6] bg-white p-5 shadow-sm lg:flex-row lg:items-center"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#1C1520]">
                            Reported: {report.reported_name}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                              report.status === "open"
                                ? "bg-amber-50 text-amber-700"
                                : report.status === "resolved"
                                  ? "bg-[#ECFDF5] text-[#15803D]"
                                  : "bg-[#FAF5F6] text-[#6E6273]"
                            }`}
                          >
                            {report.status}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#E84A5F]">
                          Reason: {report.reason}
                        </p>
                        <p className="flex items-center gap-1.5 text-[11px] text-[#7D7082]">
                          <Clock className="h-3 w-3" />
                          Reporter ID: {report.reporter_id} ·{" "}
                          {new Date(report.created_at).toLocaleString()}
                        </p>
                      </div>

                      {report.status === "open" && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleResolveReport(report, "dismiss")
                            }
                            className="btn-glass rounded-full px-4 py-2 text-xs font-semibold text-[#5A4D61] transition active:scale-95"
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleResolveReport(report, "suspend")
                            }
                            className="rounded-full bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-600 active:scale-95"
                          >
                            Suspend
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReport(report, "ban")}
                            className="inline-flex items-center gap-1 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 active:scale-95"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Ban User
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </section>
            )}

            {/* ================= USER LIST & SEARCH TAB ================= */}
            {activeTab === "users" && (
              <section className="animate-step-in space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#8A7D90]" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search users by name, email, or department..."
                      className="w-full rounded-full border border-[#EAE0E2] bg-white py-2.5 pr-4 pl-10 text-xs text-[#1C1520] outline-none transition focus:border-[#E84A5F]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(["all", "active", "suspended", "banned"] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`rounded-full px-3.5 py-2 text-[11px] font-semibold capitalize transition ${
                            statusFilter === st
                              ? "bg-[#1C1520] text-white"
                              : "btn-glass text-[#5A4D61]"
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#F4EAEC] overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white shadow-sm">
                  {filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#1C1520]">
                            {u.display_name}
                          </span>
                          {u.verification_status === "verified" && (
                            <BadgeCheck className="h-4 w-4 text-[#15803D]" />
                          )}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                              u.status === "active"
                                ? "bg-[#ECFDF5] text-[#15803D]"
                                : u.status === "banned"
                                  ? "bg-red-50 text-red-700"
                                  : u.status === "suspended"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-[#FAF5F6] text-[#6E6273]"
                            }`}
                          >
                            {u.status}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#6E6273]">
                          {u.email} · {u.department} ({u.level})
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        {u.status !== "active" ? (
                          <button
                            type="button"
                            onClick={() => handleSetUserStatus(u, "active")}
                            className="inline-flex items-center gap-1 rounded-full bg-[#15803D] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#166534]"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Reinstate
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleSetUserStatus(u, "suspended")
                              }
                              className="btn-glass rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-amber-700 transition"
                            >
                              Suspend
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetUserStatus(u, "banned")}
                              className="rounded-full bg-red-600 px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-red-700"
                            >
                              Ban
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Student ID Lightbox Modal */}
      {previewIdImage && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/75 p-4 backdrop-blur-xs"
          onClick={() => setPreviewIdImage(null)}
        >
          <div
            className="animate-modal-in relative max-w-lg overflow-hidden rounded-3xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewIdImage}
              alt="Student ID full preview"
              className="max-h-[75vh] w-full rounded-2xl object-contain"
            />
            <button
              type="button"
              onClick={() => setPreviewIdImage(null)}
              aria-label="Close ID preview"
              className="btn-glass absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full text-[#1C1520]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
