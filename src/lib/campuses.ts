import type { Campus } from "@/types/mingle";

/**
 * Multi-campus data model ready from Day 1 (PRD Section 1.1 & Phase 4).
 * Only the launch campus is active initially; others show as coming soon.
 */
export const CAMPUSES: Campus[] = [
  {
    id: "oaustech",
    name: "Olusegun Agagu University of Science and Technology",
    shortName: "OAUSTECH",
    city: "Okitipupa",
    domains: ["oaustech.edu.ng"],
    active: true,
  },
];

export function getCampusById(campusId: string): Campus | undefined {
  return CAMPUSES.find((c) => c.id === campusId);
}

export function getActiveCampuses(): Campus[] {
  return CAMPUSES.filter((c) => c.active);
}
