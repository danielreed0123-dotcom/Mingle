"use client";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { fetchActiveMatches } from "@/lib/chat-service";
import { DEMO_OAUSTECH_PROFILES } from "@/lib/demo-students";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import type { MingleProfile } from "@/types/mingle";

export interface PlatformUpdate {
  id: string;
  title: string;
  summary: string;
  tag: "New" | "Fix" | "Safety";
  publishedAt: string;
}

export interface ActivityNotification {
  id: string;
  kind: "message" | "like";
  title: string;
  subtitle: string;
  avatarUrl: string | null;
  createdAt: string;
  href: string;
  unread: boolean;
}

const LOCAL_SEEN_UPDATES_KEY = "mingle_seen_platform_updates_v1";
const LOCAL_SEEN_ACTIVITY_KEY = "mingle_seen_activity_at_v1";
const LOCAL_READ_PREFIX = "mingle_match_read_v1_";
const LOCAL_MESSAGES_PREFIX = "mingle_messages_v1_";

export const PLATFORM_UPDATES: PlatformUpdate[] = [
  {
    id: "2026-12-06-notifications-avatar",
    title: "Notification Bell & Quick Avatar Edit",
    summary:
      "Check incoming likes, unread messages, and platform updates right from the navbar bell, and tap your avatar on your profile page to update your picture anytime.",
    tag: "New",
    publishedAt: "2026-12-06T12:40:00Z",
  },
  {
    id: "2026-12-06-photo-upload-fix",
    title: "Faster, Reliable Mobile Photo Uploads",
    summary:
      "Photos are now compressed and previewed immediately on selection so mobile uploads complete smoothly without network or preview errors.",
    tag: "Fix",
    publishedAt: "2026-12-06T11:30:00Z",
  },
  {
    id: "2026-12-06-live-presence",
    title: "Live Online Status & Profile Safeguards",
    summary:
      "See live online indicators on cards and chat headers, plus a confirmation dialog before deleting your profile.",
    tag: "Safety",
    publishedAt: "2026-12-06T10:15:00Z",
  },
];

function toIso(value: unknown): string {
  if (typeof value === "string") return value;
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function getSeenPlatformUpdateIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_SEEN_UPDATES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function markAllPlatformUpdatesSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LOCAL_SEEN_UPDATES_KEY,
      JSON.stringify(PLATFORM_UPDATES.map((u) => u.id))
    );
    window.dispatchEvent(new Event("mingle-notifications-changed"));
  } catch {
    // ignore
  }
}

export function getSeenActivityAt(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(LOCAL_SEEN_ACTIVITY_KEY);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

export function markActivityNotificationsSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_SEEN_ACTIVITY_KEY, String(Date.now()));
    window.dispatchEvent(new Event("mingle-notifications-changed"));
  } catch {
    // ignore
  }
}

export async function fetchActivityNotifications(): Promise<
  ActivityNotification[]
> {
  if (typeof window === "undefined") return [];

  const notifications: ActivityNotification[] = [];
  const seenActivityAt = getSeenActivityAt();

  try {
    const { currentUserId, matches } = await fetchActiveMatches();
    const matchedUserIds = new Set(matches.map((m) => m.other_profile.user_id));

    // 1. Check latest incoming message per active match
    for (const match of matches) {
      const readIso = window.localStorage.getItem(
        `${LOCAL_READ_PREFIX}${match.id}`
      );
      const readMs = readIso ? new Date(readIso).getTime() : 0;

      if (isFirebaseConfigured && auth?.currentUser && db) {
        try {
          const msgSnap = await getDocs(
            query(
              collection(db, "matches", match.id, "messages"),
              orderBy("created_at", "desc"),
              limit(5)
            )
          );
          const incomingDoc = msgSnap.docs.find(
            (d) => d.data().sender_id !== currentUserId
          );
          if (incomingDoc) {
            const data = incomingDoc.data();
            const createdAt = toIso(data.created_at);
            const createdMs = new Date(createdAt).getTime();
            const isUnread = createdMs > readMs && createdMs > seenActivityAt;
            notifications.push({
              id: `msg_${incomingDoc.id}`,
              kind: "message",
              title: `${match.other_profile.display_name} sent a message`,
              subtitle: String(data.body || "New message"),
              avatarUrl: match.other_profile.photos?.[0]?.url ?? null,
              createdAt,
              href: "/matches",
              unread: isUnread,
            });
          }
        } catch {
          // ignore individual match permission/network errors
        }
      } else {
        try {
          const raw = window.localStorage.getItem(
            `${LOCAL_MESSAGES_PREFIX}${match.id}`
          );
          const msgs = raw
            ? (JSON.parse(raw) as Array<{
                id: string;
                sender_id: string;
                body: string;
                created_at: string;
              }>)
            : [];
          const incoming = [...msgs]
            .reverse()
            .find((m) => m.sender_id !== currentUserId);
          if (incoming) {
            const createdMs = new Date(incoming.created_at).getTime();
            const isUnread = createdMs > readMs && createdMs > seenActivityAt;
            notifications.push({
              id: `msg_${incoming.id}`,
              kind: "message",
              title: `${match.other_profile.display_name} sent a message`,
              subtitle: incoming.body,
              avatarUrl: match.other_profile.photos?.[0]?.url ?? null,
              createdAt: incoming.created_at,
              href: "/matches",
              unread: isUnread,
            });
          }
        } catch {
          // ignore
        }
      }
    }

    // 2. Check incoming profile likes (swipes where to_user == current user)
    if (isFirebaseConfigured && auth?.currentUser && db) {
      const uid = auth.currentUser.uid;
      try {
        const likesSnap = await getDocs(
          query(collection(db, "swipes"), where("to_user", "==", uid))
        );

        const likeDocs = likesSnap.docs
          .filter((d) => d.data().type === "like")
          .sort((a, b) => {
            const aTime = new Date(toIso(a.data().created_at)).getTime();
            const bTime = new Date(toIso(b.data().created_at)).getTime();
            return bTime - aTime;
          })
          .slice(0, 12);

        for (const likeDoc of likeDocs) {
          const data = likeDoc.data();
          const fromUserId = String(data.from_user || "");
          if (!fromUserId) continue;

          let senderProfile: MingleProfile | undefined =
            DEMO_OAUSTECH_PROFILES.find((p) => p.user_id === fromUserId);

          if (!senderProfile) {
            try {
              const pSnap = await getDoc(doc(db, "profiles", fromUserId));
              if (pSnap.exists()) {
                senderProfile = pSnap.data() as MingleProfile;
              }
            } catch {
              // ignore
            }
          }

          const createdAt = toIso(data.created_at);
          const createdMs = new Date(createdAt).getTime();
          const isMatched = matchedUserIds.has(fromUserId);

          notifications.push({
            id: `like_${likeDoc.id}`,
            kind: "like",
            title: senderProfile
              ? `${senderProfile.display_name} liked your profile`
              : "Someone liked your profile",
            subtitle: isMatched
              ? "It's a match! Tap to chat."
              : "Swipe right on Discover to match back.",
            avatarUrl: senderProfile?.photos?.[0]?.url ?? null,
            createdAt,
            href: isMatched ? "/matches" : "/",
            unread: createdMs > seenActivityAt,
          });
        }
      } catch {
        // ignore if unauthenticated or offline
      }
    }
  } catch {
    // ignore
  }

  return notifications.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
