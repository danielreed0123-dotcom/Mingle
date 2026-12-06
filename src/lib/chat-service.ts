import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { DEMO_OAUSTECH_PROFILES } from "@/lib/demo-students";
import { getLocalMatches, type MatchRecord } from "@/lib/discovery-service";
import {
  containsPhoneNumber,
  PHONE_RESTRICTION_MESSAGE,
} from "@/lib/validation";
import type { MingleProfile } from "@/types/mingle";

export interface ChatMessage {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at?: string | null;
}

const LOCAL_MATCHES_KEY = "mingle_demo_matches_v1";
const LOCAL_MESSAGES_PREFIX = "mingle_demo_messages_v1_";
const LOCAL_READ_PREFIX = "mingle_demo_read_v1_";

export function notifyMessagesChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("mingle-messages-changed"));
  }
}

export function markMatchMessagesRead(matchId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${LOCAL_READ_PREFIX}${matchId}`,
      new Date().toISOString()
    );
    notifyMessagesChanged();
  } catch {
    // ignore
  }
}

export async function checkHasUnreadMessages(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const { currentUserId, matches } = await fetchActiveMatches();
  if (matches.length === 0) return false;

  for (const match of matches) {
    const readIso = window.localStorage.getItem(`${LOCAL_READ_PREFIX}${match.id}`);
    const msgs = readLocalMessages(match.id, match.other_profile.user_id);
    const hasIncoming = msgs.some((m) => {
      if (m.sender_id === currentUserId) return false;
      if (!readIso) return true;
      return new Date(m.created_at).getTime() > new Date(readIso).getTime();
    });
    if (hasIncoming) return true;
  }
  return false;
}

function getDemoStarterMatches(): MatchRecord[] {
  const starterProfile = DEMO_OAUSTECH_PROFILES[0]; // Amaka
  if (!starterProfile) return [];
  return [
    {
      id: `demo_student_${starterProfile.user_id}`,
      user_a: "demo_student",
      user_b: starterProfile.user_id,
      other_profile: starterProfile,
      created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      status: "active",
    },
  ];
}

function readLocalMessages(matchId: string, otherUserId: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_MESSAGES_PREFIX}${matchId}`);
    if (raw) return JSON.parse(raw) as ChatMessage[];
  } catch {
    // ignore
  }

  // Friendly starter message for the initial demo match
  return [
    {
      id: `welcome_${matchId}`,
      match_id: matchId,
      sender_id: otherUserId,
      body: "Hey! Saw we're both at OAUSTECH — how's your week going?",
      created_at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      read_at: null,
    },
  ];
}

function writeLocalMessages(matchId: string, messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${LOCAL_MESSAGES_PREFIX}${matchId}`,
      JSON.stringify(messages)
    );
  } catch {
    // ignore
  }
}

export async function fetchActiveMatches(): Promise<{
  currentUserId: string;
  matches: MatchRecord[];
}> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const stored = getLocalMatches().filter((m) => m.status !== "unmatched");
    const matches = stored.length > 0 ? stored : getDemoStarterMatches();
    if (stored.length === 0 && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(matches));
      } catch {
        // ignore
      }
    }
    return { currentUserId: "demo_student", matches };
  }

  const uid = auth.currentUser.uid;
  const matchesSnap = await getDocs(
    query(
      collection(db, "matches"),
      where("users", "array-contains", uid),
      where("status", "==", "active")
    )
  );

  const records: MatchRecord[] = [];
  for (const matchDoc of matchesSnap.docs) {
    const data = matchDoc.data();
    const otherId = data.user_a === uid ? data.user_b : data.user_a;
    const profileSnap = await getDoc(doc(db, "profiles", otherId));
    const fallbackDemo = DEMO_OAUSTECH_PROFILES.find(
      (p) => p.user_id === otherId
    );
    const otherProfile = profileSnap.exists()
      ? (profileSnap.data() as MingleProfile)
      : fallbackDemo;

    if (!otherProfile) continue;

    records.push({
      id: matchDoc.id,
      user_a: data.user_a,
      user_b: data.user_b,
      other_profile: otherProfile,
      created_at:
        data.created_at?.toDate?.()?.toISOString?.() ??
        new Date().toISOString(),
      status: "active",
    });
  }

  return { currentUserId: uid, matches: records };
}

export function subscribeToMatchMessages(
  matchId: string,
  otherUserId: string,
  onUpdate: (messages: ChatMessage[]) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    onUpdate(readLocalMessages(matchId, otherUserId));
    return () => {};
  }

  const q = query(
    collection(db, "matches", matchId, "messages"),
    orderBy("created_at", "asc")
  );

  return onSnapshot(q, (snapshot) => {
    const list: ChatMessage[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        match_id: matchId,
        sender_id: String(data.sender_id),
        body: String(data.body),
        created_at:
          data.created_at?.toDate?.()?.toISOString?.() ??
          new Date().toISOString(),
        read_at: data.read_at ? String(data.read_at) : null,
      };
    });
    onUpdate(list);
  });
}

export async function sendChatMessage(
  matchId: string,
  otherUserId: string,
  body: string
): Promise<ChatMessage> {
  const trimmed = body.trim();
  if (!trimmed) {
    throw new Error("Message cannot be empty.");
  }
  if (containsPhoneNumber(trimmed)) {
    throw new Error(PHONE_RESTRICTION_MESSAGE);
  }

  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    const existing = readLocalMessages(matchId, otherUserId);
    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      match_id: matchId,
      sender_id: "demo_student",
      body: trimmed,
      created_at: new Date().toISOString(),
      read_at: null,
    };
    writeLocalMessages(matchId, [...existing, newMsg]);
    return newMsg;
  }

  const uid = auth.currentUser.uid;
  const ref = await addDoc(collection(db, "matches", matchId, "messages"), {
    match_id: matchId,
    sender_id: uid,
    body: trimmed,
    created_at: serverTimestamp(),
    read_at: null,
  });

  return {
    id: ref.id,
    match_id: matchId,
    sender_id: uid,
    body: trimmed,
    created_at: new Date().toISOString(),
    read_at: null,
  };
}

export async function unmatchUser(matchId: string): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    if (typeof window === "undefined") return;
    const stored = getLocalMatches();
    const updated = stored.filter((m) => m.id !== matchId);
    try {
      window.localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return;
  }

  await updateDoc(doc(db, "matches", matchId), {
    status: "unmatched",
    unmatched_at: serverTimestamp(),
  });
}
