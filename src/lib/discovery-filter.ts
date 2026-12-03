import type { GenderPreference, MingleProfile } from "@/types/mingle";

export interface DiscoveryFilterOptions {
  currentUserId: string;
  campusId: string;
  lookingForGender: GenderPreference;
  minAge?: number;
  maxAge?: number;
  swipedUserIds?: Set<string>;
  blockedUserIds?: Set<string>;
}

/**
 * Filters candidate profiles for the campus Discovery feed:
 * - Same campus only
 * - Matches the user's "Looking for" gender preference (e.g. Man looking for Women sees Women; Woman looking for Men sees Men)
 * - Respects age range, paused/hidden privacy controls, and excludes already-swiped or blocked users
 */
export function filterDiscoveryProfiles(
  candidates: MingleProfile[],
  options: DiscoveryFilterOptions
): MingleProfile[] {
  const {
    currentUserId,
    campusId,
    lookingForGender,
    minAge = 18,
    maxAge = 35,
    swipedUserIds = new Set<string>(),
    blockedUserIds = new Set<string>(),
  } = options;

  return candidates.filter((candidate) => {
    if (candidate.user_id === currentUserId) return false;
    if (candidate.campus_id !== campusId) return false;
    if (candidate.privacy_settings?.paused) return false;
    if (candidate.privacy_settings?.hidden_user_ids?.includes(currentUserId)) {
      return false;
    }
    if (swipedUserIds.has(candidate.user_id)) return false;
    if (blockedUserIds.has(candidate.user_id)) return false;
    if (candidate.age < minAge || candidate.age > maxAge) return false;

    if (lookingForGender !== "everyone") {
      if (candidate.gender !== lookingForGender) return false;
    }

    return true;
  });
}
