import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { loadCurrentProfile } from "@/lib/profile-service";

export interface CampusAskMessage {
  id: string;
  to_user_id: string;
  to_display_name: string;
  body: string;
  safe_clue: string;
  clue_unlocked: boolean;
  mutual_crush_opt_in: boolean;
  created_at: string;
}

export interface ReferralStats {
  code: string;
  signups: number;
  ambassador_target: number;
}

const LOCAL_ASKS_KEY = "mingle_demo_asks_v1";
const LOCAL_REFERRAL_KEY = "mingle_demo_referral_v1";

const BLOCKED_TERMS = ["kill", "die", "nude", "naked", "slut", "whore"];

const DEMO_STARTER_ASKS: CampusAskMessage[] = [
  {
    id: "ask_1",
    to_user_id: "demo_student",
    to_display_name: "You",
    body: "Lowkey always see you around the CS lab — your style is actually fire.",
    safe_clue: "Computer Science · 300L · Likes Afrobeats & Tech",
    clue_unlocked: false,
    mutual_crush_opt_in: true,
    created_at: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "ask_2",
    to_user_id: "demo_student",
    to_display_name: "You",
    body: "Best spot for suya in Okitipupa? Don't gatekeep.",
    safe_clue: "Biochemistry · 200L · Likes Photography & Music",
    clue_unlocked: false,
    mutual_crush_opt_in: false,
    created_at: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
  },
];

export function containsAbusiveContent(text: string): boolean {
  const lower = text.toLowerCase();
  return BLOCKED_TERMS.some((term) => lower.includes(term));
}

function readLocalAsks(): CampusAskMessage[] {
  if (typeof window === "undefined") return DEMO_STARTER_ASKS;
  try {
    const raw = window.localStorage.getItem(LOCAL_ASKS_KEY);
    if (raw) return JSON.parse(raw) as CampusAskMessage[];
  } catch {
    // ignore
  }
  return DEMO_STARTER_ASKS;
}

function writeLocalAsks(list: CampusAskMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_ASKS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function loadMyAskHubData(): Promise<{
  userId: string;
  displayName: string;
  asks: CampusAskMessage[];
  referral: ReferralStats;
}> {
  const profile = await loadCurrentProfile();
  const displayName = profile?.display_name || "Student";
  const handleBase = displayName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  const defaultCode = `MINGLE-${handleBase || "OAUST"}`;

  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    let signups = 2;
    if (typeof window !== "undefined") {
      const savedRef = window.localStorage.getItem(LOCAL_REFERRAL_KEY);
      if (savedRef) {
        try {
          signups = (JSON.parse(savedRef) as ReferralStats).signups ?? 2;
        } catch {
          // ignore
        }
      }
    }
    return {
      userId: "demo_student",
      displayName,
      asks: readLocalAsks(),
      referral: {
        code: defaultCode,
        signups,
        ambassador_target: 10,
      },
    };
  }

  const uid = auth.currentUser.uid;
  const [asksSnap, refSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, "campus_asks"),
        where("to_user_id", "==", uid),
        orderBy("created_at", "desc")
      )
    ),
    getDoc(doc(db, "referrals", uid)),
  ]);

  const asks: CampusAskMessage[] = asksSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      to_user_id: String(data.to_user_id),
      to_display_name: String(data.to_display_name || displayName),
      body: String(data.body),
      safe_clue: String(data.safe_clue || "OAUSTECH Student"),
      clue_unlocked: Boolean(data.clue_unlocked),
      mutual_crush_opt_in: Boolean(data.mutual_crush_opt_in),
      created_at:
        data.created_at?.toDate?.()?.toISOString?.() ??
        new Date().toISOString(),
    };
  });

  let referral: ReferralStats = {
    code: defaultCode,
    signups: 0,
    ambassador_target: 10,
  };

  if (refSnap.exists()) {
    const r = refSnap.data();
    referral = {
      code: String(r.code || defaultCode),
      signups: Number(r.signups || 0),
      ambassador_target: 10,
    };
  } else {
    await setDoc(doc(db, "referrals", uid), {
      code: defaultCode,
      owner_id: uid,
      signups: 0,
      created_at: serverTimestamp(),
    });
  }

  return { userId: uid, displayName, asks, referral };
}

export async function sendCampusAsk(payload: {
  toUserId: string;
  toDisplayName: string;
  body: string;
  mutualCrushOptIn: boolean;
}): Promise<CampusAskMessage> {
  const trimmed = payload.body.trim();
  if (trimmed.length < 4) {
    throw new Error("Write at least a few words before sending.");
  }
  if (containsAbusiveContent(trimmed)) {
    throw new Error(
      "Your message was blocked by our campus safety filter. Keep it respectful."
    );
  }

  const profile = await loadCurrentProfile();
  const safeClue = profile
    ? `${profile.department} · ${profile.level} · Likes ${
        profile.interests[0] || "Campus life"
      }`
    : "OAUSTECH Student · Verified";

  if (!isFirebaseConfigured || !db) {
    const item: CampusAskMessage = {
      id: `ask_${Date.now()}`,
      to_user_id: payload.toUserId,
      to_display_name: payload.toDisplayName,
      body: trimmed,
      safe_clue: safeClue,
      clue_unlocked: false,
      mutual_crush_opt_in: payload.mutualCrushOptIn,
      created_at: new Date().toISOString(),
    };
    const existing = readLocalAsks();
    writeLocalAsks([item, ...existing]);
    return item;
  }

  const ref = await addDoc(collection(db, "campus_asks"), {
    to_user_id: payload.toUserId,
    to_display_name: payload.toDisplayName,
    body: trimmed,
    safe_clue: safeClue,
    clue_unlocked: false,
    mutual_crush_opt_in: payload.mutualCrushOptIn,
    created_at: serverTimestamp(),
  });

  return {
    id: ref.id,
    to_user_id: payload.toUserId,
    to_display_name: payload.toDisplayName,
    body: trimmed,
    safe_clue: safeClue,
    clue_unlocked: false,
    mutual_crush_opt_in: payload.mutualCrushOptIn,
    created_at: new Date().toISOString(),
  };
}

export async function unlockAskClue(askId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const updated = readLocalAsks().map((a) =>
      a.id === askId ? { ...a, clue_unlocked: true } : a
    );
    writeLocalAsks(updated);
    return;
  }

  await updateDoc(doc(db, "campus_asks", askId), {
    clue_unlocked: true,
    unlocked_at: serverTimestamp(),
  });
}

export async function dismissAskMessage(askId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const updated = readLocalAsks().filter((a) => a.id !== askId);
    writeLocalAsks(updated);
    return;
  }

  await updateDoc(doc(db, "campus_asks", askId), {
    hidden: true,
  });
}
