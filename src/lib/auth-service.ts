import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type Unsubscribe,
  type User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { uploadFileToR2 } from "@/lib/storage-service";
import { compressImageFile } from "@/lib/validation";
import type { Campus, VerificationMethod } from "@/types/mingle";

export interface SignupPayload {
  email: string;
  password: string;
  dob: string;
  campus: Campus;
  verificationMethod: VerificationMethod;
  studentIdFile?: File | null;
}

export interface SignupResult {
  uid: string;
  email: string;
  verificationMethod: VerificationMethod;
  demoMode: boolean;
}

export function mapFirebaseError(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = String((error as { code: string }).code);
    switch (code) {
      case "auth/email-already-in-use":
        return "An account with this email already exists. Try signing in instead.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/weak-password":
        return "Your password is too weak. Use at least 8 characters with letters and numbers.";
      case "auth/network-request-failed":
        return "Network error. Check your campus connection and try again.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a minute before trying again.";
      default:
        return `Something went wrong (${code}). Please try again.`;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

const DEMO_AUTH_KEY = "mingle_demo_signed_in_v1";

export function notifyAuthChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("mingle-auth-changed"));
  }
}

export function setDemoSignedIn(email: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (email) {
      window.localStorage.setItem(DEMO_AUTH_KEY, email);
    } else {
      window.localStorage.removeItem(DEMO_AUTH_KEY);
    }
    notifyAuthChanged();
  } catch {
    // ignore
  }
}

export function getDemoSignedInEmail(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(DEMO_AUTH_KEY);
  } catch {
    return null;
  }
}

export function subscribeToAuthSession(
  onChange: (session: { isSignedIn: boolean; email: string | null }) => void
): Unsubscribe {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        onChange({ isSignedIn: true, email: user.email });
      } else {
        const demoEmail = getDemoSignedInEmail();
        onChange({ isSignedIn: Boolean(demoEmail), email: demoEmail });
      }
    });
  }

  const emitDemo = () => {
    const demoEmail = getDemoSignedInEmail();
    onChange({ isSignedIn: Boolean(demoEmail), email: demoEmail });
  };
  emitDemo();

  if (typeof window !== "undefined") {
    window.addEventListener("mingle-auth-changed", emitDemo);
    window.addEventListener("storage", emitDemo);
    return () => {
      window.removeEventListener("mingle-auth-changed", emitDemo);
      window.removeEventListener("storage", emitDemo);
    };
  }
  return () => {};
}

export async function signOutStudent(): Promise<void> {
  setDemoSignedIn(null);
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  }
}

export async function signInStudentAccount(
  email: string,
  password: string
): Promise<{ uid: string; email: string; demoMode: boolean }> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isFirebaseConfigured || !auth) {
    await new Promise((r) => setTimeout(r, 500));
    setDemoSignedIn(normalizedEmail);
    return {
      uid: `demo_${Date.now()}`,
      email: normalizedEmail,
      demoMode: true,
    };
  }

  const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  return {
    uid: cred.user.uid,
    email: cred.user.email ?? normalizedEmail,
    demoMode: false,
  };
}

export async function registerStudentAccount(
  payload: SignupPayload
): Promise<SignupResult> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  // Graceful preview mode when Firebase .env.local keys are not yet configured
  if (!isFirebaseConfigured || !auth || !db) {
    await new Promise((r) => setTimeout(r, 700));
    setDemoSignedIn(normalizedEmail);
    return {
      uid: `demo_${Date.now()}`,
      email: normalizedEmail,
      verificationMethod: payload.verificationMethod,
      demoMode: true,
    };
  }

  const credential = await createUserWithEmailAndPassword(
    auth,
    normalizedEmail,
    payload.password
  );
  const firebaseUser = credential.user;

  let studentIdUrl: string | null = null;

  if (payload.verificationMethod === "student_id" && payload.studentIdFile) {
    const compressed = await compressImageFile(payload.studentIdFile);
    studentIdUrl = await uploadFileToR2(compressed, {
      folder: "verifications",
      fileId: "student-id",
    });
  } else if (payload.verificationMethod === "school_email") {
    await sendEmailVerification(firebaseUser);
  }

  const verificationStatus =
    payload.verificationMethod === "school_email"
      ? "pending_email"
      : "pending_admin_review";

  await setDoc(doc(db, "users", firebaseUser.uid), {
    id: firebaseUser.uid,
    email: normalizedEmail,
    school_email_verified: false,
    verification_method: payload.verificationMethod,
    verification_status: verificationStatus,
    student_id_url: studentIdUrl,
    dob: payload.dob,
    campus_id: payload.campus.id,
    campus_name: payload.campus.name,
    status: "onboarding",
    terms_accepted: true,
    privacy_accepted: true,
    terms_accepted_at: serverTimestamp(),
    privacy_accepted_at: serverTimestamp(),
    created_at: serverTimestamp(),
  });

  if (payload.verificationMethod === "student_id" && studentIdUrl) {
    await setDoc(doc(db, "verification_queue", firebaseUser.uid), {
      user_id: firebaseUser.uid,
      email: normalizedEmail,
      campus_id: payload.campus.id,
      campus_name: payload.campus.name,
      student_id_url: studentIdUrl,
      dob: payload.dob,
      status: "pending",
      submitted_at: serverTimestamp(),
      reviewed_by: null,
    });
  }

  return {
    uid: firebaseUser.uid,
    email: normalizedEmail,
    verificationMethod: payload.verificationMethod,
    demoMode: false,
  };
}

export async function resendVerificationEmail(): Promise<void> {
  if (!isFirebaseConfigured || !auth?.currentUser) return;
  await sendEmailVerification(auth.currentUser);
}

export async function checkEmailVerificationStatus(): Promise<{
  verified: boolean;
  user: User | null;
}> {
  if (!isFirebaseConfigured || !auth?.currentUser) {
    return { verified: false, user: null };
  }
  await reload(auth.currentUser);
  const verified = auth.currentUser.emailVerified;

  if (verified && db) {
    await updateDoc(doc(db, "users", auth.currentUser.uid), {
      school_email_verified: true,
      verification_status: "verified",
    });
  }

  return { verified, user: auth.currentUser };
}
