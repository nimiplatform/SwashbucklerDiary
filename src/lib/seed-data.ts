import { formatLocalDateKey, shiftDays, shiftYears } from './diary-math';
import type { DiaryEntry, DiaryProfile } from './types';

export const DEFAULT_PROFILE: DiaryProfile = {
  nickname: 'Swashbuckler Diary',
  signature: '事了拂衣去，深藏身与名 · Write without an audience.',
};

/**
 * Generates 8 thoughtful, warm starter diary entries relative to `referenceDate`.
 * Includes a current 3-day writing streak, varied moods/weathers/tags across the
 * recent fortnight, and two "On This Day" flashback memories from 1 and 2 years ago.
 */
export function createStarterEntries(referenceDate: Date = new Date()): DiaryEntry[] {
  const today = formatLocalDateKey(referenceDate);
  const makeIso = (dateKey: string, time: string) => `${dateKey}T${time}:00.000Z`;

  const day0 = today;
  const day1 = shiftDays(today, -1);
  const day2 = shiftDays(today, -2);
  const day4 = shiftDays(today, -4);
  const day6 = shiftDays(today, -6);
  const day10 = shiftDays(today, -10);
  const oneYearAgo = shiftYears(today, -1);
  const twoYearsAgo = shiftYears(today, -2);

  return [
    {
      id: 'starter-morning-tea',
      title: 'Morning Tea & Writing Without an Audience',
      content: [
        '> "Not every page needs to be shared. Some sentences are meant only to anchor a quiet morning."',
        '',
        'Steeped a pot of roasted oolong before checking any messages today. Sunlight settled across the wooden desk in a sharp rectangle, and for twenty unhurried minutes the house felt completely still.',
        '',
        '### Three small anchors for today',
        '- [x] Brew tea before opening email',
        '- [x] Take a 20-minute walk without headphones',
        '- [ ] Finish reading two chapters before midnight',
        '',
        'Keeping a private notebook locally feels like closing the garden gate — no feed, no performance, just honest notes to my future self.',
      ].join('\n'),
      entryDate: day0,
      entryTime: '08:25',
      mood: 'calm',
      weather: 'sunny',
      location: 'Study desk by the south window',
      tags: ['gratitude', 'writing', 'morning'],
      pinned: true,
      createdAt: makeIso(day0, '08:25'),
      updatedAt: makeIso(day0, '08:25'),
    },
    {
      id: 'starter-market-dumplings',
      title: 'After-Rain Market Walk & Handmade Dumplings',
      content: [
        'Stopped by the neighborhood produce market just after the afternoon drizzle cleared. The pavement smelled faintly of wet cedar and scallions.',
        '',
        'Picked up fresh chive bundles and spent an unhurried evening folding dumplings by hand while old jazz records played softly in the kitchen. Even the crooked ones tasted better than takeout.',
        '',
        '**Note to self:** Cooking slowly on a weekday evening resets my nervous system faster than scrolling ever could.',
      ].join('\n'),
      entryDate: day1,
      entryTime: '20:40',
      mood: 'happy',
      weather: 'cloudy',
      location: 'Old Street Market & Home Kitchen',
      tags: ['food', 'walk', 'evening'],
      pinned: false,
      createdAt: makeIso(day1, '20:40'),
      updatedAt: makeIso(day1, '20:40'),
    },
    {
      id: 'starter-autumn-reading',
      title: 'Sketching the Seasonal Reading & Craft List',
      content: [
        'Breezy afternoon with crisp air through the open balcony door. Cleared off the side table and narrowed my pile of half-read books down to three that genuinely excite me:',
        '',
        '1. *Essays in Idleness* — short reflections to read one page at a time',
        '2. *The Timeless Way of Building* — notes on quiet, durable spaces',
        '3. A pocket field guide to local birds and trees along the canal',
        '',
        'Feeling energized by choosing **fewer, deeper projects** instead of chasing ten tabs at once.',
      ].join('\n'),
      entryDate: day2,
      entryTime: '16:15',
      mood: 'excited',
      weather: 'windy',
      location: 'Balcony reading chair',
      tags: ['reading', 'goals', 'writing'],
      pinned: false,
      createdAt: makeIso(day2, '16:15'),
      updatedAt: makeIso(day2, '16:15'),
    },
    {
      id: 'starter-rainy-restless',
      title: 'A Restless Rainy Evening & Learning to Pause',
      content: [
        'Steady rain tapped against the window glass all evening. My mind kept looping over a half-finished decision at work, turning a small delay into a much louder worry than it really deserves.',
        '',
        'Writing it down on paper shrank the fog immediately:',
        '- What is actually urgent tonight? Almost nothing.',
        '- What can wait until tomorrow morning with fresh eyes? Everything else.',
        '',
        'Made ginger tea, dimmed the lamp, and gave myself permission to call it a day.',
      ].join('\n'),
      entryDate: day4,
      entryTime: '22:10',
      mood: 'frown',
      weather: 'rainy',
      location: 'Home',
      tags: ['mindfulness', 'rain', 'rest'],
      pinned: false,
      createdAt: makeIso(day4, '22:10'),
      updatedAt: makeIso(day4, '22:10'),
    },
    {
      id: 'starter-old-friends',
      title: 'Long Phone Call Under the Cedar Trees',
      content: [
        'Walked along the park trail at golden hour and finally caught up with Lin for nearly an hour. We laughed about how seriously we took our twenty-year-old worries and traded book notes.',
        '',
        '> "True friendship picks up mid-sentence even after months of silence."',
        '',
        'Came home grateful for people who let you speak slowly without rushing to fix everything.',
      ].join('\n'),
      entryDate: day6,
      entryTime: '18:30',
      mood: 'grateful',
      weather: 'sunny',
      location: 'Cedar Park South Trail',
      tags: ['friends', 'gratitude', 'walk'],
      pinned: false,
      createdAt: makeIso(day6, '18:30'),
      updatedAt: makeIso(day6, '18:30'),
    },
    {
      id: 'starter-side-project',
      title: 'Quiet Breakthrough on a Stubborn Craft Problem',
      content: [
        'Spent two focused hours untangling a design detail that had been nagging at me since last week. The fix turned out to be removing half the moving parts rather than adding another layer.',
        '',
        '```text',
        'Simplicity rule: keep what serves clarity, prune what only serves habit.',
        '```',
        '',
        'Stepped away feeling steady and proud of the patient work.',
      ].join('\n'),
      entryDate: day10,
      entryTime: '15:05',
      mood: 'cool',
      weather: 'cloudy',
      location: 'Corner Desk',
      tags: ['craft', 'focus', 'goals'],
      pinned: false,
      createdAt: makeIso(day10, '15:05'),
      updatedAt: makeIso(day10, '15:05'),
    },
    {
      id: 'starter-one-year-ago',
      title: 'One Year Ago: Opening a Fresh Notebook in the New Study',
      content: [
        'Unpacked the last two cartons of books today and arranged the desk facing the morning light. Bought a simple fountain pen and promised myself to write a few honest lines whenever a day feels worth remembering.',
        '',
        'Looking forward to seeing who I become by the time this date comes around again next year.',
      ].join('\n'),
      entryDate: oneYearAgo,
      entryTime: '19:20',
      mood: 'happy',
      weather: 'sunny',
      location: 'New Study Room',
      tags: ['milestone', 'writing', 'gratitude'],
      pinned: false,
      createdAt: makeIso(oneYearAgo, '19:20'),
      updatedAt: makeIso(oneYearAgo, '19:20'),
    },
    {
      id: 'starter-two-years-ago',
      title: 'Two Years Ago: Dawn Mist Over the River Pier',
      content: [
        'Woke up at six to catch the ferry before the city stirred. Thin white mist drifted over the river pier while a solitary fisherman packed his lines.',
        '',
        'Everything felt wide open and quiet — the kind of early morning you carry in your coat pocket for years.',
      ].join('\n'),
      entryDate: twoYearsAgo,
      entryTime: '06:45',
      mood: 'calm',
      weather: 'fog',
      location: 'Old River Pier',
      tags: ['travel', 'mindfulness', 'morning'],
      pinned: false,
      createdAt: makeIso(twoYearsAgo, '06:45'),
      updatedAt: makeIso(twoYearsAgo, '06:45'),
    },
  ];
}
