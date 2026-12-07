import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import {
  DEMO_OAUSTECH_PROFILES,
  DEMO_PRELIKED_USER_IDS,
} from "@/lib/demo-students";
import type { MingleProfile } from "@/types/mingle";

export type SwipeAction = "like" | "pass";

export interface MatchRecord {
  id: string;
  user_a: string;
  user_b: string;
  other_profile: MingleProfile;
  created_at: string;
  status: "active" | "unmatched";
}

const LOCAL_SWIPES_KEY = "mingle_demo_swipes_v1";
const LOCAL_LIKED_IDS_KEY = "mingle_demo_liked_ids_v1";
const LOCAL_BLOCKS_KEY = "mingle_demo_blocks_v1";
const LOCAL_MATCHES_KEY = "mingle_demo_matches_v1";

function readLocalSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function writeLocalSet(key: string, values: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(values)));
  } catch {
    // ignore storage errors
  }
}

export function getLocalMatches(): MatchRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_MATCHES_KEY);
    return raw ? (JSON.parse(raw) as MatchRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalMatch(match: MatchRecord): void {
  if (typeof window === "undefined") return;
  const existing = getLocalMatches();
  if (existing.some((m) => m.id === match.id)) return;
  try {
    window.localStorage.setItem(
      LOCAL_MATCHES_KEY,
      JSON.stringify([match, ...existing])
    );
  } catch {
    // ignore storage errors
  }
}

export async function fetchDiscoveryData(campusId: string): Promise<{
  currentUserId: string;
  candidates: MingleProfile[];
  swipedIds: Set<string>;
  blockedIds: Set<string>;
}> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    return {
      currentUserId: "demo_student",
      candidates: DEMO_OAUSTECH_PROFILES,
      swipedIds: readLocalSet(LOCAL_SWIPES_KEY),
      blockedIds: readLocalSet(LOCAL_BLOCKS_KEY),
    };
  }

  const uid = auth.currentUser.uid;

  const [profilesSnap, swipesSnap, blocksSnap] = await Promise.all([
    getDocs(
      query(collection(db, "profiles"), where("campus_id", "==", campusId))
    ),
    getDocs(query(collection(db, "swipes"), where("from_user", "==", uid))),
    getDocs(query(collection(db, "blocks"), where("blocker_id", "==", uid))),
  ]);

  const firestoreProfiles = profilesSnap.docs.map(
    (d) => d.data() as MingleProfile
  );
  const swipedIds = new Set<string>(
    swipesSnap.docs.map((d) => String(d.data().to_user))
  );
  const blockedIds = new Set<string>(
    blocksSnap.docs.map((d) => String(d.data().blocked_id))
  );

  // If the campus DB has no other real users yet, include demo profiles so the feed isn't empty during early testing
  const otherRealProfiles = firestoreProfiles.filter((p) => p.user_id !== uid);
  const candidates =
    otherRealProfiles.length > 0 ? otherRealProfiles : DEMO_OAUSTECH_PROFILES;

  return {
    currentUserId: uid,
    candidates,
    swipedIds,
    blockedIds,
  };
}

export async function recordSwipe(
  targetProfile: MingleProfile,
  action: SwipeAction
): Promise<{ matched: boolean; match?: MatchRecord }> {
  const targetId = targetProfile.user_id;

  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const swiped = readLocalSet(LOCAL_SWIPES_KEY);
    swiped.add(targetId);
    writeLocalSet(LOCAL_SWIPES_KEY, swiped);

    if (action === "like") {
      const liked = readLocalSet(LOCAL_LIKED_IDS_KEY);
      liked.add(targetId);
      writeLocalSet(LOCAL_LIKED_IDS_KEY, liked);
    }

    if (action === "like" && DEMO_PRELIKED_USER_IDS.has(targetId)) {
      const match: MatchRecord = {
        id: `demo_student_${targetId}`,
        user_a: "demo_student",
        user_b: targetId,
        other_profile: targetProfile,
        created_at: new Date().toISOString(),
        status: "active",
      };
      saveLocalMatch(match);
      return { matched: true, match };
    }

    return { matched: false };
  }

  const uid = auth.currentUser.uid;
  const swipeId = `${uid}_${targetId}`;

  await setDoc(doc(db, "swipes", swipeId), {
    from_user: uid,
    to_user: targetId,
    type: action,
    created_at: serverTimestamp(),
  });

  if (action === "like") {
    const reverseSnap = await getDoc(doc(db, "swipes", `${targetId}_${uid}`));
    const reverseLiked =
      reverseSnap.exists() && reverseSnap.data().type === "like";

    if (reverseLiked || DEMO_PRELIKED_USER_IDS.has(targetId)) {
      const sortedIds = [uid, targetId].sort();
      const matchId = `${sortedIds[0]}_${sortedIds[1]}`;
      await setDoc(
        doc(db, "matches", matchId),
        {
          id: matchId,
          user_a: sortedIds[0],
          user_b: sortedIds[1],
          users: sortedIds,
          status: "active",
          created_at: serverTimestamp(),
        },
        { merge: true }
      );

      const match: MatchRecord = {
        id: matchId,
        user_a: sortedIds[0],
        user_b: sortedIds[1],
        other_profile: targetProfile,
        created_at: new Date().toISOString(),
        status: "active",
      };
      saveLocalMatch(match);
      return { matched: true, match };
    }
  }

  return { matched: false };
}

