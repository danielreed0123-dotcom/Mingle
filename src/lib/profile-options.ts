import type { GenderPreference, UserIntent } from "@/types/mingle";

export const OAUSTECH_DEPARTMENTS = [
  "Computer Science",
  "Software Engineering",
  "Information Technology",
  "Cyber Security",
  "Civil Engineering",
  "Mechanical Engineering",
  "Electrical & Electronics Engineering",
  "Marine Science & Technology",
  "Geophysics",
  "Geology",
  "Industrial Chemistry",
  "Biochemistry",
  "Microbiology",
  "Botany",
  "Zoology",
  "Mathematics",
  "Statistics",
  "Physics",
  "Food Science & Technology",
  "Fisheries & Aquaculture",
  "Agricultural Economics",
  "Crop, Soil & Pest Management",
  "Forestry & Wildlife Management",
  "Business Administration",
  "Accounting",
  "Entrepreneurship",
  "Other",
] as const;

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
