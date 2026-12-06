import { deleteUser, onAuthStateChanged } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { setDemoSignedIn } from "@/lib/auth-service";
import { DEMO_OAUSTECH_PROFILES } from "@/lib/demo-students";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { loadCurrentProfile } from "@/lib/profile-service";
import type { MingleProfile } from "@/types/mingle";

const LOCAL_PROFILE_KEY = "mingle_demo_profile_v1";
const LOCAL_BLOCKS_KEY = "mingle_demo_blocks_v1";
const LOCAL_SWIPES_KEY = "mingle_demo_swipes_v1";
const LOCAL_MATCHES_KEY = "mingle_demo_matches_v1";
const LOCAL_PRIVACY_KEY = "mingle_demo_privacy_v1";

export interface PrivacySettings {
  paused: boolean;
  hidden_user_ids: string[];
}

function readLocalPrivacy(): PrivacySettings {
  if (typeof window === "undefined") {
    return { paused: false, hidden_user_ids: [] };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_PRIVACY_KEY);
    if (raw) return JSON.parse(raw) as PrivacySettings;
  } catch {
    // ignore
  }
  return { paused: false, hidden_user_ids: [] };
}

function writeLocalPrivacy(settings: PrivacySettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_PRIVACY_KEY, JSON.stringify(settings));
    const profileRaw = window.localStorage.getItem(LOCAL_PROFILE_KEY);
    if (profileRaw) {
      const profile = JSON.parse(profileRaw) as MingleProfile;
      profile.privacy_settings = settings;
      window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
    }
  } catch {
    // ignore
  }
}

export async function loadPrivacySettings(): Promise<PrivacySettings> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const profile = await loadCurrentProfile();
    if (profile?.privacy_settings) return profile.privacy_settings;
    return readLocalPrivacy();
  }

  const snap = await getDoc(doc(db, "profiles", auth.currentUser.uid));
  if (snap.exists()) {
    const data = snap.data() as MingleProfile;
    if (data.privacy_settings) return data.privacy_settings;
  }
  return { paused: false, hidden_user_ids: [] };
}

export async function savePrivacySettings(
  settings: PrivacySettings
): Promise<void> {
  writeLocalPrivacy(settings);

  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    return;
  }

  const uid = auth.currentUser.uid;
  await setDoc(
    doc(db, "profiles", uid),
    {
      privacy_settings: settings,
      updated_at: serverTimestamp(),
    },
    { merge: true }
  );

  await updateDoc(doc(db, "users", uid), {
    status: settings.paused ? "paused" : "active",
  });
}

export async function loadCampusDirectory(
  campusId: string
): Promise<MingleProfile[]> {
  if (!isFirebaseConfigured || !db) {
    return DEMO_OAUSTECH_PROFILES;
  }
  if (!auth?.currentUser) {
    return [];
  }

  const uid = auth.currentUser.uid;
  const snap = await getDocs(
    query(collection(db, "profiles"), where("campus_id", "==", campusId))
  );
  return snap.docs
    .map((d) => d.data() as MingleProfile)
    .filter((p) => p.user_id !== uid)
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
}

export function subscribeToCampusDirectory(
  campusId: string,
  onUpdate: (profiles: MingleProfile[]) => void
): () => void {
  if (!isFirebaseConfigured || !auth || !db) {
    onUpdate(DEMO_OAUSTECH_PROFILES);
    return () => {};
  }

  const firestore = db;
  let unsubSnapshot: (() => void) | null = null;

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    if (unsubSnapshot) {
      unsubSnapshot();
      unsubSnapshot = null;
    }

    if (!user) {
      onUpdate([]);
      return;
    }

    const q = query(
      collection(firestore, "profiles"),
      where("campus_id", "==", campusId)
    );

    unsubSnapshot = onSnapshot(
      q,
      (snap) => {
        const real = snap.docs
          .map((d) => d.data() as MingleProfile)
          .filter((p) => p.user_id !== user.uid)
          .sort((a, b) => a.display_name.localeCompare(b.display_name));
        onUpdate(real);
      },
      () => {
        // Keep current list on transient listener errors
      }
    );
  });

  return () => {
    unsubAuth();
    if (unsubSnapshot) unsubSnapshot();
  };
}

export async function loadBlockedUsers(): Promise<MingleProfile[]> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(LOCAL_BLOCKS_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      return DEMO_OAUSTECH_PROFILES.filter((p) => ids.includes(p.user_id));
    } catch {
      return [];
    }
  }

  const uid = auth.currentUser.uid;
  const blocksSnap = await getDocs(
    query(collection(db, "blocks"), where("blocker_id", "==", uid))
  );
  const blockedIds = blocksSnap.docs.map((d) => String(d.data().blocked_id));
  if (blockedIds.length === 0) return [];

  const results: MingleProfile[] = [];
  for (const id of blockedIds) {
    const profileSnap = await getDoc(doc(db, "profiles", id));
    if (profileSnap.exists()) {
      results.push(profileSnap.data() as MingleProfile);
    } else {
      const demo = DEMO_OAUSTECH_PROFILES.find((p) => p.user_id === id);
      if (demo) results.push(demo);
    }
  }
  return results;
}

export async function unblockUser(targetUserId: string): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(LOCAL_BLOCKS_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      const next = ids.filter((id) => id !== targetUserId);
      window.localStorage.setItem(LOCAL_BLOCKS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return;
  }

  const uid = auth.currentUser.uid;
  await deleteDoc(doc(db, "blocks", `${uid}_${targetUserId}`));
}

export async function deleteAccountAndAllData(): Promise<void> {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_PROFILE_KEY);
    window.localStorage.removeItem(LOCAL_BLOCKS_KEY);
    window.localStorage.removeItem(LOCAL_SWIPES_KEY);
    window.localStorage.removeItem(LOCAL_MATCHES_KEY);
    window.localStorage.removeItem(LOCAL_PRIVACY_KEY);
    setDemoSignedIn(null);
  }

  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    return;
  }

  const user = auth.currentUser;
  const uid = user.uid;

  await Promise.allSettled([
    deleteDoc(doc(db, "profiles", uid)),
    deleteDoc(doc(db, "users", uid)),
    deleteDoc(doc(db, "verification_queue", uid)),
  ]);

  try {
    await deleteUser(user);
  } catch {
    // If Firebase requires recent login, signOut still clears active session
  }
}
