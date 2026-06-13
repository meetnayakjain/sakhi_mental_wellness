export interface UserProfile {
  userId: string;
  name: string;
  examType: 'JEE' | 'NEET' | 'UPSC' | 'CAT' | 'GATE' | 'CUET' | 'Other';
  targetDate: string; // ISO date string
  dreamGoal: string; // e.g. "IIT Bombay", "AIR under 1000"
  stressFactors: string[];
  streak: number;
  lastCheckInDate?: string; // date string e.g. 2026-06-13
  createdAt: string;
  comfortMode: boolean;
}

export interface JournalEntry {
  id: string;
  userId: string;
  content: string; // Transcribed/written contents
  type: 'text' | 'voice';
  audioBase64?: string; // Optional raw audio representation if voice
  analysis: JournalAnalysis;
  createdAt: string; // ISO DateTime
}

export interface JournalAnalysis {
  emotions: string[];
  triggers: string[];
  motivationTrend: 'rising' | 'stable' | 'dipping';
  empatheticReply: string;
  burnoutNotice?: string; // Conversational burnout watchdog message of caution
  smallWin?: {
    celebrated: boolean;
    title: string;
    description: string;
  };
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'model';
  message: string;
  timestamp: string; // ISO DateTime
}

export interface MemorySegment {
  id: string;
  userId: string;
  text: string; // e.g. "Struggled with Organic Chemistry in early May, but practiced 40 reactions successfully."
  category: 'weakness' | 'achievement' | 'challenge' | 'personal';
  createdAt: string;
}

export interface AchievementBadge {
  id: string;
  userId: string;
  title: string;
  description: string;
  badgeType: string; // e.g. "streak_3", "streak_7", "first_journal", "future_unlocked", "milestone_win"
  unlockedAt: string;
}

export interface FutureLetter {
  id: string;
  userId: string;
  title: string;
  letterContent: string;
  generatedAt: string;
}

export interface InsightItem {
  id: string;
  userId: string;
  insightText: string;
  type: 'pattern' | 'burnout_warning' | 'study_win' | 'notice';
  detectedAt: string;
}

export interface DistressResource {
  title: string;
  description: string;
  contact: string;
}
