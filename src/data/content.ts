export interface LeaderboardUser {
  rank: number;
  username: string;
  badge: string;
  gym: string;
  state: string;
  rating: number;
  winStreak: number;
  totalReps: number;
  avatarColor: string;
}

export interface FeatureCardLine {
  label: string;
  detail: string;
}

export interface FeatureCardSpec {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  lines: [FeatureCardLine, FeatureCardLine];
}

export const FEATURE_CARDS: FeatureCardSpec[] = [
  {
    id: 'tracker',
    number: '01',
    title: 'Streak Tracker',
    subtitle: 'Personal push-up log',
    lines: [
      {
        label: 'Verified reps',
        detail: 'Tracks 90° depth, cadence, and daily goals.',
      },
      {
        label: 'Streak shields',
        detail: 'Protects unbroken streaks across milestone weeks.',
      },
    ],
  },
  {
    id: 'duels',
    number: '02',
    title: '1v1 Live Duels',
    subtitle: 'Head-to-head combat',
    lines: [
      {
        label: '120s split-screen',
        detail: 'Live rep counters with on-device form checks.',
      },
      {
        label: 'State & national climb',
        detail: 'Every ranked win pushes your regional standing.',
      },
    ],
  },
  {
    id: 'avatar',
    number: '03',
    title: 'Avatar Locker',
    subtitle: 'Posture, muscle & skins',
    lines: [
      {
        label: 'Stance & physique',
        detail: 'Evolve posture and muscle definition with reps.',
      },
      {
        label: 'Outfits & gear',
        detail: 'Unlock custom skins, wraps, and lobby frames.',
      },
    ],
  },
  {
    id: 'game-ui',
    number: '04',
    title: 'Cheer HUD',
    subtitle: 'Game-like interface',
    lines: [
      {
        label: 'Arcade lobby',
        detail: 'Coins, diamonds, streak flame, and room cards.',
      },
      {
        label: 'Avatar cheer-ups',
        detail: 'Reactive hype callouts on combos and wins.',
      },
    ],
  },
  {
    id: 'rankings',
    number: '05',
    title: 'Rankings',
    subtitle: 'Tiers & leaderboards',
    lines: [
      {
        label: 'Six divisions',
        detail: 'Progress from Bronze up to Grandmaster.',
      },
      {
        label: 'Regional boards',
        detail: 'Gym, state, and national standings updated live.',
      },
    ],
  },
];

export const MOCK_LEADERBOARD: LeaderboardUser[] = [
  {
    rank: 1,
    username: "TITAN_REAPER",
    badge: "GRANDMASTER",
    gym: "Gold's Gym Indiranagar",
    state: "Karnataka",
    rating: 3420,
    winStreak: 47,
    totalReps: 18450,
    avatarColor: "#FF5500"
  },
  {
    rank: 2,
    username: "IRON_PULSE_99",
    badge: "GRANDMASTER",
    gym: "Cult.Fit HSR Layout",
    state: "Karnataka",
    rating: 3310,
    winStreak: 32,
    totalReps: 16920,
    avatarColor: "#FFAA00"
  },
  {
    rank: 3,
    username: "VORTEX_CHEST",
    badge: "MASTER",
    gym: "Talwalkars Bandra",
    state: "Maharashtra",
    rating: 3190,
    winStreak: 24,
    totalReps: 15300,
    avatarColor: "#FF9661"
  },
  {
    rank: 4,
    username: "KINETIC_BOY",
    badge: "MASTER",
    gym: "Anytime Fitness CP",
    state: "Delhi NCR",
    rating: 3040,
    winStreak: 18,
    totalReps: 14120,
    avatarColor: "#8A93D6"
  },
  {
    rank: 5,
    username: "DELHI_BEAST",
    badge: "DIAMOND",
    gym: "IIT Delhi Gym Club",
    state: "Delhi",
    rating: 2980,
    winStreak: 15,
    totalReps: 13400,
    avatarColor: "#5E68B8"
  },
  {
    rank: 6,
    username: "HYD_REP_KING",
    badge: "DIAMOND",
    gym: "Iron Paradise Jubilee Hills",
    state: "Telangana",
    rating: 2890,
    winStreak: 11,
    totalReps: 12850,
    avatarColor: "#B4B9D6"
  }
];

export const RANK_TIERS = [
  { name: "BRONZE", points: "0 - 999 RP", color: "#A86643", winPoints: "+35 RP", lossPoints: "-10 RP" },
  { name: "SILVER", points: "1,000 - 1,799 RP", color: "#B4B9D6", winPoints: "+30 RP", lossPoints: "-15 RP" },
  { name: "GOLD", points: "1,800 - 2,399 RP", color: "#FFAA00", winPoints: "+28 RP", lossPoints: "-20 RP" },
  { name: "PLATINUM", points: "2,400 - 2,899 RP", color: "#8A93D6", winPoints: "+24 RP", lossPoints: "-22 RP" },
  { name: "DIAMOND", points: "2,900 - 3,299 RP", color: "#5E68B8", winPoints: "+20 RP", lossPoints: "-24 RP" },
  { name: "GRANDMASTER", points: "3,300+ RP", color: "#FF5500", winPoints: "+16 RP", lossPoints: "-26 RP" }
];

