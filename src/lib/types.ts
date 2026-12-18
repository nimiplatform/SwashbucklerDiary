export type MoodKey =
  | 'happy'
  | 'calm'
  | 'grateful'
  | 'excited'
  | 'cool'
  | 'neutral'
  | 'confused'
  | 'frown'
  | 'sad'
  | 'angry';

export type WeatherKey =
  | 'sunny'
  | 'cloudy'
  | 'sunny-off'
  | 'rainy'
  | 'pouring'
  | 'lightning-rainy'
  | 'windy'
  | 'fog'
  | 'snow';

export type Locale = 'en' | 'zh';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type AppTab = 'stream' | 'calendar' | 'flashback' | 'vault';
export type ReflectionMode = 'prompts' | 'weekly' | 'patterns';

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  /** Local date string YYYY-MM-DD */
  entryDate: string;
  /** Local time string HH:mm */
  entryTime: string;
  mood: MoodKey | null;
  weather: WeatherKey | null;
  location: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DiaryEntryDraft {
  id?: string;
  title: string;
  content: string;
  entryDate: string;
  entryTime: string;
  mood: MoodKey | null;
  weather: WeatherKey | null;
  location: string;
  tags: string[];
  pinned: boolean;
}

export interface DiaryProfile {
  nickname: string;
  signature: string;
}

export interface DiaryPreferences {
  locale: Locale;
  theme: ThemeMode;
  privacyBlur: boolean;
}

export interface DiaryStoreData {
  version: 1;
  profile: DiaryProfile;
  preferences: DiaryPreferences;
  entries: DiaryEntry[];
}

export interface DiaryFilter {
  query: string;
  mood: MoodKey | 'all';
  weather: WeatherKey | 'all';
  tag: string | 'all';
  dateFrom: string;
  dateTo: string;
  pinnedOnly: boolean;
  sortOrder: 'newest' | 'oldest';
}

export const DEFAULT_DIARY_FILTER: DiaryFilter = {
  query: '',
  mood: 'all',
  weather: 'all',
  tag: 'all',
  dateFrom: '',
  dateTo: '',
  pinnedOnly: false,
  sortOrder: 'newest',
};
