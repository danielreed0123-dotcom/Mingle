import type { MingleProfile } from "@/types/mingle";

/**
 * Sample verified OAUSTECH student profiles used when Firestore isn't populated yet
 * so the Discovery swipe feed, gender filters (Women / Men), and mutual match flow
 * can be tested immediately end-to-end.
 */
export const DEMO_OAUSTECH_PROFILES: MingleProfile[] = [
  {
    user_id: "oaustech_amaka",
    display_name: "Amaka",
    age: 20,
    gender: "woman",
    looking_for_gender: "man",
    campus_id: "oaustech",
    campus_name: "Olusegun Agagu University of Science and Technology",
    department: "Computer Science",
    level: "300L",
    bio: "Debugging Python by morning, hunting the best puff-puff by evening. Tell me your go-to Afrobeats album.",
    intent: "dating",
    interests: ["Afrobeats", "Tech & Coding", "Movies", "Cooking", "Fashion"],
    photos: [
      {
        id: "amaka_1",
        url: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=900&q=80",
        isPrimary: true,
      },
      {
        id: "amaka_2",
        url: "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=900&q=80",
        isPrimary: false,
      },
    ],
    privacy_settings: { paused: false, hidden_user_ids: [] },
  },
  {
    user_id: "oaustech_temi",
    display_name: "Temi",
    age: 19,
    gender: "woman",
    looking_for_gender: "man",
    campus_id: "oaustech",
    campus_name: "Olusegun Agagu University of Science and Technology",
    department: "Biochemistry",
    level: "200L",
    bio: "Lab coat in the afternoon, photography walks around Okitipupa at sunset. Looking for someone kind and funny.",
    intent: "dating",
    interests: ["Photography", "Music", "Faith", "Reading", "Travel"],
    photos: [
      {
        id: "temi_1",
        url: "https://images.unsplash.com/photo-1589156280159-27698a70f29e?auto=format&fit=crop&w=900&q=80",
        isPrimary: true,
      },
      {
        id: "temi_2",
        url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80",
        isPrimary: false,
      },
    ],
    privacy_settings: { paused: false, hidden_user_ids: [] },
  },
  {
    user_id: "oaustech_zainab",
    display_name: "Zainab",
    age: 21,
    gender: "woman",
    looking_for_gender: "everyone",
    campus_id: "oaustech",
    campus_name: "Olusegun Agagu University of Science and Technology",
    department: "Marine Science & Technology",
    level: "400L",
    bio: "Final year energy. Big on good playlists, spontaneous food runs, and people who actually reply to texts.",
    intent: "just_vibes",
    interests: ["Music", "Podcasts", "Dance", "Cooking", "Fitness"],
    photos: [
      {
        id: "zainab_1",
        url: "https://images.unsplash.com/photo-1523824921871-d6f1a15151f5?auto=format&fit=crop&w=900&q=80",
        isPrimary: true,
      },
      {
        id: "zainab_2",
        url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80",
        isPrimary: false,
      },
    ],
    privacy_settings: { paused: false, hidden_user_ids: [] },
  },
  {
    user_id: "oaustech_chidinma",
    display_name: "Chidinma",
    age: 22,
    gender: "woman",
    looking_for_gender: "man",
    campus_id: "oaustech",
    campus_name: "Olusegun Agagu University of Science and Technology",
    department: "Software Engineering",
    level: "400L",
    bio: "Building side projects and bingeing anime when NEPA behaves. Bonus points if you play FIFA or chess.",
    intent: "friends",
    interests: ["Anime", "Gaming", "Tech & Coding", "Movies", "Art & Design"],
    photos: [
      {
        id: "chidinma_1",
        url: "https://images.unsplash.com/photo-1507152832244-10d45c7eda57?auto=format&fit=crop&w=900&q=80",
        isPrimary: true,
      },
      {
        id: "chidinma_2",
        url: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=900&q=80",
        isPrimary: false,
      },
    ],
    privacy_settings: { paused: false, hidden_user_ids: [] },
  },
  {
    user_id: "oaustech_tobi",
    display_name: "Tobi",
    age: 22,
    gender: "man",
    looking_for_gender: "woman",
    campus_id: "oaustech",
    campus_name: "Olusegun Agagu University of Science and Technology",
    department: "Electrical & Electronics Engineering",
    level: "500L",
    bio: "Final year EEE trying to meet cool people outside my faculty. Football on weekends, suya after.",
    intent: "dating",
    interests: ["Football", "Afrobeats", "Fitness", "Movies", "Gaming"],
    photos: [
      {
        id: "tobi_1",
        url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=80",
        isPrimary: true,
      },
      {
        id: "tobi_2",
        url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80",
        isPrimary: false,
      },
    ],
    privacy_settings: { paused: false, hidden_user_ids: [] },
  },
  {
    user_id: "oaustech_seun",
    display_name: "Seun",
    age: 21,
    gender: "man",
    looking_for_gender: "woman",
    campus_id: "oaustech",
    campus_name: "Olusegun Agagu University of Science and Technology",
    department: "Computer Science",
    level: "300L",
    bio: "Always has headphones on. UI designer, basketball fan, and terrible at resisting late-night shawarma.",
    intent: "dating",
    interests: ["Art & Design", "Basketball", "Music", "Tech & Coding", "Fashion"],
    photos: [
      {
        id: "seun_1",
        url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80",
        isPrimary: true,
      },
      {
        id: "seun_2",
        url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=80",
        isPrimary: false,
      },
    ],
    privacy_settings: { paused: false, hidden_user_ids: [] },
  },
  {
    user_id: "oaustech_david",
    display_name: "David",
    age: 20,
    gender: "man",
    looking_for_gender: "woman",
    campus_id: "oaustech",
    campus_name: "Olusegun Agagu University of Science and Technology",
    department: "Civil Engineering",
    level: "200L",
    bio: "Gym, good conversations, and weekend road trips. Looking for someone genuine to vibe with on campus.",
    intent: "just_vibes",
    interests: ["Fitness", "Travel", "Faith", "Football", "Podcasts"],
    photos: [
      {
        id: "david_1",
        url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=900&q=80",
        isPrimary: true,
      },
      {
        id: "david_2",
        url: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=900&q=80",
        isPrimary: false,
      },
    ],
    privacy_settings: { paused: false, hidden_user_ids: [] },
  },
];

/** Demo users who have already liked the current user so mutual match can be tested */
export const DEMO_PRELIKED_USER_IDS = new Set([
  "oaustech_amaka",
  "oaustech_tobi",
  "oaustech_zainab",
]);
