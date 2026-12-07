import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type Unsubscribe,
  type User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import { uploadImageFile } from "@/lib/storage-service";
import { compressImageFile } from "@/lib/validation";
import type { Campus, VerificationMethod } from "@/types/mingle";

export interface SignupPayload {
  email: string;
  password: string;
  dob: string;
  campus: Campus;
  faculty: string;
  department: string;
  verificationMethod: VerificationMethod;
  studentIdFile?: File | null;
}

export interface SignupResult {
  uid: string;
  email: string;
  verificationMethod: VerificationMethod;
  verificationEmailSent?: boolean;
  demoMode: boolean;
}

export function mapFirebaseError(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = String((error as { code: string }).code);
    switch (code) {
      case "auth/email-already-in-use":
        return "An account with this email already exists. Try signing in instead.";
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Incorrect email or password. Double-check your details or tap Forgot password.";
      case "auth/user-disabled":
        return "This account has been disabled. Contact campus support.";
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
      onChange({ isSignedIn: Boolean(user), email: user?.email ?? null });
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
  if (isFirebaseConfigured && auth?.currentUser && db) {
    try {
      await updateDoc(doc(db, "profiles", auth.currentUser.uid), {
        is_online: false,
        last_seen: serverTimestamp(),
      });
    } catch {
      // Ignore if profile doc does not exist
    }
  }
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
    throw new Error(
      "Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* environment variables."
    );
  }

  const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  return {
    uid: cred.user.uid,
    email: cred.user.email ?? normalizedEmail,
    demoMode: false,
  };
}

export async function sendStudentPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      "Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* environment variables."
    );
  }
  await sendPasswordResetEmail(auth, normalizedEmail);
}

export async function registerStudentAccount(
  payload: SignupPayload
): Promise<SignupResult> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error(
      "Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* environment variables."
    );
  }

  const credential = await createUserWithEmailAndPassword(
    auth,
    normalizedEmail,
    payload.password
  );
  const firebaseUser = credential.user;

  try {
    let studentIdUrl: string | null = null;

    if (payload.verificationMethod === "student_id" && payload.studentIdFile) {
      const compressed = await compressImageFile(payload.studentIdFile);
      studentIdUrl = await uploadImageFile(compressed, {
        folder: "verifications",
        fileId: "student-id",
      });
    }

    const verificationStatus =
      payload.verificationMethod === "school_email"
        ? "pending_email"
        : "pending_admin_review";

    const cleanDepartment = payload.department?.trim().slice(0, 100);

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
      ...(cleanDepartment ? { department: cleanDepartment } : {}),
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

    let verificationEmailSent = false;
    if (payload.verificationMethod === "school_email") {
      try {
        await sendEmailVerification(firebaseUser);
        verificationEmailSent = true;
      } catch {
        // Email verification is optional; do not fail or roll back account creation
        verificationEmailSent = false;
      }
    }

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          "mingle_demo_signup_academic_v1",
          JSON.stringify({
            faculty: payload.faculty,
            department: payload.department,
          })
        );
      } catch {
        // ignore
      }
    }

    return {
      uid: firebaseUser.uid,
      email: normalizedEmail,
      verificationMethod: payload.verificationMethod,
      verificationEmailSent,
      demoMode: false,
    };
  } catch (err) {
    // Roll back the Auth user if upload or Firestore write fails so they aren't stuck with email-already-in-use
    try {
      await firebaseUser.delete();
    } catch {
      // Ignore rollback failure
    }
    throw err;
  }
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
    // Force-refresh the ID token so request.auth.token.email_verified is true in Firestore rules
    await auth.currentUser.getIdToken(true);
    await updateDoc(doc(db, "users", auth.currentUser.uid), {
      school_email_verified: true,
      verification_status: "verified",
    });
  }

  return { verified, user: auth.currentUser };
}
