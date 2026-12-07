export type VerificationMethod = "school_email" | "student_id";

export type VerificationStatus =
  | "pending_email"
  | "pending_admin_review"
  | "verified"
  | "rejected";

export type AccountStatus =
  | "onboarding"
  | "active"
  | "paused"
  | "suspended"
  | "banned";

export type UserIntent = "dating" | "friends" | "just_vibes";

export type GenderIdentity = "woman" | "man" | "non_binary";

export type GenderPreference = "woman" | "man" | "everyone";

export interface Campus {
  id: string;
  name: string;
  shortName: string;
  city: string;
  /** Allowed student email domains (lowercase, without @) */
  domains: string[];
  active: boolean;
}

export interface MingleUser {
  id: string;
  email: string;
  school_email_verified: boolean;
  verification_method: VerificationMethod;
  verification_status: VerificationStatus;
  student_id_url?: string | null;
  dob: string; // YYYY-MM-DD
  campus_id: string;
  campus_name: string;
  gender?: string;
  faculty?: string;
  department?: string;
  level?: string;
  status: AccountStatus;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  created_at?: unknown;
}

export interface VerificationQueueItem {
  user_id: string;
  email: string;
  campus_id: string;
  campus_name: string;
  student_id_url: string;
  dob: string;
  status: "pending" | "approved" | "rejected";
  submitted_at?: unknown;
  reviewed_by?: string | null;
}

export interface ProfilePhoto {
  id: string;
  url: string;
  isPrimary: boolean;
}

export interface MingleProfile {
  user_id: string;
  display_name: string;
  age: number;
  gender: GenderIdentity | string;
  looking_for_gender: GenderPreference;
  campus_id: string;
  campus_name: string;
  faculty?: string;
  department: string;
  level: string;
  bio: string;
  intent: UserIntent;
  interests: string[];
  photos: ProfilePhoto[];
  privacy_settings: {
    paused: boolean;
    hidden_user_ids: string[];
  };
  is_online?: boolean;
  last_seen?: unknown;
  updated_at?: unknown;
}
