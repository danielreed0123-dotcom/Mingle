import type { GenderPreference, UserIntent } from "@/types/mingle";

export const OAUSTECH_FACULTIES: Record<string, readonly string[]> = {
  "School of Agriculture, Food and Natural Resources": [
    "Agricultural Economics and Extension",
    "Animal Production and Health",
    "Crops, Soil, and Pest Management",
    "Fisheries and Aquaculture Technology",
    "Food Science and Technology",
    "Forestry, Wildlife, and Environmental Management",
  ],
  "School of Basic Medical and Applied Health Sciences": [
    "Nursing Science (BNSc)",
    "Medical Laboratory Science (BSc)",
    "Public Health (BPH)",
  ],
  "School of Computing": [
    "Computer Science",
    "Communications Technology",
    "Computer Science and Information Technology",
    "B.Sc. Cyber Security",
  ],
  "School of Earth Sciences": ["Applied Geology", "Geophysics"],
  "School of Engineering and Engineering Technology": [
    "Civil Engineering",
    "Electrical / Electronics Engineering",
    "Mechanical Engineering",
    "Chemical Engineering",
    "Petroleum and Gas Engineering",
  ],
  "School of Management Sciences": [
    "Accounting",
    "Business Management",
    "Economics",
    "Entrepreneurship",
    "Project Management",
    "Public Administration",
  ],
  "School of Sciences": [
    "Biochemistry",
    "Botany",
    "Industrial Chemistry",
    "Mathematics",
    "Microbiology",
    "Physics",
    "Statistics",
    "Zoology",
    "B.Sc. Marine Science",
    "B.Sc. Meteorology",
  ],
};

export const FACULTY_NAMES = Object.keys(OAUSTECH_FACULTIES);

export function getDepartmentsForFaculty(faculty: string): readonly string[] {
  return OAUSTECH_FACULTIES[faculty] ?? [];
}

export function findFacultyByDepartment(department: string): string {
  for (const [faculty, departments] of Object.entries(OAUSTECH_FACULTIES)) {
    if (departments.includes(department)) {
      return faculty;
    }
  }
  return "";
}

export const ACADEMIC_LEVELS = [
  "100L",
  "200L",
  "300L",
  "400L",
  "500L",
  "Postgraduate",
] as const;

export const GENDER_OPTIONS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non_binary", label: "Non-binary" },
] as const;

export const LOOKING_FOR_GENDER_OPTIONS: {
  value: GenderPreference;
  label: string;
}[] = [
  { value: "woman", label: "Women" },
  { value: "man", label: "Men" },
  { value: "everyone", label: "Everyone" },
];

export const INTENT_OPTIONS: {
  value: UserIntent;
  label: string;
  description: string;
}[] = [
  {
    value: "dating",
    label: "Dating",
    description: "Looking for something romantic or a real relationship",
  },
  {
    value: "friends",
    label: "Friends",
    description: "Meet new people beyond my department or hostel",
  },
  {
    value: "just_vibes",
    label: "Just vibes",
    description: "Open to seeing where a good conversation leads",
  },
];

export const INTEREST_TAGS = [
  "Music",
  "Afrobeats",
  "Football",
  "Gaming",
  "Anime",
  "Faith",
  "Movies",
  "Tech & Coding",
  "Photography",
  "Fashion",
  "Fitness",
  "Cooking",
  "Reading",
  "Basketball",
  "Dance",
  "Art & Design",
  "Podcasts",
  "Travel",
] as const;

export const MIN_PHOTOS = 2;
export const MAX_PHOTOS = 6;
export const MAX_BIO_LENGTH = 240;
export const MIN_INTERESTS = 2;
export const MAX_INTERESTS = 8;
