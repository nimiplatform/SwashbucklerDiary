import type { MoodKey, WeatherKey } from './types';

export interface MoodOption {
  key: MoodKey;
  emoji: string;
  label: { en: string; zh: string };
  color: string;
  softBg: string;
  valence: 1 | 2 | 3 | 4 | 5;
}

export interface WeatherOption {
  key: WeatherKey;
  emoji: string;
  label: { en: string; zh: string };
}

export const MOOD_OPTIONS: readonly MoodOption[] = [
  {
    key: 'happy',
    emoji: '😊',
    label: { en: 'Happy', zh: '开心' },
    color: '#d97706',
    softBg: 'rgba(217, 119, 6, 0.14)',
    valence: 5,
  },
  {
    key: 'calm',
    emoji: '🌿',
    label: { en: 'Calm', zh: '平静' },
    color: '#3d6b59',
    softBg: 'rgba(61, 107, 89, 0.14)',
    valence: 4,
  },
  {
    key: 'grateful',
    emoji: '暖',
    label: { en: 'Grateful', zh: '感恩' },
    color: '#b45309',
    softBg: 'rgba(180, 83, 9, 0.14)',
    valence: 5,
  },
  {
    key: 'excited',
    emoji: '✨',
    label: { en: 'Excited', zh: '激动' },
    color: '#c2410c',
    softBg: 'rgba(194, 65, 12, 0.14)',
    valence: 5,
  },
  {
    key: 'cool',
    emoji: '😎',
    label: { en: 'Proud', zh: '得意' },
    color: '#0f766e',
    softBg: 'rgba(15, 118, 110, 0.14)',
    valence: 4,
  },
  {
    key: 'neutral',
    emoji: '😐',
    label: { en: 'Neutral', zh: '无感' },
    color: '#6b7280',
    softBg: 'rgba(107, 114, 128, 0.14)',
    valence: 3,
  },
  {
    key: 'confused',
    emoji: '🤔',
    label: { en: 'Pensive', zh: '困惑' },
    color: '#7c3aed',
    softBg: 'rgba(124, 58, 237, 0.14)',
    valence: 3,
  },
  {
    key: 'frown',
    emoji: '😟',
    label: { en: 'Anxious', zh: '担忧' },
    color: '#4f46e5',
    softBg: 'rgba(79, 70, 229, 0.14)',
    valence: 2,
  },
  {
    key: 'sad',
    emoji: '😢',
    label: { en: 'Melancholy', zh: '伤心' },
    color: '#2563eb',
    softBg: 'rgba(37, 99, 235, 0.14)',
    valence: 1,
  },
  {
    key: 'angry',
    emoji: '😤',
    label: { en: 'Frustrated', zh: '生气' },
    color: '#dc2626',
    softBg: 'rgba(220, 38, 38, 0.14)',
    valence: 1,
  },
] as const;

// Use a warm heart emoji for grateful so every mood displays cleanly as an emoji
export const MOOD_LIST: readonly MoodOption[] = MOOD_OPTIONS.map((item) =>
  item.key === 'grateful' ? { ...item, emoji: '🫶' } : item,
);

export const MOOD_MAP: Record<MoodKey, MoodOption> = MOOD_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<MoodKey, MoodOption>,
);

export const WEATHER_LIST: readonly WeatherOption[] = [
  { key: 'sunny', emoji: '☀️', label: { en: 'Sunny', zh: '晴' } },
  { key: 'cloudy', emoji: '⛅', label: { en: 'Partly Cloudy', zh: '多云' } },
  { key: 'sunny-off', emoji: '☁️', label: { en: 'Overcast', zh: '阴' } },
  { key: 'rainy', emoji: '🌧️', label: { en: 'Rainy', zh: '雨' } },
  { key: 'pouring', emoji: '⛈️', label: { en: 'Downpour', zh: '倾盆大雨' } },
  {
    key: 'lightning-rainy',
    emoji: '🌩️',
    label: { en: 'Thunderstorm', zh: '雷阵雨' },
  },
  { key: 'windy', emoji: '🍃', label: { en: 'Windy', zh: '风' } },
  { key: 'fog', emoji: '🌫️', label: { en: 'Foggy', zh: '雾' } },
  { key: 'snow', emoji: '❄️', label: { en: 'Snowy', zh: '雪' } },
] as const;

export const WEATHER_MAP: Record<WeatherKey, WeatherOption> = WEATHER_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<WeatherKey, WeatherOption>,
);

export function isValidMood(value: unknown): value is MoodKey {
  return typeof value === 'string' && value in MOOD_MAP;
}

export function isValidWeather(value: unknown): value is WeatherKey {
  return typeof value === 'string' && value in WEATHER_MAP;
}
