import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { setDemoSignedIn } from "@/lib/auth-service";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { uploadImageFile } from "@/lib/storage-service";
import { compressImageFile } from "@/lib/validation";
import type {
  GenderPreference,
  MingleProfile,
  ProfilePhoto,
  UserIntent,
} from "@/types/mingle";

const LOCAL_PROFILE_KEY = "mingle_demo_profile_v1";

export function notifyProfileChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("mingle-profile-changed"));
  }
}

export interface LocalPhotoDraft {
  id: string;
  previewUrl: string;
  file?: Blob;
  remoteUrl?: string;
}

export interface SaveProfileInput {
  display_name: string;
  age: number;
  gender: string;
  looking_for_gender: GenderPreference;
  campus_id: string;
  campus_name: string;
  faculty: string;
  department: string;
  level: string;
  bio: string;
  intent: UserIntent;
  interests: string[];
  photos: LocalPhotoDraft[];
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read photo file."));
    reader.readAsDataURL(file);
  });
}

export async function loadCurrentProfile(): Promise<MingleProfile | null> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(LOCAL_PROFILE_KEY);
      return raw ? (JSON.parse(raw) as MingleProfile) : null;
    } catch {
      return null;
    }
  }

  const snap = await getDoc(doc(db, "profiles", auth.currentUser.uid));
  if (!snap.exists()) return null;
  return snap.data() as MingleProfile;
}

export async function saveStudentProfile(
  input: SaveProfileInput
): Promise<{ profile: MingleProfile; demoMode: boolean }> {
  // Demo / local fallback when Firebase isn't configured or user isn't signed in yet
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    await new Promise((r) => setTimeout(r, 500));

    const resolvedPhotos: ProfilePhoto[] = [];
    for (let i = 0; i < input.photos.length; i++) {
      const item = input.photos[i];
      let url = item.remoteUrl ?? item.previewUrl;
      if (item.file) {
        const compressed = await compressImageFile(item.file, 900, 0.72);
        url = await fileToDataUrl(compressed);
      }
      resolvedPhotos.push({
        id: item.id,
        url,
        isPrimary: i === 0,
      });
    }

    const profile: MingleProfile = {
      user_id: "demo_student",
      display_name: input.display_name.trim(),
      age: input.age,
      gender: input.gender,
      looking_for_gender: input.looking_for_gender,
      campus_id: input.campus_id,
      campus_name: input.campus_name,
      department: input.department.trim(),
      level: input.level,
      bio: input.bio.trim(),
      intent: input.intent,
      interests: input.interests,
      photos: resolvedPhotos,
      privacy_settings: {
        paused: false,
        hidden_user_ids: [],
      },
      is_online: true,
    };

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
        setDemoSignedIn(`${profile.display_name.toLowerCase().replace(/\s+/g, ".")}@oaustech.edu.ng`);
        notifyProfileChanged();
      } catch {
        // Ignore storage quota errors in demo mode
      }
    }

    return { profile, demoMode: true };
  }

  const uid = auth.currentUser.uid;
  const uploadedPhotos: ProfilePhoto[] = [];

  for (let i = 0; i < input.photos.length; i++) {
    const item = input.photos[i];
    if (item.remoteUrl && !item.file) {
      uploadedPhotos.push({
        id: item.id,
        url: item.remoteUrl,
        isPrimary: i === 0,
      });
      continue;
    }

    if (item.file) {
      const compressed = await compressImageFile(item.file, 1080, 0.78);
      const downloadUrl = await uploadImageFile(compressed, {
        folder: "profiles",
        fileId: item.id,
      });
      uploadedPhotos.push({
        id: item.id,
        url: downloadUrl,
        isPrimary: i === 0,
      });
    }
  }

  const cleanDisplayName = input.display_name.trim().slice(0, 60) || "Student";
  const cleanAge = Math.max(
    18,
    Math.min(100, Math.floor(Number(input.age) || 18))
  );
  const cleanGender = input.gender.trim().slice(0, 40) || "other";
  const cleanLookingFor = (["woman", "man", "everyone"] as const).includes(
    input.looking_for_gender
  )
    ? input.looking_for_gender
    : "everyone";
  const cleanDepartment = input.department.trim().slice(0, 100) || "OAUSTECH";
  const cleanLevel = input.level.trim().slice(0, 40) || "100 Level";
  const cleanBio = input.bio.trim().slice(0, 1000);
  const cleanIntent = (["dating", "friends", "just_vibes"] as const).includes(
    input.intent
  )
    ? input.intent
    : "dating";
  const cleanInterests = input.interests.slice(0, 20);
  const cleanPhotos = uploadedPhotos.slice(0, 10);

  let privacySettings = {
    paused: false,
    hidden_user_ids: [] as string[],
  };
  try {
    const existingSnap = await getDoc(doc(db, "profiles", uid));
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as MingleProfile;
      if (existingData.privacy_settings) {
        privacySettings = {
          paused: Boolean(existingData.privacy_settings.paused),
          hidden_user_ids: Array.isArray(
            existingData.privacy_settings.hidden_user_ids
          )
            ? existingData.privacy_settings.hidden_user_ids.slice(0, 500)
            : [],
        };
      }
    }
  } catch {
    // Use default privacy settings if unreadable
  }

  const firestoreProfile = {
    user_id: uid,
    display_name: cleanDisplayName,
    age: cleanAge,
    gender: cleanGender,
    looking_for_gender: cleanLookingFor,
    campus_id: input.campus_id,
    campus_name: input.campus_name,
    department: cleanDepartment,
    level: cleanLevel,
    bio: cleanBio,
    intent: cleanIntent,
    interests: cleanInterests,
    photos: cleanPhotos,
    privacy_settings: privacySettings,
  };

  await setDoc(doc(db, "profiles", uid), {
    ...firestoreProfile,
    updated_at: serverTimestamp(),
  });

  try {
    await updateDoc(doc(db, "profiles", uid), {
      is_online: true,
      last_seen: serverTimestamp(),
    });
  } catch {
    // Presence fields require updated firestore.rules; keep profile save non-blocking
  }

  try {
    await updateDoc(doc(db, "users", uid), {
      display_name: cleanDisplayName,
      gender: cleanGender,
      looking_for_gender: input.looking_for_gender,
      department: cleanDepartment,
      level: cleanLevel,
      status: privacySettings.paused ? "paused" : "active",
    });
  } catch {
    // Keep profile save non-blocking if users/{uid} metadata update is restricted
  }

  const profile: MingleProfile = {
    ...firestoreProfile,
    faculty: input.faculty.trim(),
  };

  notifyProfileChanged();
  return { profile, demoMode: false };
}

export async function deleteStudentProfile(): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser || !db) {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LOCAL_PROFILE_KEY);
      notifyProfileChanged();
    }
    return;
  }

  const uid = auth.currentUser.uid;
  await deleteDoc(doc(db, "profiles", uid));
  await updateDoc(doc(db, "users", uid), {
    status: "onboarding",
  });
  notifyProfileChanged();
}
