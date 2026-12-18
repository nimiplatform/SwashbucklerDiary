import type { Locale, ReflectionMode } from './types';

export interface CopyBundle {
  appName: string;
  tagline: string;
  nav: {
    stream: string;
    calendar: string;
    flashback: string;
    vault: string;
    write: string;
    reflect: string;
  };
  stream: {
    searchPlaceholder: string;
    allMoods: string;
    allWeathers: string;
    allTags: string;
    pinnedOnly: string;
    newestFirst: string;
    oldestFirst: string;
    clearFilters: string;
    dateFrom: string;
    dateTo: string;
    emptyTitle: string;
    emptySubtitle: string;
    noMatchesTitle: string;
    noMatchesSubtitle: string;
    writeFirst: string;
    untitled: string;
    pinned: string;
    wordsUnit: string;
    almanacTitle: string;
    totalEntries: string;
    totalWords: string;
    activeDays: string;
    currentStreak: string;
    longestStreak: string;
    daysUnit: string;
    topMood: string;
    topWeather: string;
    dateSpan: string;
    none: string;
    tagsTitle: string;
    onThisDayTeaser: string;
    viewFlashback: string;
    privacyBlurredHint: string;
  };
  editor: {
    newTitle: string;
    editTitle: string;
    titlePlaceholder: string;
    contentPlaceholder: string;
    dateLabel: string;
    timeLabel: string;
    moodLabel: string;
    weatherLabel: string;
    locationLabel: string;
    locationPlaceholder: string;
    tagsLabel: string;
    addTagPlaceholder: string;
    addTagButton: string;
    pinLabel: string;
    modeWrite: string;
    modeSplit: string;
    modePreview: string;
    save: string;
    cancel: string;
    wordsCount: string;
    charsCount: string;
    unsavedHint: string;
    emptyPreview: string;
  };
  reader: {
    edit: string;
    reflectThis: string;
    exportMd: string;
    pin: string;
    unpin: string;
    delete: string;
    confirmDelete: string;
    close: string;
  };
  calendar: {
    title: string;
    today: string;
    heatmapTitle: string;
    heatmapSubtitle: string;
    modeIntensity: string;
    modeMood: string;
    less: string;
    more: string;
    entriesOnDate: string;
    noEntriesOnDate: string;
    writeForDate: string;
    moodBreakdownTitle: string;
    weekdaysShort: readonly string[];
  };
  flashback: {
    title: string;
    subtitle: string;
    datePickerLabel: string;
    jumpToday: string;
    randomMemory: string;
    pastYearsHeading: string;
    noPastYearsTitle: string;
    noPastYearsBody: string;
    sameDayOtherMonthsHeading: string;
    thisYearHeading: string;
    yearsAgo: (years: number) => string;
  };
  vault: {
    title: string;
    subtitle: string;
    profileTitle: string;
    nicknameLabel: string;
    signatureLabel: string;
    saveProfile: string;
    savedToast: string;
    exportTitle: string;
    exportDesc: string;
    exportJsonBtn: string;
    exportMdBtn: string;
    importTitle: string;
    importDesc: string;
    importModeMerge: string;
    importModeReplace: string;
    importJsonBtn: string;
    importMdBtn: string;
    preferencesTitle: string;
    languageLabel: string;
    themeLabel: string;
    themeAuto: string;
    themeLight: string;
    themeDark: string;
    privacyBlurLabel: string;
    privacyBlurDesc: string;
    dangerTitle: string;
    resetStarterBtn: string;
    resetStarterConfirm: string;
    licenseTitle: string;
    licenseBody: string;
  };
  reflection: {
    title: string;
    subtitle: string;
    privacyHeadline: string;
    privacyBody: string;
    scopeLabel: string;
    scopeSelected: string;
    scopeWeek: string;
    scopeMonth: string;
    scopeCustom: string;
    entriesIncluded: (count: number) => string;
    inspectContext: string;
    focusLabel: string;
    runButton: string;
    stopButton: string;
    streamingPlaceholder: string;
    outputLabel: string;
    copy: string;
    copied: string;
    saveAsEntry: string;
    savedEntryToast: string;
    emptySelectionWarning: string;
    modes: Record<
      ReflectionMode,
      {
        label: string;
        feature: string;
        placeholder: string;
        defaultEntryTitle: string;
      }
    >;
  };
}

