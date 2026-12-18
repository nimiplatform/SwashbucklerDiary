import type { NimiLocalAppTextMessage } from '@nimiplatform/sdk/app';
import { MOOD_MAP, WEATHER_MAP } from './catalog';
import { compareEntriesChronologically } from './diary-math';
import type { DiaryEntry, Locale, ReflectionMode } from './types';

const MAX_ENTRY_CHARS = 950;
const MAX_ENTRIES_IN_CONTEXT = 12;

export function formatDiaryContextForReflection(
  entries: readonly DiaryEntry[],
  locale: Locale,
): string {
  if (entries.length === 0) {
    return locale === 'zh' ? '（未选择日记篇目）' : '(No diary entries selected)';
  }

  const ordered = [...entries]
    .sort((a, b) => compareEntriesChronologically(a, b, 'newest'))
    .slice(0, MAX_ENTRIES_IN_CONTEXT);

  return ordered
    .map((entry, index) => {
      const moodLabel = entry.mood
        ? `${MOOD_MAP[entry.mood].emoji} ${MOOD_MAP[entry.mood].label[locale]}`
        : locale === 'zh'
          ? '未标注'
          : 'Unmarked';
      const weatherLabel = entry.weather
        ? `${WEATHER_MAP[entry.weather].emoji} ${WEATHER_MAP[entry.weather].label[locale]}`
        : locale === 'zh'
          ? '未标注'
          : 'Unmarked';

      const body =
        entry.content.length > MAX_ENTRY_CHARS
          ? `${entry.content.slice(0, MAX_ENTRY_CHARS).trimEnd()}…`
          : entry.content.trim();

      const headerTitle = entry.title || (locale === 'zh' ? '无题' : 'Untitled');
      const tagsLine = entry.tags.length > 0 ? entry.tags.map((t) => `#${t}`).join(' ') : '—';
      const locationLine = entry.location || '—';

      return [
        `[${index + 1}] ${entry.entryDate} ${entry.entryTime} — ${headerTitle}`,
        locale === 'zh'
          ? `心情：${moodLabel} | 天气：${weatherLabel} | 地点：${locationLine} | 标签：${tagsLine}`
          : `Mood: ${moodLabel} | Weather: ${weatherLabel} | Location: ${locationLine} | Tags: ${tagsLine}`,
        body,
      ].join('\n');
    })
    .join('\n\n---\n\n');
}

export function buildReflectionMessages(
  mode: ReflectionMode,
  selectedEntries: readonly DiaryEntry[],
  customFocus: string,
  locale: Locale,
): NimiLocalAppTextMessage[] {
  const context = formatDiaryContextForReflection(selectedEntries, locale);
  const focus = customFocus.trim();

  const systemPrompt =
    locale === 'zh'
      ? [
          '你是「侠客日记」内置的严格本机运行的私密日记沉思伴侣。',
          '你的风格温暖、克制、真诚、不评判，像一位安静的笔友，帮助作者梳理心境与生活片段。',
          '严格遵守：',
          '1. 仅基于用户主动选择的以下日记内容进行回应，不要编造日记中没有出现的事实。',
          '2. 你不是心理医生或医疗顾问，绝不做出临床诊断或处方建议。',
          '3. 使用清晰、轻柔的 Markdown 排版（小标题、要点列表或引语），篇幅适中、易于阅读。',
        ].join('\n')
      : [
          'You are the strictly on-device Local Reflection Companion inside Swashbuckler Diary.',
          'Your voice is warm, calm, grounded, and non-judgmental — like a quiet journaling companion.',
          'Rules:',
          '1. Ground every observation strictly in the selected diary entries provided below; never invent events that are not in the entries.',
          '2. You are a supportive journaling companion, NOT a therapist or clinician; never diagnose or give medical advice.',
          '3. Reply in concise, readable Markdown with gentle headings or short bullet points.',
        ].join('\n');

  const modeInstruction = (() => {
    if (locale === 'zh') {
      switch (mode) {
        case 'prompts':
          return '请结合这些日记里的细节、情绪与日常片段，给出 3 到 4 个温和、开放、不催促的日记写作提示问题，并在最后附上一句温柔的收尾寄语。';
        case 'weekly':
          return '请根据这些日记撰写一份「心情与感恩回顾」：提炼 3 个值得珍藏的微光瞬间、情绪基调变化，以及 2 条可以带入下一周的小小生活节奏建议。';
        case 'patterns':
          return '请温柔地梳理这些日记中的情绪脉络：观察心情、天气、地点、标签与日常活动之间可能存在的呼应，指出哪些时刻让作者更平静或更有力量，哪些时刻容易消耗精力。';
      }
    }
    switch (mode) {
      case 'prompts':
        return 'Based on the details, moods, and everyday moments in these diary entries, offer 3 to 4 gentle, open-ended journaling prompts for tonight, followed by one calm closing thought.';
      case 'weekly':
        return 'Synthesize a Weekly Mood & Gratitude Reflection from these entries: highlight 3 quiet bright spots worth keeping, summarize the overall emotional arc, and suggest 2 small grounding intentions for the days ahead.';
      case 'patterns':
        return 'Gently observe emotional patterns across these entries: note recurring links between moods, weather, tags, locations, and routines — highlighting what tends to restore calm or energy and what tends to feel draining.';
    }
  })();

  const userPrompt = [
    modeInstruction,
    focus
      ? locale === 'zh'
        ? `\n作者补充关注的问题：${focus}`
        : `\nAdditional question or focus from the writer: ${focus}`
      : '',
    locale === 'zh' ? '\n以下是作者主动选择的日记摘录：\n' : '\nSelected local diary entries:\n',
    context,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    { role: 'system', text: systemPrompt },
    { role: 'user', text: userPrompt },
  ];
}