export const APP_SPECS_P0 = [
  {
    id: "C1",
    tag: "AUTH & DATA",
    title: "GMAIL / META SSO & SECURE PROFILE",
    description: "Instant onboarding. Stores age, gender, username, custom slogan, exercise history, and gym affiliation with encrypted UID.",
    bg: "bg-[#8A93D6]"
  },
  {
    id: "C2",
    tag: "LOBBY SHELL",
    title: "FREE FIRE STYLE LOBBY",
    description: "Hero avatar center-stage with custom backgrounds. Live counter of coins, diamonds, streak counters, and ranked mode matchmaking.",
    bg: "bg-[#FFAA00]"
  },
  {
    id: "C3",
    tag: "MATCH ENGINE",
    title: "SKILL-BASED MATCHMAKING",
    description: "Pairs players within tight rank windows. Real-time badge display, 2-minute hard timer, and immediate post-match RP adjustments.",
    bg: "bg-[#FF5500]"
  },
  {
    id: "C4",
    tag: "BATTLE SCREEN",
    title: "SPLIT-SCREEN 120S COMBAT",
    description: "Synchronized dual-player HUD. Real-time depth meter, rep verification markers, latency ping meters, and live cheat flagging.",
    bg: "bg-[#FF9661]"
  },
  {
    id: "C5",
    tag: "ANTI-CHEAT",
    title: "AI POSE JUDGE & SAG DETECTOR",
    description: "Tracks 33 skeletal body keypoints. Identifies shirt sagging, half reps (<90° elbow bend), arched spines, and fake motion loops.",
    bg: "bg-[#FFAA00]"
  },
  {
    id: "C6",
    tag: "RESULT LOOP",
    title: "VICTORY EMOTES & STREAKS",
    description: "Dramatic winning animations, sound effects, dynamic rank up/down bars, and Instagram story highlight exports.",
    bg: "bg-[#5E68B8]"
  }
];

export const VIP_PERKS = [
  { label: "BI-WEEKLY 250-SLOT TOURNAMENT ACCESS", highlight: true },
  { label: "EXCLUSIVE VIP GOLD PROFILE BADGE & NEON FRAME", highlight: false },
  { label: "5X ROOM CARDS FOR PRIVATE DUELS & WAGERS", highlight: true },
  { label: "CUSTOM VICTORY CELEBRATION EMOTES & SOUND PACK", highlight: false },
  { label: "PRIORITY ANTI-CHEAT REPORT QUEUE FOR QUICK BANS", highlight: true },
  { label: "DETAILED PER-MATCH DEPTH & TEMPO BIOMETRIC ANALYSIS", highlight: false }
];

export const FAQS = [
  {
    q: "HOW DOES THE AI JUDGE DETERMINE A VALID REP?",
    a: "Repknock uses on-device computer vision to evaluate biomechanical milestones: full arm lockout at the apex, a chest drop breaking parallel (elbow flexion beyond 90 degrees), and a rigid torso plane to eliminate hip sagging or bouncing."
  },
  {
    q: "CAN CHEATERS FOOL THE SYSTEM WITH BAGGY SHIRTS OR FAKE VIDEOS?",
    a: "No. The neural vision model cross-references shoulder, elbow, hip, and ankle angles simultaneously. Sagging fabric does not trigger valid chest inflection. Frame-jitter and synthetic video loop detection immediately quarantine suspect runs to the moderation queue."
  },
  {
    q: "WHAT HAPPENS IF PLAYERS TIE AT THE 2-MINUTE MARK?",
    a: "If both fighters complete the identical number of valid reps, the tie-breaker is determined by Average Rep Cadence and Form Execution Score (minimal rejected half-reps)."
  },
  {
    q: "IS MY VIDEO UPLOADED OR RECORDED ON SERVERS?",
    a: "Standard matches run pose landmark inference locally on your device without storing raw camera footage. Only flagged anti-cheat incidents or tournament finals generate temporary encrypted telemetry for review."
  },
  {
    q: "WHAT ARE THE BI-WEEKLY SUNDAY TOURNAMENTS?",
    a: "Every second Sunday, 250 registered VIP competitors enter an automated Swiss-system bracket. Rounds are 120 seconds each. Final winners claim in-game diamonds, official apparel drops, and sponsored gym memberships."
  }
];
