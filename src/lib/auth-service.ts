import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  reload,
  type User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, isFirebaseConfigured, storage } from "@/lib/firebase";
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

export async function registerStudentAccount(
  payload: SignupPayload
): Promise<SignupResult> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  // Graceful preview mode when Firebase .env.local keys are not yet configured
  if (!isFirebaseConfigured || !auth || !db) {
    await new Promise((r) => setTimeout(r, 700));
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
    if (!storage) {
      throw new Error("Firebase Storage is not configured.");
    }
    const compressed = await compressImageFile(payload.studentIdFile);
    const idRef = ref(storage, `verifications/${firebaseUser.uid}/student-id.jpg`);
    await uploadBytes(idRef, compressed, { contentType: "image/jpeg" });
    studentIdUrl = await getDownloadURL(idRef);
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
