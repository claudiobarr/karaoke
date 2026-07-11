export interface TimedLyric {
  time: number; // in seconds
  text: string;
  textPt?: string; // Portuguese translation / subtitle
  duration: number; // in seconds
}

export interface PitchPoint {
  time: number; // in seconds
  pitch: number; // midi note or frequency (e.g. 60 for middle C)
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  genre: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  duration: number; // in seconds
  bpm: number;
  coverUrl: string;
  youtubeId?: string;
  timedLyrics: TimedLyric[];
  pitchGuide: PitchPoint[];
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  score: number;
  combo: number;
  accuracy: number;
  songId: string;
  songTitle: string;
  tier: string;
  level: number;
  avatarUrl: string;
  timestamp: string;
  isPlayer?: boolean;
}

export interface Judge {
  id: string;
  name: string;
  description: string;
  avatarUrl: string;
  flipped: boolean;
  feedbackText: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface UnlockedItem {
  id: string;
  name: string;
  category: 'skin' | 'gear' | 'fx';
  description: string;
  imageUrl?: string;
  equipped: boolean;
  iconName?: string;
}

export interface UserProgress {
  username: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  tier: string;
  wins: number;
  highScore: number;
  unlockedItems: UnlockedItem[];
  achievements: Achievement[];
}

export interface Friend {
  id: string;
  name: string;
  status: string;
  online: boolean;
  avatarUrl: string;
  ownerUsername?: string;
}