export async function blockUserInDiscovery(targetUserId: string): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const blocked = readLocalSet(LOCAL_BLOCKS_KEY);
    blocked.add(targetUserId);
    writeLocalSet(LOCAL_BLOCKS_KEY, blocked);
    return;
  }

  const uid = auth.currentUser.uid;
  await setDoc(doc(db, "blocks", `${uid}_${targetUserId}`), {
    blocker_id: uid,
    blocked_id: targetUserId,
    created_at: serverTimestamp(),
  });
}

export async function reportUserInDiscovery(
  targetUserId: string,
  reason: string
): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const blocked = readLocalSet(LOCAL_BLOCKS_KEY);
    blocked.add(targetUserId);
    writeLocalSet(LOCAL_BLOCKS_KEY, blocked);
    return;
  }

  const uid = auth.currentUser.uid;
  const reportId = `${uid}_${targetUserId}_${Date.now()}`;
  await setDoc(doc(db, "reports", reportId), {
    id: reportId,
    reporter_id: uid,
    reported_id: targetUserId,
    reason,
    status: "open",
    reviewed_by: null,
    created_at: serverTimestamp(),
  });
}

export async function startChatWithProfile(
  targetProfile: MingleProfile
): Promise<MatchRecord> {
  const targetId = targetProfile.user_id;

  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const swiped = readLocalSet(LOCAL_SWIPES_KEY);
    swiped.add(targetId);
    writeLocalSet(LOCAL_SWIPES_KEY, swiped);

    const liked = readLocalSet(LOCAL_LIKED_IDS_KEY);
    liked.add(targetId);
    writeLocalSet(LOCAL_LIKED_IDS_KEY, liked);

    const match: MatchRecord = {
      id: `demo_student_${targetId}`,
      user_a: "demo_student",
      user_b: targetId,
      other_profile: targetProfile,
      created_at: new Date().toISOString(),
      status: "active",
    };
    saveLocalMatch(match);
    return match;
  }

  const uid = auth.currentUser.uid;
  const swipeId = `${uid}_${targetId}`;
  await setDoc(doc(db, "swipes", swipeId), {
    from_user: uid,
    to_user: targetId,
    type: "like",
    created_at: serverTimestamp(),
  });

  const sortedIds = [uid, targetId].sort();
  const matchId = `${sortedIds[0]}_${sortedIds[1]}`;
  const existingMatchesSnap = await getDocs(
    query(collection(db, "matches"), where("users", "array-contains", uid))
  );
  const alreadyExists = existingMatchesSnap.docs.some((d) => d.id === matchId);

  if (!alreadyExists) {
    await setDoc(doc(db, "matches", matchId), {
      id: matchId,
      user_a: sortedIds[0],
      user_b: sortedIds[1],
      users: sortedIds,
      status: "active",
      created_at: serverTimestamp(),
    });
  }

  const match: MatchRecord = {
    id: matchId,
    user_a: sortedIds[0],
    user_b: sortedIds[1],
    other_profile: targetProfile,
    created_at: new Date().toISOString(),
    status: "active",
  };
  saveLocalMatch(match);
  return match;
}

export async function fetchLikedProfiles(): Promise<MingleProfile[]> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const likedIds = Array.from(readLocalSet(LOCAL_LIKED_IDS_KEY));
    return likedIds
      .map((id) => DEMO_OAUSTECH_PROFILES.find((p) => p.user_id === id))
      .filter((p): p is MingleProfile => Boolean(p));
  }

  const uid = auth.currentUser.uid;
  const swipesSnap = await getDocs(
    query(collection(db, "swipes"), where("from_user", "==", uid))
  );

  const likedIds = swipesSnap.docs
    .filter((d) => d.data().type === "like")
    .sort((a, b) => {
      const aTime = a.data().created_at?.toMillis?.() ?? 0;
      const bTime = b.data().created_at?.toMillis?.() ?? 0;
      return bTime - aTime;
    })
    .map((d) => String(d.data().to_user || ""))
    .filter(Boolean);

  const results: MingleProfile[] = [];
  for (const targetId of likedIds) {
    try {
      const profileSnap = await getDoc(doc(db, "profiles", targetId));
      if (profileSnap.exists()) {
        results.push(profileSnap.data() as MingleProfile);
        continue;
      }
    } catch {
      // ignore individual read failures
    }
    const demo = DEMO_OAUSTECH_PROFILES.find((p) => p.user_id === targetId);
    if (demo) results.push(demo);
  }
  return results;
}

export function resetDemoSwipes(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LOCAL_SWIPES_KEY);
  window.localStorage.removeItem(LOCAL_LIKED_IDS_KEY);
}