export const COPY: Record<Locale, CopyBundle> = {
  en: {
    appName: 'Swashbuckler Diary',
    tagline: 'After the incident, brush off your clothes and hide deep in your name.',
    nav: {
      stream: 'Diary',
      calendar: 'Calendar',
      flashback: 'On This Day',
      vault: 'Vault & Backup',
      write: 'Write Entry',
      reflect: 'Local Reflection',
    },
    stream: {
      searchPlaceholder: 'Search titles, diary notes, tags, or locations...',
      allMoods: 'All Moods',
      allWeathers: 'All Weather',
      allTags: 'All Tags',
      pinnedOnly: 'Pinned',
      newestFirst: 'Newest first',
      oldestFirst: 'Oldest first',
      clearFilters: 'Clear filters',
      dateFrom: 'From',
      dateTo: 'To',
      emptyTitle: 'Your quiet notebook awaits',
      emptySubtitle: 'Write your first private entry. Everything stays locally on this device.',
      noMatchesTitle: 'No matching entries found',
      noMatchesSubtitle: 'Try clearing a mood, weather, tag, or date filter.',
      writeFirst: 'Write an entry',
      untitled: 'Untitled',
      pinned: 'Pinned',
      wordsUnit: 'words',
      almanacTitle: 'Journal Almanac',
      totalEntries: 'Entries',
      totalWords: 'Total Words',
      activeDays: 'Active Days',
      currentStreak: 'Current Streak',
      longestStreak: 'Longest Streak',
      daysUnit: 'd',
      topMood: 'Frequent Mood',
      topWeather: 'Frequent Weather',
      dateSpan: 'Timeline Span',
      none: '—',
      tagsTitle: 'Tags',
      onThisDayTeaser: 'On This Day in Past Years',
      viewFlashback: 'Revisit memory',
      privacyBlurredHint: 'Privacy blur active — click to open entry',
    },
    editor: {
      newTitle: 'New Diary Entry',
      editTitle: 'Edit Diary Entry',
      titlePlaceholder: 'Entry title (optional)...',
      contentPlaceholder:
        'Write freely in Markdown... Headings, quotes, checklists, and quiet thoughts stay on your device.',
      dateLabel: 'Date',
      timeLabel: 'Time',
      moodLabel: 'Mood',
      weatherLabel: 'Weather',
      locationLabel: 'Location',
      locationPlaceholder: 'e.g., Study desk, West Lake tea house...',
      tagsLabel: 'Tags',
      addTagPlaceholder: 'Add a tag...',
      addTagButton: 'Add',
      pinLabel: 'Pin to top',
      modeWrite: 'Write',
      modeSplit: 'Split',
      modePreview: 'Preview',
      save: 'Save Entry',
      cancel: 'Cancel',
      wordsCount: 'words',
      charsCount: 'chars',
      unsavedHint: 'Unsaved local changes',
      emptyPreview: 'Markdown preview will appear here as you write.',
    },
    reader: {
      edit: 'Edit',
      reflectThis: 'Reflect Locally',
      exportMd: 'Export .md',
      pin: 'Pin',
      unpin: 'Unpin',
      delete: 'Delete',
      confirmDelete:
        'Delete this diary entry permanently from local storage? Every entry is a precious memory and cannot be undone.',
      close: 'Close',
    },
    calendar: {
      title: 'Calendar & Mood Heatmap',
      today: 'Today',
      heatmapTitle: '12-Week Rhythm & Mood Heatmap',
      heatmapSubtitle: 'Click any square to inspect or write an entry for that day.',
      modeIntensity: 'Activity',
      modeMood: 'Mood Palette',
      less: 'Less',
      more: 'More',
      entriesOnDate: 'Entries on',
      noEntriesOnDate: 'No entries recorded on this date yet.',
      writeForDate: 'Write for this day',
      moodBreakdownTitle: 'Mood Balance',
      weekdaysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
    flashback: {
      title: 'On This Day',
      subtitle: 'Step back across the years and meet your past self on the same calendar day.',
      datePickerLabel: 'Inspect date',
      jumpToday: 'Jump to Today',
      randomMemory: 'Open Random Memory',
      pastYearsHeading: 'Memories from Earlier Years',
      noPastYearsTitle: 'No entries from earlier years on this date yet',
      noPastYearsBody:
        'Try another calendar date, open a random memory capsule, or write today so your future self has a letter waiting.',
      sameDayOtherMonthsHeading: 'Same Day in Other Months',
      thisYearHeading: 'Written on This Exact Date',
      yearsAgo: (years) => (years === 1 ? '1 year ago' : `${years} years ago`),
    },
    vault: {
      title: 'Vault, Backup & Settings',
      subtitle: 'All diary records live exclusively in your local browser storage — export anytime.',
      profileTitle: 'Journal Identity',
      nicknameLabel: 'Pen Name / Journal Title',
      signatureLabel: 'Motto / Signature',
      saveProfile: 'Save Profile',
      savedToast: 'Saved locally.',
      exportTitle: 'Local Backup Export',
      exportDesc:
        'Download a complete JSON backup for lossless restore or a clean Markdown archive readable in any text editor.',
      exportJsonBtn: 'Export JSON Backup',
      exportMdBtn: 'Export Markdown (.md)',
      importTitle: 'Restore & Import',
      importDesc:
        'Import a Swashbuckler Diary JSON backup or plain Markdown (.md) notes directly in your browser.',
      importModeMerge: 'Merge with current entries',
      importModeReplace: 'Replace all entries',
      importJsonBtn: 'Import JSON File',
      importMdBtn: 'Import Markdown File',
      preferencesTitle: 'Reading & Privacy Preferences',
      languageLabel: 'Interface Language',
      themeLabel: 'Appearance',
      themeAuto: 'Auto (System)',
      themeLight: 'Warm Paper',
      themeDark: 'Quiet Ink',
      privacyBlurLabel: 'Privacy Blur on Timeline',
      privacyBlurDesc: 'Softly blur diary excerpts on the main list until you click an entry.',
      dangerTitle: 'Reset Sample Notebook',
      resetStarterBtn: 'Restore Starter Entries',
      resetStarterConfirm:
        'Replace your current local entries with the 8 built-in starter entries? Export a JSON backup first if you want to keep your notes.',
      licenseTitle: 'Open Source & License Notice',
      licenseBody:
        'Adapted from Yu-Core/SwashbucklerDiary and distributed under the GNU Affero General Public License v3.0 (AGPL-3.0). Provided without warranty; source code and license terms are included in this repository.',
    },
    reflection: {
      title: 'Local Reflection Companion',
      subtitle: 'Strictly on-device local Nimi model · Entries never leave your PC',
      privacyHeadline: 'Strictly local-only privacy boundary (local_only: true)',
      privacyBody:
        'Swashbuckler Diary enforces on-device routing through Nimi Runtime so your selected journal entries are processed only by a local model on your PC and never transmitted to external cloud LLMs. Reflections are supportive journaling companions, not therapy or clinical advice.',
      scopeLabel: 'Entries shared with local model',
      scopeSelected: 'Selected Entry',
      scopeWeek: 'Last 7 Days',
      scopeMonth: 'Last 30 Days',
      scopeCustom: 'Pick Entries',
      entriesIncluded: (count) =>
        count === 1 ? '1 entry selected' : `${count} entries selected`,
      inspectContext: 'Inspect exact local prompt context',
      focusLabel: 'Optional reflection question or theme',
      runButton: 'Reflect Locally',
      stopButton: 'Stop',
      streamingPlaceholder: 'Reflecting quietly on your local device...',
      outputLabel: 'On-Device Reflection',
      copy: 'Copy',
      copied: 'Copied',
      saveAsEntry: 'Save as Diary Entry',
      savedEntryToast: 'Saved to your local diary.',
      emptySelectionWarning: 'Select at least one diary entry to ground your reflection.',
      modes: {
        prompts: {
          label: 'Gentle Prompts',
          feature: 'Gentle journaling prompts',
          placeholder: 'e.g., Give me 3 calm questions to unpack tonight...',
          defaultEntryTitle: 'Evening Reflection Prompts',
        },
        weekly: {
          label: 'Weekly Gratitude',
          feature: 'Weekly mood & gratitude synthesis',
          placeholder: 'e.g., Highlight quiet wins and moments worth keeping...',
          defaultEntryTitle: 'Weekly Mood & Gratitude Synthesis',
        },
        patterns: {
          label: 'Emotional Patterns',
          feature: 'Emotional pattern reflection',
          placeholder: 'e.g., What shifts my mood across weather or routines?',
          defaultEntryTitle: 'Emotional Pattern Reflection',
        },
      },
    },
  },
  zh: {
    appName: '侠客日记',
    tagline: '事了拂衣去，深藏身与名。',
    nav: {
      stream: '日记',
      calendar: '日历',
      flashback: '历史上的今天',
      vault: '归档与备份',
      write: '写日记',
      reflect: '本地沉思',
    },
    stream: {
      searchPlaceholder: '搜索标题、正文、标签或地点...',
      allMoods: '全部心情',
      allWeathers: '全部天气',
      allTags: '全部标签',
      pinnedOnly: '仅看置顶',
      newestFirst: '时间倒序',
      oldestFirst: '时间正序',
      clearFilters: '清除筛选',
      dateFrom: '起始日期',
      dateTo: '截止日期',
      emptyTitle: '静谧的日记本正在等你落笔',
      emptySubtitle: '写下第一篇私密日记，所有文字仅保存在你的本机设备中。',
      noMatchesTitle: '未找到符合条件的日记',
      noMatchesSubtitle: '试着放宽关键词、心情、天气、标签或日期范围。',
      writeFirst: '写一篇日记',
      untitled: '无题',
      pinned: '置顶',
      wordsUnit: '字',
      almanacTitle: '日记统计',
      totalEntries: '日记数',
      totalWords: '总字数',
      activeDays: '活跃天数',
      currentStreak: '连续写作',
      longestStreak: '最长连续',
      daysUnit: '天',
      topMood: '常见心情',
      topWeather: '常见天气',
      dateSpan: '记录跨度',
      none: '无',
      tagsTitle: '标签集',
      onThisDayTeaser: '往年今日回顾',
      viewFlashback: '重温记忆',
      privacyBlurredHint: '隐私遮罩已开启 · 点击阅读全文',
    },
    editor: {
      newTitle: '写新日记',
      editTitle: '编辑日记',
      titlePlaceholder: '日记标题（可选）...',
      contentPlaceholder:
        '使用 Markdown 自由书写……标题、引用、清单与安静的思绪都将仅留存于本机。',
      dateLabel: '日期',
      timeLabel: '时间',
      moodLabel: '心情',
      weatherLabel: '天气',
      locationLabel: '位置',
      locationPlaceholder: '例如：书房桌前、西湖畔茶舍...',
      tagsLabel: '标签',
      addTagPlaceholder: '输入新标签...',
      addTagButton: '添加',
      pinLabel: '置顶此篇',
      modeWrite: '写作',
      modeSplit: '分栏',
      modePreview: '预览',
      save: '保存日记',
      cancel: '取消',
      wordsCount: '字/词',
      charsCount: '字符',
      unsavedHint: '有未保存的更改',
      emptyPreview: '书写内容后，这里将实时呈现 Markdown 预览。',
    },
    reader: {
      edit: '编辑',
      reflectThis: '本地沉思',
      exportMd: '导出 .md',
      pin: '置顶',
      unpin: '取消置顶',
      delete: '删除',
      confirmDelete: '确定从本机存储中永久删除这篇日记吗？每一篇日记都是珍贵的回忆，删除后无法撤销。',
      close: '关闭',
    },
    calendar: {
      title: '日历与心情热力图',
      today: '回到今天',
      heatmapTitle: '近 12 周写作与心情热力图',
      heatmapSubtitle: '点击任意日期方块，即可查看或补写当天日记。',
      modeIntensity: '写作频率',
      modeMood: '心情色谱',
      less: '少',
      more: '多',
      entriesOnDate: '当日日记',
      noEntriesOnDate: '这一天还没有记录日记。',
      writeForDate: '补写这一天的日记',
      moodBreakdownTitle: '心情分布',
      weekdaysShort: ['日', '一', '二', '三', '四', '五', '六'],
    },
    flashback: {
      title: '历史上的今天',
      subtitle: '跨越岁月重逢，翻阅往年同日留下的心境与足迹。',
      datePickerLabel: '选择日期',
      jumpToday: '回到今天',
      randomMemory: '随机拾忆',
      pastYearsHeading: '往年今日',
      noPastYearsTitle: '这一天暂无往年记录',
      noPastYearsBody: '可以切换其他日期、抽取一篇随机回忆，或写下今天的故事留给未来的自己。',
      sameDayOtherMonthsHeading: '其他月份的同日',
      thisYearHeading: '当前所选日期的记录',
      yearsAgo: (years) => `${years} 年前`,
    },
    vault: {
      title: '归档、备份与设置',
      subtitle: '所有日记数据仅保存在当前浏览器本地存储，可随时无损导出或迁移。',
      profileTitle: '日记本信息',
      nicknameLabel: '笔名 / 日记本名称',
      signatureLabel: '个性签名',
      saveProfile: '保存信息',
      savedToast: '已保存到本机。',
      exportTitle: '本地备份导出',
      exportDesc: '可导出完整 JSON 备份以便无损恢复，或导出排版整洁的 Markdown 合集长期归档。',
      exportJsonBtn: '导出 JSON 备份',
      exportMdBtn: '导出 Markdown (.md)',
      importTitle: '恢复与导入',
      importDesc: '支持直接导入侠客日记 JSON 备份或标准 Markdown (.md) 文档，全程离线解析。',
      importModeMerge: '与现有日记合并',
      importModeReplace: '覆盖现有日记',
      importJsonBtn: '导入 JSON 文件',
      importMdBtn: '导入 Markdown 文件',
      preferencesTitle: '阅读与隐私偏好',
      languageLabel: '界面语言',
      themeLabel: '外观主题',
      themeAuto: '跟随系统',
      themeLight: '暖纸浅色',
      themeDark: '静墨深色',
      privacyBlurLabel: '列表隐私遮罩',
      privacyBlurDesc: '在时间线卡片中柔化模糊日记摘要，点击打开后再清晰阅读。',
      dangerTitle: '重置示例日记',
      resetStarterBtn: '恢复 8 篇示例日记',
      resetStarterConfirm: '确定将当前本地日记重置为内置的 8 篇示例吗？如需保留现有内容请先导出 JSON 备份。',
      licenseTitle: '开源许可说明',
      licenseBody:
        '本项目改编自 Yu-Core/SwashbucklerDiary，遵循 GNU Affero General Public License v3.0 (AGPL-3.0) 开源协议发布。本软件按原样提供，不附带担保，源码与完整协议见仓库 LICENSE 文件。',
    },
    reflection: {
      title: '本地沉思伴侣',
      subtitle: '严格限本机 Nimi 模型运行 · 私密日记绝不上传云端',
      privacyHeadline: '严格本机隐私边界（local_only: true）',
      privacyBody:
        '侠客日记通过 Nimi Runtime 强制本地路由策略，你选中的日记内容仅在本机已安装的本地模型上处理，绝不会发送至外部云端大模型。沉思内容仅供个人写作梳理与温柔陪伴，不构成心理治疗或临床诊断。',
      scopeLabel: '纳入本地沉思的日记范围',
      scopeSelected: '当前选中篇目',
      scopeWeek: '近 7 天',
      scopeMonth: '近 30 天',
      scopeCustom: '手动勾选',
      entriesIncluded: (count) => `已选 ${count} 篇日记`,
      inspectContext: '查看发送给本地模型的完整上下文',
      focusLabel: '可选：补充你想探讨的问题或主题',
      runButton: '开始本地沉思',
      stopButton: '停止生成',
      streamingPlaceholder: '正在本机静心阅读与整理思绪...',
      outputLabel: '本机沉思笔记',
      copy: '复制',
      copied: '已复制',
      saveAsEntry: '存为新日记',
      savedEntryToast: '已保存到本地日记本。',
      emptySelectionWarning: '请至少选择一篇日记作为本地沉思的上下文。',
      modes: {
        prompts: {
          label: '温和提问',
          feature: '温和写作灵感提示',
          placeholder: '例如：结合最近几天的记录，给我 3 个适合今晚慢慢回答的问题...',
          defaultEntryTitle: '夜思提问随记',
        },
        weekly: {
          label: '每周感恩回顾',
          feature: '每周心情与感恩回顾',
          placeholder: '例如：帮我整理这一周值得铭记的小确幸与温柔瞬间...',
          defaultEntryTitle: '每周心情与感恩回顾',
        },
        patterns: {
          label: '情绪脉络',
          feature: '情绪脉络观察',
          placeholder: '例如：天气、作息或哪些活动最容易让我平静下来？',
          defaultEntryTitle: '情绪脉络观察记',
        },
      },
    },
  },
};

export function getTimeGreeting(hour: number, locale: Locale): string {
  if (hour >= 5 && hour < 9) {
    return locale === 'zh'
      ? '晨光初现，愿你一天充满活力！'
      : 'As dawn breaks, may your day be full of quiet energy.';
  }
  if (hour >= 9 && hour < 12) {
    return locale === 'zh'
      ? '阳光正暖，愿你心情如晴空般明朗！'
      : 'With the warm morning sun, may your mind be as bright as a clear sky.';
  }
  if (hour >= 12 && hour < 18) {
    return locale === 'zh'
      ? '午后时光，愿你轻松自在，收获满满！'
      : 'In the afternoon hours, may you feel unhurried and fulfilled.';
  }
  if (hour >= 18 && hour < 22) {
    return locale === 'zh'
      ? '夜幕降临，愿你卸下疲惫，放松身心！'
      : 'As evening settles, may you set down your fatigue and unwind.';
  }
  return locale === 'zh'
    ? '夜深人静，愿你安心入眠，迎接美好明天！'
    : 'In the quiet of the night, leave your thoughts on paper and rest well.';
}

export function formatReadableDate(dateKey: string, locale: Locale): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  try {
    return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: locale === 'zh' ? 'long' : 'short',
      day: 'numeric',
      weekday: 'short',
    }).format(date);
  } catch {
    return dateKey;
  }
}

export function formatMonthHeading(year: number, monthIndex: number, locale: Locale): string {
  const date = new Date(year, monthIndex, 1);
  try {
    return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  }
}
