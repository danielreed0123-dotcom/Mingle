import { onAuthStateChanged } from "firebase/auth";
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
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import type { AccountStatus, MingleProfile, MingleUser } from "@/types/mingle";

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
    student_id_url: "/avatars/amaka-1.jpg",
    dob: "2004-06-14",
    status: "pending",
    submitted_at: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
  },
  {
    user_id: "ver_2",
    email: "blessing.ojo@yahoo.com",
    campus_name: "OAUSTECH",
    student_id_url: "/avatars/temi-1.jpg",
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

async function waitForAuthHydration(): Promise<void> {
  if (!auth || auth.currentUser) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      unsub();
      resolve();
    }, 900);
    const unsub = onAuthStateChanged(auth!, () => {
      clearTimeout(timer);
      unsub();
      resolve();
    });
  });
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

  await waitForAuthHydration();

  const [usersRes, profilesRes, verifRes, reportsRes, matchesRes] =
    await Promise.allSettled([
      getDocs(collection(db, "users")),
      getDocs(collection(db, "profiles")),
      getDocs(
        query(
          collection(db, "verification_queue"),
          orderBy("submitted_at", "desc")
        )
      ),
      getDocs(query(collection(db, "reports"), orderBy("created_at", "desc"))),
      getDocs(collection(db, "matches")),
    ]);

  const userMap = new Map<string, AdminUserItem>();

  if (usersRes.status === "fulfilled") {
    for (const d of usersRes.value.docs) {
      const data = d.data() as MingleUser & { display_name?: string };
      userMap.set(d.id, {
        id: d.id,
        display_name: data.display_name || data.email?.split("@")[0] || "Student",
        email: data.email || "",
        department: data.department || "Unset",
        level: data.level || "—",
        gender: data.gender || "—",
        verification_status: data.verification_status || "pending",
        status: data.status || "onboarding",
        created_at:
          (data.created_at as { toDate?: () => Date })
            ?.toDate?.()
            ?.toISOString?.() ?? new Date().toISOString(),
      });
    }
  }

  if (profilesRes.status === "fulfilled") {
    for (const d of profilesRes.value.docs) {
      const p = d.data() as MingleProfile;
      const existing = userMap.get(d.id);
      const updatedIso =
        (p.updated_at as unknown as { toDate?: () => Date })
          ?.toDate?.()
          ?.toISOString?.() ??
        (typeof p.updated_at === "string" ? p.updated_at : new Date().toISOString());

      if (existing) {
        existing.display_name = p.display_name || existing.display_name;
        existing.department = p.department || existing.department;
        existing.level = p.level || existing.level;
        existing.gender = p.gender || existing.gender;
        if (existing.status === "onboarding") {
          existing.status = p.privacy_settings?.paused ? "paused" : "active";
        }
      } else {
        userMap.set(d.id, {
          id: d.id,
          display_name: p.display_name || "Student",
          email: "Verified Student",
          department: p.department || "OAUSTECH",
          level: p.level || "—",
          gender: p.gender || "—",
          verification_status: "verified",
          status: p.privacy_settings?.paused ? "paused" : "active",
          created_at: updatedIso,
        });
      }
    }
  }

  const users = Array.from(userMap.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const verifications: AdminVerificationItem[] =
    verifRes.status === "fulfilled"
      ? verifRes.value.docs.map((d) => {
          const data = d.data();
          return {
            user_id: d.id,
            email: String(data.email || ""),
            campus_name: String(data.campus_name || "OAUSTECH"),
            student_id_url: String(data.student_id_url || ""),
            dob: String(data.dob || ""),
            status:
              (data.status as AdminVerificationItem["status"]) || "pending",
            submitted_at:
              data.submitted_at?.toDate?.()?.toISOString?.() ??
              new Date().toISOString(),
          };
        })
      : [];

  const userNameMap = new Map(users.map((u) => [u.id, u.display_name]));
  const reports: AdminReportItem[] =
    reportsRes.status === "fulfilled"
      ? reportsRes.value.docs.map((d) => {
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
        })
      : [];

  const activeUsers = users.filter((u) => u.status === "active").length;
  const verifiedUsers = users.filter(
    (u) => u.verification_status === "verified"
  ).length;
  const totalMatches =
    matchesRes.status === "fulfilled" ? matchesRes.value.size : 0;

  return {
    stats: {
      totalSignups: users.length,
      verifiedUsers,
      totalMatches,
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
