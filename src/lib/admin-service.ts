import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { DEMO_OAUSTECH_PROFILES } from "@/lib/demo-students";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import type { AccountStatus, MingleUser } from "@/types/mingle";

export interface AdminStats {
  totalSignups: number;
  verifiedUsers: number;
  totalMatches: number;
  dailyActiveUsers: number;
  pendingVerifications: number;
  openReports: number;
}

export interface AdminVerificationItem {
  user_id: string;
  email: string;
  campus_name: string;
  student_id_url: string;
  dob: string;
  status: "pending" | "approved" | "rejected";
  submitted_at: string;
}

export interface AdminReportItem {
  id: string;
  reporter_id: string;
  reported_id: string;
  reported_name: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  created_at: string;
  reviewed_by?: string | null;
}

export interface AdminUserItem {
  id: string;
  display_name: string;
  email: string;
  department: string;
  level: string;
  gender: string;
  verification_status: string;
  status: AccountStatus;
  created_at: string;
}

const DEMO_VERIFICATIONS: AdminVerificationItem[] = [
  {
    user_id: "ver_1",
    email: "tunde.ade@gmail.com",
    campus_name: "OAUSTECH",
    student_id_url:
      "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
    dob: "2004-06-14",
    status: "pending",
    submitted_at: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
  },
  {
    user_id: "ver_2",
    email: "blessing.ojo@yahoo.com",
    campus_name: "OAUSTECH",
    student_id_url:
      "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&q=80",
    dob: "2005-02-22",
    status: "pending",
    submitted_at: new Date(Date.now() - 1000 * 60 * 125).toISOString(),
  },
];

const DEMO_REPORTS: AdminReportItem[] = [
  {
    id: "rep_1",
    reporter_id: "oaustech_amaka",
    reported_id: "oaustech_david",
    reported_name: "David",
    reason: "Fake profile or catfishing",
    status: "open",
    created_at: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    reviewed_by: null,
  },
  {
    id: "rep_2",
    reporter_id: "oaustech_temi",
    reported_id: "oaustech_seun",
    reported_name: "Seun",
    reason: "Harassment or disrespectful behavior",
    status: "open",
    created_at: new Date(Date.now() - 1000 * 60 * 190).toISOString(),
    reviewed_by: null,
  },
];

function buildDemoUsers(): AdminUserItem[] {
  return DEMO_OAUSTECH_PROFILES.map((p, idx) => ({
    id: p.user_id,
    display_name: p.display_name,
    email: `${p.display_name.toLowerCase()}@oaustech.edu.ng`,
    department: p.department,
    level: p.level,
    gender: p.gender,
    verification_status: "verified",
    status: "active" as AccountStatus,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * (idx + 1)).toISOString(),
  }));
}

export async function fetchAdminDashboardData(): Promise<{
  stats: AdminStats;
  verifications: AdminVerificationItem[];
  reports: AdminReportItem[];
  users: AdminUserItem[];
  demoMode: boolean;
}> {
  if (!isFirebaseConfigured || !db) {
    const users = buildDemoUsers();
    return {
      stats: {
        totalSignups: users.length + DEMO_VERIFICATIONS.length,
        verifiedUsers: users.length,
        totalMatches: 14,
        dailyActiveUsers: 6,
        pendingVerifications: DEMO_VERIFICATIONS.filter(
          (v) => v.status === "pending"
        ).length,
        openReports: DEMO_REPORTS.filter((r) => r.status === "open").length,
      },
      verifications: DEMO_VERIFICATIONS,
      reports: DEMO_REPORTS,
      users,
      demoMode: true,
    };
  }

  const [usersSnap, verifSnap, reportsSnap, matchesSnap] = await Promise.all([
    getDocs(collection(db, "users")),
    getDocs(
      query(
        collection(db, "verification_queue"),
        orderBy("submitted_at", "desc")
      )
    ),
    getDocs(query(collection(db, "reports"), orderBy("created_at", "desc"))),
    getDocs(collection(db, "matches")),
  ]);

  const users: AdminUserItem[] = usersSnap.docs.map((d) => {
    const data = d.data() as MingleUser & { display_name?: string };
    return {
      id: d.id,
      display_name: data.display_name || data.email.split("@")[0] || "Student",
      email: data.email || "",
      department: data.department || "Unset",
      level: data.level || "—",
      gender: data.gender || "—",
      verification_status: data.verification_status || "pending",
      status: data.status || "onboarding",
      created_at:
        (data.created_at as { toDate?: () => Date })?.toDate?.()?.toISOString?.() ??
        new Date().toISOString(),
    };
  });

  const verifications: AdminVerificationItem[] = verifSnap.docs.map((d) => {
    const data = d.data();
    return {
      user_id: d.id,
      email: String(data.email || ""),
      campus_name: String(data.campus_name || "OAUSTECH"),
      student_id_url: String(data.student_id_url || ""),
      dob: String(data.dob || ""),
      status: (data.status as AdminVerificationItem["status"]) || "pending",
      submitted_at:
        data.submitted_at?.toDate?.()?.toISOString?.() ??
        new Date().toISOString(),
    };
  });

  const userNameMap = new Map(users.map((u) => [u.id, u.display_name]));
  const reports: AdminReportItem[] = reportsSnap.docs.map((d) => {
    const data = d.data();
    const reportedId = String(data.reported_id || "");
    return {
      id: d.id,
      reporter_id: String(data.reporter_id || ""),
      reported_id: reportedId,
      reported_name: userNameMap.get(reportedId) || reportedId,
      reason: String(data.reason || "Reported"),
      status: (data.status as AdminReportItem["status"]) || "open",
      created_at:
        data.created_at?.toDate?.()?.toISOString?.() ??
        new Date().toISOString(),
      reviewed_by: data.reviewed_by ? String(data.reviewed_by) : null,
    };
  });

  const activeUsers = users.filter((u) => u.status === "active").length;
  const verifiedUsers = users.filter(
    (u) => u.verification_status === "verified"
  ).length;

  return {
    stats: {
      totalSignups: users.length,
      verifiedUsers,
      totalMatches: matchesSnap.size,
      dailyActiveUsers: activeUsers,
      pendingVerifications: verifications.filter((v) => v.status === "pending")
        .length,
      openReports: reports.filter((r) => r.status === "open").length,
    },
    verifications,
    reports,
    users,
    demoMode: false,
  };
}

export async function reviewVerificationItem(
  userId: string,
  decision: "approved" | "rejected"
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;

  await Promise.all([
    updateDoc(doc(db, "verification_queue", userId), {
      status: decision,
      reviewed_at: serverTimestamp(),
      reviewed_by: "admin",
    }),
    updateDoc(doc(db, "users", userId), {
      verification_status: decision === "approved" ? "verified" : "rejected",
    }),
  ]);
}

export async function updateUserAccountStatus(
  userId: string,
  status: AccountStatus
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;

  await updateDoc(doc(db, "users", userId), {
    status,
    moderated_at: serverTimestamp(),
  });
}

export async function resolveReportItem(
  reportId: string,
  reportedUserId: string,
  action: "dismiss" | "suspend" | "ban"
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;

  await updateDoc(doc(db, "reports", reportId), {
    status: action === "dismiss" ? "dismissed" : "resolved",
    reviewed_by: "admin",
    resolved_at: serverTimestamp(),
  });

  if (action === "suspend" || action === "ban") {
    await updateDoc(doc(db, "users", reportedUserId), {
      status: action === "ban" ? "banned" : "suspended",
    });
  }
}
