import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Eraser,
  ExternalLink,
  FileText,
  Flame,
  History,
  Landmark,
  LoaderCircle,
  Newspaper,
  Orbit,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { STARTER_DOCUMENTARY_TOPICS } from '../data/documentaryTopics';
import { PACE_DIRECTIVES } from '../data/voices';
import {
  postApiJson,
  splitDialogueTurnsIntoMaxTwoMinuteBatches,
  splitScriptIntoMaxTwoMinuteParts,
  splitTextIntoDialogueTurns,
} from '../utils/api';
import type { CopyStrings } from '../data/i18n';
import type {
  DocumentaryCategory,
  DocumentaryChapterOutline,
  DocumentaryScriptPlan,
  DocumentaryTimePreset,
  DocumentaryTopic,
  DocumentaryTopicHistoryItem,
  PaceId,
  StudioMode,
  UiComplexity,
  UiLanguage,
} from '../types/narration';

interface DocumentaryTopicStagePanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  complexity: UiComplexity;
  pace: PaceId;
  currentMode: StudioMode;
  expandSignal?: number;
  onApplyPlan: (plan: DocumentaryScriptPlan, category: DocumentaryCategory) => void;
}

interface PendingDocChapterJob {
  topicTitle: string;
  topicHook?: string;
  outlinePlan: DocumentaryScriptPlan;
  chapters: DocumentaryChapterOutline[];
  completedTexts: string[];
  completedTurns: Array<{ speaker: 'A' | 'B' | 'C'; text: string }>;
  nextChapterIdx: number;
}

const DURATION_PRESETS = [1, 3, 5, 10, 15, 20];
const TOPIC_HISTORY_STORAGE_KEY = 'avaa_doc_topic_history_v1';

function normalizeNumeralDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function parseSingleYearInput(raw: string): number | null {
  const cleaned = normalizeNumeralDigits(raw).trim();
  if (!cleaned) return null;
  const isBce = /bce|bc|ق\.?م|پیش از میلاد/i.test(cleaned);
  const match = cleaned.match(/\d{1,4}/);
  if (!match) return null;
  let num = Number(match[0]);
  if (!Number.isFinite(num)) return null;
  if (isBce) return -Math.abs(num);
  // Convert Solar Hijri years (e.g. 1355, 1404) cleanly into Gregorian range
  if (num >= 1200 && num <= 1500) {
    num += 621;
  }
  return num;
}

function extractTopicYearInterval(eraOrYear?: string): [number, number] | null {
  if (!eraOrYear) return null;
  const cleaned = normalizeNumeralDigits(eraOrYear);
  const isBce = /bce|bc|ق\.?م|پیش از میلاد/i.test(cleaned);
  const matches = cleaned.match(/\d{3,4}/g);
  if (!matches || matches.length === 0) return null;
  const gregorianYears = matches.map((token) => {
    let num = Number(token);
    if (isBce) return -Math.abs(num);
    if (num >= 1200 && num <= 1500) return num + 621;
    return num;
  });
  return [Math.min(...gregorianYears), Math.max(...gregorianYears)];
}

function resolveTimeBounds(
  preset: DocumentaryTimePreset,
  yearFrom: string,
  yearTo: string
): [number, number] | null {
  switch (preset) {
    case 'all':
      return null;
    case 'recent_live':
      return [2026, 2026];
    case '2025_2026':
      return [2025, 2026];
    case '2020_2024':
      return [2020, 2024];
    case '2000_2019':
      return [2000, 2019];
    case '1950_1999':
      return [1950, 1999];
    case '1900_1949':
      return [1900, 1949];
    case 'ancient':
      return [-5000, 1899];
    case 'custom': {
      const fromY = parseSingleYearInput(yearFrom);
      const toY = parseSingleYearInput(yearTo);
      if (fromY === null && toY === null) return null;
      if (fromY !== null && toY !== null) {
        return [Math.min(fromY, toY), Math.max(fromY, toY)];
      }
      if (fromY !== null) return [fromY - 1, fromY + 1];
      return [-5000, toY as number];
    }
    default:
      return null;
  }
}

function topicMatchesTimeBounds(
  topic: DocumentaryTopic,
  preset: DocumentaryTimePreset,
  bounds: [number, number] | null
): boolean {
  if (preset === 'all' || !bounds) return true;
  if (preset === 'recent_live' && /ترند|امروز|داغ|وایرال|today|live/i.test(topic.eraOrYear)) {
    return true;
  }
  const span = extractTopicYearInterval(topic.eraOrYear);
  if (!span) return false;
  const [tMin, tMax] = span;
  const [bMin, bMax] = bounds;
  return tMax >= bMin && tMin <= bMax;
}

function sanitizePlanForHistory(plan?: DocumentaryScriptPlan): DocumentaryScriptPlan | undefined {
  if (!plan) return undefined;
  return {
    ...plan,
    beats: (plan.beats ?? []).map((b) => ({
      ...b,
      availablePhotoUrls: undefined,
      customImageUrl: undefined,
    })),
  };
}

function loadTopicHistoryFromStorage(): DocumentaryTopicHistoryItem[] {
  try {
    const raw = localStorage.getItem(TOPIC_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DocumentaryTopicHistoryItem[]) : [];
  } catch {
    return [];
  }
}

function persistTopicHistoryToStorage(items: DocumentaryTopicHistoryItem[]): void {
  try {
    localStorage.setItem(TOPIC_HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // Ignore storage quota overflow gracefully
  }
}

export function DocumentaryTopicStagePanel({
  copy,
  uiLang,
  complexity,
  pace,
  currentMode,
  expandSignal = 0,
  onApplyPlan,
}: DocumentaryTopicStagePanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(complexity === 'beginner');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [category, setCategory] = useState<DocumentaryCategory>('news');
  const [subFocus, setSubFocus] = useState<string>('all');
  const [timePreset, setTimePreset] = useState<DocumentaryTimePreset>('all');
  const [yearFromInput, setYearFromInput] = useState<string>('');
  const [yearToInput, setYearToInput] = useState<string>('');
  const [topicsByCat, setTopicsByCat] = useState<Record<DocumentaryCategory, DocumentaryTopic[]>>(
    STARTER_DOCUMENTARY_TOPICS
  );
  const initialNewsTopic =
    STARTER_DOCUMENTARY_TOPICS.news[4] ?? STARTER_DOCUMENTARY_TOPICS.news[0];
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialNewsTopic.id);
  const [customTopic, setCustomTopic] = useState<string>(() =>
    uiLang === 'fa' ? initialNewsTopic.titleFa : initialNewsTopic.titleEn
  );
  const [targetDurationMinutes, setTargetDurationMinutes] = useState<number | null>(3);
  const [speakerCountChoice, setSpeakerCountChoice] = useState<1 | 2 | 3>(
    currentMode === 'dialogue' ? 2 : 1
  );

  const [isFetchingTopics, setIsFetchingTopics] = useState(false);
  const [topicSearchInput, setTopicSearchInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [searchResultTopics, setSearchResultTopics] = useState<DocumentaryTopic[] | null>(null);
  const [groundingSources, setGroundingSources] = useState<Array<{ title: string; url: string }>>([]);
  const [lastQueryUsed, setLastQueryUsed] = useState('');
  const [topicError, setTopicError] = useState<string | null>(null);
  const [isBuildingScript, setIsBuildingScript] = useState(false);
  const [chapterProgress, setChapterProgress] = useState<{
    current: number;
    total: number;
    startMinute: number;
    endMinute: number;
    title: string;
  } | null>(null);
  const [pendingChapterJob, setPendingChapterJob] = useState<PendingDocChapterJob | null>(null);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [generatedPlan, setGeneratedPlan] = useState<DocumentaryScriptPlan | null>(null);
  const [hasAppliedPlan, setHasAppliedPlan] = useState(false);

  const [topicHistory, setTopicHistory] = useState<DocumentaryTopicHistoryItem[]>(() =>
    loadTopicHistoryFromStorage()
  );
  const [showTopicHistory, setShowTopicHistory] = useState(false);
  const [topicHistorySearch, setTopicHistorySearch] = useState('');
  const [savedHistoryToast, setSavedHistoryToast] = useState(false);

  useEffect(() => {
    setIsCollapsed(complexity === 'beginner');
  }, [complexity]);

  useEffect(() => {
    if (expandSignal > 0) {
      setIsCollapsed(false);
    }
  }, [expandSignal]);

  const categories: Array<{
    id: DocumentaryCategory;
    label: string;
    icon: typeof Newspaper;
  }> = [
    { id: 'news', label: copy.docCatNews, icon: Newspaper },
    { id: 'historical', label: copy.docCatHistorical, icon: Landmark },
    { id: 'ufo', label: copy.docCatUfo, icon: Orbit },
    { id: 'crime', label: copy.docCatCrime, icon: ShieldAlert },
    { id: 'trending', label: copy.docCatTrending, icon: Flame },
  ];

  const subFocusOptions = useMemo(() => {
    if (category === 'news') {
      return [
        { id: 'all', label: copy.docNewsFocusAll },
        { id: 'tech', label: copy.docNewsFocusTech },
        { id: 'science', label: copy.docNewsFocusScience },
        { id: 'global', label: copy.docNewsFocusGlobal },
      ];
    }
    if (category === 'historical') {
      return [
        { id: 'all', label: copy.docHistFocusAll },
        { id: 'expedition', label: copy.docHistFocusExpedition },
        { id: 'coldwar', label: copy.docHistFocusColdWar },
        { id: 'ancient', label: copy.docHistFocusAncient },
      ];
    }
    if (category === 'ufo') {
      return [
        { id: 'all', label: copy.docUfoFocusAll },
        { id: 'radar', label: copy.docUfoFocusRadar },
        { id: 'declassified', label: copy.docUfoFocusDeclassified },
        { id: 'mass', label: copy.docUfoFocusMassSighting },
      ];
    }
    if (category === 'trending') {
      return [
        { id: 'all', label: copy.docTrendFocusAll },
        { id: 'ai_privacy', label: copy.docTrendFocusAiPrivacy },
        { id: 'internet_mystery', label: copy.docTrendFocusInternetMystery },
        { id: 'hidden_economy', label: copy.docTrendFocusHiddenEconomy },
      ];
    }
    return [];
  }, [category, copy]);

  const timeFilterOptions = useMemo<Array<{ id: DocumentaryTimePreset; label: string }>>(
    () => [
      { id: 'all', label: copy.docTimeAll },
      { id: 'recent_live', label: copy.docTimeRecent },
      { id: '2025_2026', label: copy.docTime2025_2026 },
      { id: '2020_2024', label: copy.docTime2020_2024 },
      { id: '2000_2019', label: copy.docTime2000_2019 },
      { id: '1950_1999', label: copy.docTime1950_1999 },
      { id: '1900_1949', label: copy.docTime1900_1949 },
      { id: 'ancient', label: copy.docTimeAncient },
      { id: 'custom', label: copy.docTimeCustomBtn },
    ],
    [copy]
  );

  const activeTimeBounds = useMemo(
    () => resolveTimeBounds(timePreset, yearFromInput, yearToInput),
    [timePreset, yearFromInput, yearToInput]
  );

  const activeTimeLabel = useMemo(() => {
    if (timePreset === 'all') return '';
    if (timePreset === 'custom') {
      const fromClean = normalizeNumeralDigits(yearFromInput).trim();
      const toClean = normalizeNumeralDigits(yearToInput).trim();
      if (fromClean && toClean) return `${fromClean}–${toClean}`;
      if (fromClean) return fromClean;
      if (toClean) return `<= ${toClean}`;
      return copy.docTimeCustomBtn;
    }
    return timeFilterOptions.find((o) => o.id === timePreset)?.label ?? '';
  }, [timePreset, yearFromInput, yearToInput, copy.docTimeCustomBtn, timeFilterOptions]);

  const currentTopics = searchResultTopics ?? topicsByCat[category] ?? [];
  const filteredTopics = useMemo(() => {
    let baseList = currentTopics;
    if (!searchResultTopics && subFocus !== 'all') {
      const matched = currentTopics.filter((t) => t.subTrack === subFocus);
      if (matched.length > 0) baseList = matched;
    }
    if (timePreset !== 'all' && activeTimeBounds) {
      return baseList.filter((t) => topicMatchesTimeBounds(t, timePreset, activeTimeBounds));
    }
    return baseList;
  }, [currentTopics, subFocus, searchResultTopics, timePreset, activeTimeBounds]);

  const bestPick = useMemo(() => {
    const rec = filteredTopics.find((t) => t.isRecommended);
    if (rec) return rec;
    return [...filteredTopics].sort((a, b) => (b.trendScore ?? 0) - (a.trendScore ?? 0))[0] ?? null;
  }, [filteredTopics]);

  const selectedTopic = useMemo(
    () =>
      selectedTopicId
        ? currentTopics.find((t) => t.id === selectedTopicId) ?? null
        : null,
    [currentTopics, selectedTopicId]
  );

  const getLocalizedTopicTitle = (topic: DocumentaryTopic) =>
    uiLang === 'fa' ? topic.titleFa : topic.titleEn;

  const applyTopicSelection = (topic: DocumentaryTopic) => {
    setSelectedTopicId(topic.id);
    setCustomTopic(getLocalizedTopicTitle(topic));
    setScriptError(null);
  };

  const recordTopicHistoryEntry = (opts: {
    topicTitle: string;
    topicHook?: string;
    cat: DocumentaryCategory;
    durationMinutes: number;
    speakerCount: 1 | 2 | 3;
    recommendedSurface?: DocumentaryScriptPlan['recommendedSurface'];
    plan?: DocumentaryScriptPlan;
  }) => {
    const cleanTitle = opts.topicTitle.trim();
    if (!cleanTitle) return;
    setTopicHistory((prev) => {
      const existing = prev.find(
        (h) =>
          h.topicTitle.trim() === cleanTitle &&
          h.durationMinutes === opts.durationMinutes &&
          h.category === opts.cat
      );
      const nextEntry: DocumentaryTopicHistoryItem = {
        id: existing?.id ?? `doctop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        topicTitle: cleanTitle,
        topicHook: opts.topicHook ?? existing?.topicHook,
        category: opts.cat,
        durationMinutes: opts.durationMinutes,
        speakerCount: opts.speakerCount,
        recommendedSurface: opts.recommendedSurface ?? existing?.recommendedSurface,
        createdAt: Date.now(),
        isPinned: existing?.isPinned ?? false,
        savedPlan: opts.plan ? sanitizePlanForHistory(opts.plan) : existing?.savedPlan,
      };
      const rest = prev.filter((h) => h.id !== nextEntry.id);
      const combined = [nextEntry, ...rest].sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
        return b.createdAt - a.createdAt;
      });
      const trimmed = combined.slice(0, 30);
      persistTopicHistoryToStorage(trimmed);
      return trimmed;
    });
  };

  const handleSaveCurrentToHistory = () => {
    const title = customTopic.trim();
    const duration = targetDurationMinutes ?? 3;
    if (!title) return;
    const matchesSelectedPreset =
      selectedTopic && (title === selectedTopic.titleFa || title === selectedTopic.titleEn);
    recordTopicHistoryEntry({
      topicTitle: title,
      topicHook: matchesSelectedPreset
        ? uiLang === 'fa'
          ? selectedTopic.hookFa
          : selectedTopic.hookEn
        : undefined,
      cat: category,
      durationMinutes: duration,
      speakerCount: speakerCountChoice,
      recommendedSurface: selectedTopic?.recommendedSurface,
      plan: generatedPlan ?? undefined,
    });
    setSavedHistoryToast(true);
    window.setTimeout(() => setSavedHistoryToast(false), 2400);
  };

  const handleRestoreHistoryItem = (item: DocumentaryTopicHistoryItem) => {
    setCategory(item.category);
    setSubFocus('all');
    setCustomTopic(item.topicTitle);
    const matchingTopic = (topicsByCat[item.category] ?? []).find(
      (t) => t.titleFa === item.topicTitle || t.titleEn === item.topicTitle
    );
    setSelectedTopicId(matchingTopic?.id ?? '');
    setTargetDurationMinutes(item.durationMinutes);
    setSpeakerCountChoice(item.speakerCount);
    setScriptError(null);
    if (item.savedPlan) {
      setGeneratedPlan(item.savedPlan);
      setHasAppliedPlan(false);
    } else {
      setGeneratedPlan(null);
    }
  };

  const handleTogglePinHistoryItem = (id: string) => {
    setTopicHistory((prev) => {
      const next = prev
        .map((h) => (h.id === id ? { ...h, isPinned: !h.isPinned } : h))
        .sort((a, b) => {
          if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
          return b.createdAt - a.createdAt;
        });
      persistTopicHistoryToStorage(next);
      return next;
    });
  };

  const handleDeleteHistoryItem = (id: string) => {
    setTopicHistory((prev) => {
      const next = prev.filter((h) => h.id !== id);
      persistTopicHistoryToStorage(next);
      return next;
    });
  };

  const handleClearTopicHistory = () => {
    setTopicHistory([]);
    persistTopicHistoryToStorage([]);
  };

  const handleClearTopicOnly = () => {
    setSelectedTopicId('');
    setCustomTopic('');
    setScriptError(null);
  };

  const handleClearTimeOnly = () => {
    setTargetDurationMinutes(null);
    setScriptError(null);
  };

  const handleClearTopicAndTime = () => {
    setSelectedTopicId('');
    setCustomTopic('');
    setTargetDurationMinutes(null);
    setGeneratedPlan(null);
    setPendingChapterJob(null);
    setHasAppliedPlan(false);
    setScriptError(null);
  };

  useEffect(() => {
    if (!selectedTopic) return;
    const trimmed = customTopic.trim();
    if (
      trimmed === selectedTopic.titleFa ||
      trimmed === selectedTopic.titleEn
    ) {
      setCustomTopic(uiLang === 'fa' ? selectedTopic.titleFa : selectedTopic.titleEn);
    }
  }, [uiLang, selectedTopic, customTopic]);

  const handleSelectCategory = (cat: DocumentaryCategory) => {
    setCategory(cat);
    setSubFocus('all');
    setSearchResultTopics(null);
    setActiveSearchQuery('');
    setGroundingSources([]);
    const nextList = topicsByCat[cat] ?? [];
    const top = nextList.find((t) => t.isRecommended) ?? nextList[0];
    if (top) applyTopicSelection(top);
  };

  const handleFetchOrSearchTopics = async (queryOverride?: string) => {
    const query = (queryOverride ?? '').trim();
    setLastQueryUsed(query);
    setIsFetchingTopics(true);
    setTopicError(null);
    try {
      const res = await postApiJson<{
        topics: DocumentaryTopic[];
        groundingSources?: Array<{ title: string; url: string }>;
      }>(
        '/api/documentary/topics',
        {
          category,
          subFocus,
          searchQuery: query || undefined,
          timePreset: timePreset !== 'all' ? timePreset : undefined,
          yearFrom:
            timePreset === 'custom' && yearFromInput.trim()
              ? normalizeNumeralDigits(yearFromInput).trim()
              : activeTimeBounds
                ? String(activeTimeBounds[0])
                : undefined,
          yearTo:
            timePreset === 'custom' && yearToInput.trim()
              ? normalizeNumeralDigits(yearToInput).trim()
              : activeTimeBounds
                ? String(activeTimeBounds[1])
                : undefined,
          timeLabel: activeTimeLabel || undefined,
          liveMode: true,
          lang: uiLang,
        },
        uiLang
      );
      if (Array.isArray(res.topics) && res.topics.length > 0) {
        if (query) {
          setSearchResultTopics(res.topics);
          setActiveSearchQuery(query);
        } else {
          setSearchResultTopics(null);
          setActiveSearchQuery('');
          setTopicsByCat((prev) => ({ ...prev, [category]: res.topics }));
        }
        setGroundingSources(Array.isArray(res.groundingSources) ? res.groundingSources : []);
        const top = res.topics.find((t) => t.isRecommended) ?? res.topics[0];
        if (top) applyTopicSelection(top);
      }
    } catch (err) {
      setTopicError(err instanceof Error ? err.message : 'Topic fetch failed');
    } finally {
      setIsFetchingTopics(false);
    }
  };

  const handleResetTimeFilter = () => {
    setTimePreset('all');
    setYearFromInput('');
    setYearToInput('');
  };

  const handleClearSearchResults = () => {
    setTopicSearchInput('');
    setActiveSearchQuery('');
    setSearchResultTopics(null);
    setGroundingSources([]);
    setTopicError(null);
    const nextList = topicsByCat[category] ?? [];
    const top = nextList.find((t) => t.isRecommended) ?? nextList[0];
    if (top) applyTopicSelection(top);
  };

  const runSequentialChapters = async (job: PendingDocChapterJob) => {
    const texts = [...job.completedTexts];
    const turns = [...job.completedTurns];
    const total = job.chapters.length;
    const wpm = PACE_DIRECTIVES[pace]?.wpm ?? 145;

    for (let idx = job.nextChapterIdx; idx < total; idx++) {
      const ch = job.chapters[idx];
      const startMinute = ch.startMinute ?? idx * 2;
      const endMinute = ch.endMinute ?? Math.min(targetDurationMinutes ?? total * 2, (idx + 1) * 2);
      setChapterProgress({
        current: idx + 1,
        total,
        startMinute,
        endMinute,
        title: ch.title,
      });

      const previousEnding =
        texts.length > 0 ? texts[texts.length - 1].slice(-450) : '';

      try {
        const chRes = await postApiJson<{
          text: string;
          turns?: Array<{ speaker: 'A' | 'B' | 'C'; text: string }>;
        }>(
          '/api/documentary/script-chapter',
          {
            topicTitle: job.topicTitle,
            topicHook: job.topicHook,
            lang: uiLang,
            pace,
            narrationFormat: job.outlinePlan.narrationFormat,
            speakerCount: job.outlinePlan.speakerCount || speakerCountChoice,
            chapterIndex: idx + 1,
            totalChapters: total,
            chapterTitle: ch.title,
            chapterFocus: ch.focus,
            wordBudget: ch.wordBudget || wpm * 2,
            previousEnding,
            speakerAName: job.outlinePlan.speakerAName,
            speakerBName: job.outlinePlan.speakerBName,
            speakerCName: job.outlinePlan.speakerCName,
          },
          uiLang,
          { timeoutMs: 55_000 }
        );

        if (job.outlinePlan.narrationFormat === 'dialogue' && chRes.turns?.length) {
          turns.push(...chRes.turns);
        }
        if (chRes.text?.trim()) {
          texts.push(chRes.text.trim());
        }

        // Update live plan preview incrementally after each 2-minute part finishes
        const assembledScript =
          job.outlinePlan.narrationFormat === 'dialogue' && turns.length > 0
            ? turns.map((t) => `${t.speaker}: ${t.text}`).join('\n\n')
            : texts.join('\n\n');

        const assembledPlan: DocumentaryScriptPlan = {
          ...job.outlinePlan,
          cleanVoiceoverScript: assembledScript,
          dialogueTurns: turns.length > 0 ? [...turns] : undefined,
        };
        setGeneratedPlan(assembledPlan);

        if (idx === total - 1) {
          recordTopicHistoryEntry({
            topicTitle: job.topicTitle,
            topicHook: job.topicHook,
            cat: category,
            durationMinutes: targetDurationMinutes ?? 3,
            speakerCount:
              job.outlinePlan.speakerCount === 3
                ? 3
                : job.outlinePlan.speakerCount === 2
                  ? 2
                  : 1,
            recommendedSurface: job.outlinePlan.recommendedSurface,
            plan: assembledPlan,
          });
        }
      } catch (chapterErr) {
        setPendingChapterJob({
          ...job,
          completedTexts: texts,
          completedTurns: turns,
          nextChapterIdx: idx,
        });
        throw chapterErr;
      }
    }

    setPendingChapterJob(null);
  };

  const handleGenerateDossier = async () => {
    const chosenTitle = customTopic.trim();
    if (!chosenTitle || !targetDurationMinutes || targetDurationMinutes < 1) return;

    const matchesSelectedPreset =
      selectedTopic &&
      (chosenTitle === selectedTopic.titleFa || chosenTitle === selectedTopic.titleEn);
    const topicHook = matchesSelectedPreset
      ? uiLang === 'fa'
        ? selectedTopic.hookFa
        : selectedTopic.hookEn
      : undefined;

    recordTopicHistoryEntry({
      topicTitle: chosenTitle,
      topicHook,
      cat: category,
      durationMinutes: targetDurationMinutes,
      speakerCount: speakerCountChoice,
      recommendedSurface: selectedTopic?.recommendedSurface,
    });

    setIsBuildingScript(true);
    setScriptError(null);
    setHasAppliedPlan(false);
    setPendingChapterJob(null);
    setChapterProgress(null);

    try {
      const outlineRes = await postApiJson<{ plan: DocumentaryScriptPlan }>(
        '/api/documentary/script-outline',
        {
          topicTitle: chosenTitle,
          topicHook,
          category,
          recommendedSurface: selectedTopic?.recommendedSurface ?? 'map-board',
          targetDurationMinutes,
          pace,
          lang: uiLang,
          narrationFormat: speakerCountChoice > 1 ? 'dialogue' : 'single',
          speakerCount: speakerCountChoice,
        },
        uiLang,
        { timeoutMs: 65_000 }
      );

      const outlinePlan: DocumentaryScriptPlan = {
        ...outlineRes.plan,
        sourceUrl:
          outlineRes.plan.sourceUrl ||
          (matchesSelectedPreset ? selectedTopic?.sourceUrl : undefined),
      };
      const chapters: DocumentaryChapterOutline[] =
        Array.isArray(outlinePlan.chapters) && outlinePlan.chapters.length > 0
          ? outlinePlan.chapters
          : [
              {
                order: 1,
                title: chosenTitle,
                focus: topicHook || chosenTitle,
                wordBudget: Math.max(150, targetDurationMinutes * (PACE_DIRECTIVES[pace]?.wpm ?? 145)),
                startMinute: 0,
                endMinute: targetDurationMinutes,
              },
            ];

      setGeneratedPlan({
        ...outlinePlan,
        cleanVoiceoverScript: '',
      });

      await runSequentialChapters({
        topicTitle: chosenTitle,
        topicHook,
        outlinePlan,
        chapters,
        completedTexts: [],
        completedTurns: [],
        nextChapterIdx: 0,
      });
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : 'Failed to generate dossier');
    } finally {
      setIsBuildingScript(false);
      setChapterProgress(null);
    }
  };

  const handleResumeRemainingChapters = async () => {
    if (!pendingChapterJob || isBuildingScript) return;
    setIsBuildingScript(true);
    setScriptError(null);
    try {
      await runSequentialChapters(pendingChapterJob);
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : 'Failed to resume remaining segments');
    } finally {
      setIsBuildingScript(false);
      setChapterProgress(null);
    }
  };

  // Reformat already-generated plan immediately if user changes 1 / 2 / 3 speaker choice after generating
  const handleSelectSpeakerChoice = (nextCount: 1 | 2 | 3) => {
    setSpeakerCountChoice(nextCount);
    if (!generatedPlan) return;

    if (nextCount === 1) {
      const plain =
        generatedPlan.dialogueTurns && generatedPlan.dialogueTurns.length > 0
          ? generatedPlan.dialogueTurns.map((t) => t.text).join('\n\n')
          : generatedPlan.cleanVoiceoverScript;
      setGeneratedPlan({
        ...generatedPlan,
        narrationFormat: 'single',
        speakerCount: 1,
        cleanVoiceoverScript: plain,
      });
    } else {
      const baseText =
        generatedPlan.dialogueTurns && generatedPlan.dialogueTurns.length > 0
          ? generatedPlan.dialogueTurns.map((t) => t.text).join('\n\n')
          : generatedPlan.cleanVoiceoverScript;
      const splitTurns = splitTextIntoDialogueTurns(baseText, nextCount);
      const turnsFormatted = splitTurns.map((t) => ({
        speaker: t.speaker,
        text: t.text,
      }));
      setGeneratedPlan({
        ...generatedPlan,
        narrationFormat: 'dialogue',
        speakerCount: nextCount,
        dialogueTurns: turnsFormatted,
        cleanVoiceoverScript: turnsFormatted.map((t) => `${t.speaker}: ${t.text}`).join('\n\n'),
      });
    }
    setHasAppliedPlan(false);
  };

  const plannedPartsPreview = useMemo(() => {
    if (!generatedPlan) return [];
    const wpm = PACE_DIRECTIVES[pace].wpm;
    if (generatedPlan.narrationFormat === 'dialogue' && generatedPlan.dialogueTurns?.length) {
      return splitDialogueTurnsIntoMaxTwoMinuteBatches(generatedPlan.dialogueTurns, wpm, 90).map(
        (batch, i) => ({
          index: i + 1,
          text: batch.map((b) => b.text).join(' '),
          wordCount: batch.reduce((s, b) => s + b.text.trim().split(/\s+/).length, 0),
        })
      );
    }
    if (!generatedPlan.cleanVoiceoverScript.trim()) return [];
    return splitScriptIntoMaxTwoMinuteParts(generatedPlan.cleanVoiceoverScript, wpm, 90).map(
      (part, i) => ({
        index: i + 1,
        text: part,
        wordCount: part.trim().split(/\s+/).length,
      })
    );
  }, [generatedPlan, pace]);

  const generatedStats = useMemo(() => {
    if (!generatedPlan) return { totalWords: 0, estMinutes: 0 };
    const totalWords = plannedPartsPreview.reduce((acc, p) => acc + p.wordCount, 0);
    const wpm = PACE_DIRECTIVES[pace].wpm || 145;
    const estMinutes = totalWords > 0 ? Math.max(1, Math.round(totalWords / wpm)) : 0;
    return { totalWords, estMinutes };
  }, [generatedPlan, plannedPartsPreview, pace]);

  const activeWizardStep = hasAppliedPlan
    ? 3
    : generatedPlan && plannedPartsPreview.length > 0
      ? 2
      : 1;
  const showDetailFilters = complexity === 'advanced' || showAdvancedFilters;
  const canGenerate =
    !isBuildingScript &&
    customTopic.trim().length > 0 &&
    targetDurationMinutes !== null &&
    targetDurationMinutes >= 1;

  return (
    <section id="stage-1-topic-picker" className="studio-card overflow-hidden">
      {/* Guided Wizard Header */}
      <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="w-5 h-5 studio-accent-text shrink-0" />
            <h2 className="text-base sm:text-lg font-bold studio-ink">
              {copy.docStage1Title}
            </h2>
            <span className="text-xs font-bold studio-accent-text">
              · {copy.docStage1Badge}
            </span>
          </div>
          <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
            {copy.docStage1Subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCollapsed((v) => !v)}
          aria-expanded={!isCollapsed}
          className="min-h-[44px] px-4 rounded-xl border studio-border studio-surface-muted text-xs sm:text-sm font-semibold studio-ink hover:border-[var(--studio-accent)] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <span>
            {isCollapsed
              ? uiLang === 'fa'
                ? 'باز کردن راهنمای مستند'
                : 'Open Documentary Wizard'
              : uiLang === 'fa'
                ? 'جمع کردن راهنما'
                : 'Collapse Wizard'}
          </span>
          {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {!isCollapsed && (
        <div className="p-4 sm:p-6 space-y-5">
          {/* 3-Step Guided Wizard Progress Bar */}
          <ol
            aria-label={uiLang === 'fa' ? 'مراحل ساخت مستند' : 'Documentary creation steps'}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
          >
            {[
              { step: 1, label: copy.wizardStep1Label },
              { step: 2, label: copy.wizardStep2Label },
              { step: 3, label: copy.wizardStep3Label },
            ].map((st) => {
              const isCurrent = activeWizardStep === st.step;
              const isDone = activeWizardStep > st.step;
              return (
                <li
                  key={st.step}
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-bold ${
                    isCurrent
                      ? 'studio-accent-soft'
                      : isDone
                        ? 'studio-success-soft'
                        : 'studio-border studio-surface-muted studio-ink-muted'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs shrink-0 ${
                      isCurrent
                        ? 'studio-accent-bg'
                        : isDone
                          ? 'bg-[var(--studio-success)] text-white'
                          : 'studio-surface studio-ink border studio-border'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : st.step}
                  </span>
                  <span className="truncate">{st.label}</span>
                </li>
              );
            })}
          </ol>

          {/* Categories + Topic Actions */}
          <div className="rounded-xl border studio-border studio-surface-muted p-3.5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'studio-accent-bg border-transparent shadow-xs'
                        : 'studio-border studio-surface studio-ink hover:border-[var(--studio-accent)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Unified Live Web Search + Single Smart Discovery Toolbar */}
            <div className="pt-2.5 border-t studio-border-subtle space-y-2.5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (topicSearchInput.trim()) {
                      void handleFetchOrSearchTopics(topicSearchInput);
                    }
                  }}
                  className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0"
                >
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 studio-ink-subtle absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="doc-topic-search-input"
                      type="search"
                      dir="auto"
                      value={topicSearchInput}
                      onChange={(e) => setTopicSearchInput(e.target.value)}
                      placeholder={copy.docSearchPlaceholder}
                      className="w-full min-h-[44px] ps-9 pe-9 rounded-xl border studio-border studio-surface text-xs sm:text-sm studio-ink"
                    />
                    {topicSearchInput && (
                      <button
                        type="button"
                        aria-label={uiLang === 'fa' ? 'پاک کردن جستجو' : 'Clear search'}
                        onClick={() => {
                          if (activeSearchQuery) {
                            handleClearSearchResults();
                          } else {
                            setTopicSearchInput('');
                          }
                        }}
                        className="absolute end-2 top-1/2 -translate-y-1/2 min-w-[28px] min-h-[28px] rounded-lg studio-ink-muted hover:studio-ink inline-flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isFetchingTopics || !topicSearchInput.trim()}
                    className="min-h-[44px] px-4 rounded-xl studio-accent-bg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {isFetchingTopics && lastQueryUsed ? (
                      <LoaderCircle className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Search className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {isFetchingTopics && lastQueryUsed
                        ? copy.docSearchingBtn
                        : copy.docSearchBtn}
                    </span>
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleFetchOrSearchTopics('')}
                    disabled={isFetchingTopics}
                    className="min-h-[44px] px-4 rounded-xl border studio-accent-soft text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {isFetchingTopics && !lastQueryUsed ? (
                      <LoaderCircle className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {category === 'news'
                        ? copy.docStage1LiveNewsBtn
                        : category === 'trending'
                          ? copy.docStage1TrendingLiveBtn
                          : copy.docStage1Refresh5Btn}
                    </span>
                  </button>

                  {complexity === 'beginner' && (
                    <button
                      type="button"
                      onClick={() => setShowAdvancedFilters((v) => !v)}
                      aria-expanded={showAdvancedFilters}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        showAdvancedFilters || timePreset !== 'all' || subFocus !== 'all'
                          ? 'studio-accent-soft'
                          : 'studio-border studio-surface studio-ink-muted hover:studio-ink'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>{copy.docFiltersToggleBtn}</span>
                      {(timePreset !== 'all' || subFocus !== 'all') && (
                        <span className="w-2 h-2 rounded-full bg-[var(--studio-accent)] shrink-0" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {(activeSearchQuery || timePreset !== 'all' || groundingSources.length > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs studio-ink-muted pt-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                    {activeSearchQuery && (
                      <>
                        <span className="font-bold studio-ink">
                          {copy.docSearchResultsFor} «{activeSearchQuery}»
                        </span>
                        <button
                          type="button"
                          onClick={handleClearSearchResults}
                          className="font-semibold studio-accent-text hover:underline cursor-pointer"
                        >
                          ({copy.docSearchClearReset})
                        </button>
                      </>
                    )}
                    {timePreset !== 'all' && activeTimeLabel && (
                      <span className="inline-flex items-center gap-1.5 font-semibold studio-accent-text">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>{activeTimeLabel}</span>
                        <button
                          type="button"
                          onClick={handleResetTimeFilter}
                          className="hover:underline text-[var(--studio-ink-muted)] cursor-pointer"
                        >
                          ({copy.docTimeResetBtn})
                        </button>
                      </span>
                    )}
                    {groundingSources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold studio-ink-subtle">
                          {copy.docGroundedSourcesLabel}
                        </span>
                        {groundingSources.slice(0, 4).map((src, i) => (
                          <a
                            key={`${src.url}-${i}`}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 studio-accent-text hover:underline max-w-[200px] truncate"
                          >
                            <span className="truncate">{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {showDetailFilters && (
              <div className="space-y-2.5 pt-2.5 border-t studio-border-subtle">
                {subFocusOptions.length > 0 && !activeSearchQuery && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {subFocusOptions.map((opt) => {
                      const active = subFocus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSubFocus(opt.id)}
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'studio-accent-soft'
                              : 'studio-border studio-surface studio-ink-muted hover:text-[var(--studio-ink)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Time & Year Filter */}
                <div className="space-y-2 pt-2 border-t studio-border-subtle">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold studio-ink inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 studio-accent-text shrink-0" />
                      <span>{copy.docTimeFilterLabel}</span>
                    </span>

                    {timePreset !== 'all' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {timePreset !== 'custom' && (
                          <button
                            type="button"
                            onClick={() => void handleFetchOrSearchTopics(activeSearchQuery)}
                            disabled={isFetchingTopics}
                            className="min-h-[30px] px-2.5 rounded-lg studio-accent-bg text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {isFetchingTopics ? (
                              <LoaderCircle className="w-3 h-3 animate-spin shrink-0" />
                            ) : (
                              <Sparkles className="w-3 h-3 shrink-0" />
                            )}
                            <span>{copy.docTimeApplyFetchBtn}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleResetTimeFilter}
                          className="min-h-[30px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink-muted hover:text-[var(--studio-danger)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>{copy.docTimeResetBtn}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {timeFilterOptions.map((opt) => {
                      const active = timePreset === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTimePreset(opt.id)}
                          className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'studio-accent-soft'
                              : 'studio-border studio-surface studio-ink-muted hover:text-[var(--studio-ink)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {timePreset === 'custom' && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="auto"
                          aria-label={copy.docYearFromPlaceholder}
                          value={yearFromInput}
                          onChange={(e) => setYearFromInput(e.target.value)}
                          placeholder={copy.docYearFromPlaceholder}
                          className="w-full sm:w-44 min-h-[40px] px-3 rounded-xl border studio-border studio-surface text-xs sm:text-sm font-mono tabular-nums studio-ink"
                        />
                        <span className="text-xs studio-ink-subtle font-bold">—</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="auto"
                          aria-label={copy.docYearToPlaceholder}
                          value={yearToInput}
                          onChange={(e) => setYearToInput(e.target.value)}
                          placeholder={copy.docYearToPlaceholder}
                          className="w-full sm:w-44 min-h-[40px] px-3 rounded-xl border studio-border studio-surface text-xs sm:text-sm font-mono tabular-nums studio-ink"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleFetchOrSearchTopics(activeSearchQuery)}
                        disabled={isFetchingTopics || (!yearFromInput.trim() && !yearToInput.trim())}
                        className="min-h-[40px] px-4 rounded-xl studio-accent-bg text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {isFetchingTopics ? (
                          <LoaderCircle className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{copy.docTimeApplyFetchBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {topicError && (
            <div
              className="rounded-xl studio-alert-error px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3"
              role="alert"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">{topicError}</div>
                  <div className="text-xs opacity-90">{copy.errorRecoveryHint}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleFetchOrSearchTopics(lastQueryUsed)}
                disabled={isFetchingTopics}
                className="min-h-[40px] px-3.5 rounded-xl border border-current bg-white/80 dark:bg-black/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{uiLang === 'fa' ? 'تلاش مجدد' : 'Retry'}</span>
              </button>
            </div>
          )}

          {/* Best Audience Pick Banner */}
          {bestPick && (() => {
            const bestScore = bestPick.trendScore ?? 92;
            const bestMult =
              bestPick.trendMultiplier ??
              Number((1.4 + (bestScore - 72) * 0.095).toFixed(1));
            const bestVolume =
              uiLang === 'fa' ? bestPick.trendVolumeFa : bestPick.trendVolumeEn;
            const bestWindow =
              uiLang === 'fa' ? bestPick.trendWindowFa : bestPick.trendWindowEn;
            return (
              <div className="rounded-2xl border studio-highlight-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="w-4 h-4 shrink-0" />
                      <span>{copy.docBestPickBannerTitle}</span>
                    </span>
                    <span className="tabular-nums font-mono studio-accent-text">
                      · {copy.docTrendScoreLabel}: {bestScore}/100
                    </span>
                    <span className="tabular-nums font-mono font-extrabold studio-accent-text">
                      · {copy.docTrendRatioLabel}: {bestMult}×
                    </span>
                    {bestWindow && (
                      <span className="text-xs font-normal studio-ink-muted">
                        · {bestWindow}
                      </span>
                    )}
                  </div>
                  <div className="text-sm sm:text-base font-extrabold studio-ink">
                    {uiLang === 'fa' ? bestPick.titleFa : bestPick.titleEn}
                  </div>
                  <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
                    {uiLang === 'fa'
                      ? bestPick.recommendReasonFa || bestPick.hookFa
                      : bestPick.recommendReasonEn || bestPick.hookEn}
                  </p>
                  {bestVolume && (
                    <div className="text-[11px] font-mono tabular-nums studio-ink-subtle">
                      {bestVolume}
                      {bestPick.groundedSourcesCount ? (
                        <span>
                          {' '}
                          · {bestPick.groundedSourcesCount} {copy.docTrendSourcesUnit}
                        </span>
                      ) : null}
                    </div>
                  )}
                  {uiLang === 'en' && bestPick.titleFa && bestPick.titleFa !== bestPick.titleEn && (
                    <div
                      dir="rtl"
                      className="pt-2 mt-1 border-t studio-border-subtle space-y-0.5 text-right"
                    >
                      <div className="text-xs font-bold studio-ink">
                        {bestPick.titleFa}
                      </div>
                      {(bestPick.recommendReasonFa || bestPick.hookFa) && (
                        <div className="text-[11px] studio-ink-muted leading-relaxed">
                          {bestPick.recommendReasonFa || bestPick.hookFa}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => applyTopicSelection(bestPick)}
                  className="min-h-[44px] px-4 rounded-xl studio-accent-bg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{copy.docSelectBestPickBtn}</span>
                </button>
              </div>
            );
          })()}

          {/* Comparative Trend Summary Row Across Displayed Topics */}
          {filteredTopics.length > 0 && (() => {
            const topTopic = [...filteredTopics].sort(
              (a, b) => (b.trendMultiplier ?? 0) - (a.trendMultiplier ?? 0)
            )[0];
            const peakScore = topTopic?.trendScore ?? 92;
            const peakMult =
              topTopic?.trendMultiplier ??
              Number((1.4 + (peakScore - 72) * 0.095).toFixed(1));
            return (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs studio-ink-muted px-1">
                <span className="font-mono tabular-nums">
                  {copy.docTrendPeakLabel}{' '}
                  <strong className="studio-accent-text">{peakMult}×</strong> ({peakScore}/100)
                </span>
                {groundingSources.length > 0 && (
                  <span className="font-mono tabular-nums studio-ink-subtle">
                    {groundingSources.length} {copy.docTrendSourcesUnit}
                  </span>
                )}
              </div>
            );
          })()}

          {/* 5 Curated / Searched Topic Cards */}
          {filteredTopics.length === 0 ? (
            <div className="rounded-2xl border studio-border studio-surface-muted p-5 text-center space-y-3">
              <div className="space-y-1">
                <div className="text-sm font-bold studio-ink flex items-center justify-center gap-2">
                  <Calendar className="w-4 h-4 studio-accent-text shrink-0" />
                  <span>{copy.docTimeNoLocalMatchTitle}</span>
                </div>
                <p className="text-xs sm:text-sm studio-ink-muted max-w-xl mx-auto">
                  {copy.docTimeNoLocalMatchHint}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleFetchOrSearchTopics(activeSearchQuery)}
                  disabled={isFetchingTopics}
                  className="min-h-[42px] px-4 rounded-xl studio-accent-bg text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isFetchingTopics ? (
                    <LoaderCircle className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 shrink-0" />
                  )}
                  <span>{copy.docTimeApplyFetchBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetTimeFilter}
                  className="min-h-[42px] px-4 rounded-xl border studio-border studio-surface text-xs sm:text-sm font-semibold studio-ink hover:border-[var(--studio-accent)] cursor-pointer"
                >
                  {copy.docTimeResetBtn}
                </button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredTopics.map((topic) => {
              const trimmedCustom = customTopic.trim();
              const isSelected =
                selectedTopicId === topic.id &&
                (trimmedCustom === topic.titleFa || trimmedCustom === topic.titleEn);
              const score = topic.trendScore ?? 88;
              const mult =
                topic.trendMultiplier ?? Number((1.4 + (score - 72) * 0.095).toFixed(1));
              const windowLabel =
                uiLang === 'fa' ? topic.trendWindowFa : topic.trendWindowEn;
              const volumeLabel =
                uiLang === 'fa' ? topic.trendVolumeFa : topic.trendVolumeEn;
              return (
                <div
                  key={topic.id}
                  className={`rounded-2xl border p-4 transition-colors flex flex-col justify-between gap-3 min-h-[140px] ${
                    isSelected
                      ? 'studio-accent-soft ring-2 ring-[var(--studio-accent)]/25'
                      : 'studio-border studio-surface hover:border-[var(--studio-accent)]'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => applyTopicSelection(topic)}
                    className="text-start space-y-2 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums studio-ink-subtle">
                      <span className="studio-accent-text font-bold truncate">
                        {topic.eraOrYear}
                        {windowLabel ? ` · ${windowLabel}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-extrabold studio-accent-text">{mult}×</span>
                        <span>{score}/100</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 studio-accent-text shrink-0" />
                        )}
                      </div>
                    </div>

                    {/* Comparative Trend Ratio Bar */}
                    <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[var(--studio-accent)]"
                        style={{ width: `${Math.max(25, Math.min(100, score))}%` }}
                      />
                    </div>

                    <h3 className="text-sm sm:text-base font-bold studio-ink leading-snug">
                      {uiLang === 'fa' ? topic.titleFa : topic.titleEn}
                    </h3>
                    <p className="text-xs sm:text-sm studio-ink-muted line-clamp-2 leading-relaxed">
                      {uiLang === 'fa' ? topic.hookFa : topic.hookEn}
                    </p>
                    {volumeLabel && (
                      <div className="text-[11px] font-mono tabular-nums studio-ink-subtle line-clamp-1">
                        {volumeLabel}
                      </div>
                    )}
                    {uiLang === 'en' && topic.titleFa && topic.titleFa !== topic.titleEn && (
                      <div
                        dir="rtl"
                        className="pt-2 mt-1 border-t studio-border-subtle space-y-0.5 text-right"
                      >
                        <div className="text-xs font-bold studio-ink leading-snug">
                          {topic.titleFa}
                        </div>
                        {topic.hookFa && (
                          <div className="text-[11px] studio-ink-muted line-clamp-2 leading-relaxed">
                            {topic.hookFa}
                          </div>
                        )}
                      </div>
                    )}
                  </button>

                  <div className="text-xs studio-ink-subtle pt-2 border-t studio-border-subtle flex items-center justify-between gap-2">
                    <span className="truncate">
                      {topic.sourceLabel || topic.recommendedSurface}
                      {topic.groundedSourcesCount ? (
                        <span className="font-mono tabular-nums">
                          {' '}
                          · {topic.groundedSourcesCount} {copy.docTrendSourcesUnit}
                        </span>
                      ) : null}
                    </span>
                    {topic.sourceUrl && (
                      <a
                        href={topic.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 studio-accent-text hover:underline font-semibold shrink-0"
                        title={topic.sourceUrl}
                      >
                        <span>{uiLang === 'fa' ? 'منبع' : 'Source'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}

          {/* Step 2 Settings: Custom Topic + Clearable Duration + Topic History + Speaker Format */}
          <div className="rounded-2xl border studio-border studio-surface-muted p-4 space-y-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="doc-custom-topic-input"
                  className="block text-xs sm:text-sm font-bold studio-ink"
                >
                  {copy.docStage1SelectedLabel}
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-expanded={showTopicHistory}
                    onClick={() => setShowTopicHistory((v) => !v)}
                    className={`min-h-[34px] px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      showTopicHistory
                        ? 'studio-accent-soft'
                        : 'studio-border studio-surface studio-ink hover:border-[var(--studio-accent)]'
                    }`}
                  >
                    <History className="w-3.5 h-3.5 studio-accent-text shrink-0" />
                    <span>{copy.docTopicHistoryBtn}</span>
                    {topicHistory.length > 0 && (
                      <span className="font-mono tabular-nums studio-accent-text">
                        ({topicHistory.length})
                      </span>
                    )}
                  </button>

                  {customTopic.trim() && (
                    <button
                      type="button"
                      onClick={handleSaveCurrentToHistory}
                      className="min-h-[34px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink hover:border-[var(--studio-accent)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5 studio-accent-text" />
                      <span>
                        {savedHistoryToast ? copy.docTopicHistorySavedMsg : copy.docTopicHistorySaveBtn}
                      </span>
                    </button>
                  )}

                  {customTopic.trim() && (
                    <button
                      type="button"
                      onClick={handleClearTopicOnly}
                      className="min-h-[34px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink-muted hover:text-[var(--studio-danger)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{copy.docClearTopicBtn}</span>
                    </button>
                  )}
                  {(customTopic.trim() || targetDurationMinutes !== null || generatedPlan) && (
                    <button
                      type="button"
                      onClick={handleClearTopicAndTime}
                      className="min-h-[34px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink-muted hover:text-[var(--studio-danger)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>{copy.docClearAllBtn}</span>
                    </button>
                  )}
                </div>
              </div>

              {showTopicHistory && (
                <div className="mb-3 rounded-xl border studio-border studio-surface p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs sm:text-sm font-bold studio-ink flex items-center gap-1.5">
                      <Clock className="w-4 h-4 studio-accent-text shrink-0" />
                      <span>{copy.docTopicHistoryTitle}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {topicHistory.length > 4 && (
                        <input
                          type="search"
                          dir="auto"
                          value={topicHistorySearch}
                          onChange={(e) => setTopicHistorySearch(e.target.value)}
                          placeholder={uiLang === 'fa' ? 'جستجوی موضوع...' : 'Filter topics...'}
                          className="min-h-[34px] px-2.5 rounded-lg border studio-border studio-canvas text-xs studio-ink w-40"
                        />
                      )}
                      {topicHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearTopicHistory}
                          className="min-h-[34px] px-2.5 rounded-lg border studio-border text-xs font-semibold text-[var(--studio-danger)] hover:bg-[var(--studio-danger-soft)] cursor-pointer"
                        >
                          {copy.docTopicHistoryClearAll}
                        </button>
                      )}
                    </div>
                  </div>

                  {topicHistory.length === 0 ? (
                    <p className="text-xs studio-ink-muted py-2">{copy.docTopicHistoryEmpty}</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pe-1">
                      {topicHistory
                        .filter((item) =>
                          topicHistorySearch.trim()
                            ? item.topicTitle
                                .toLowerCase()
                                .includes(topicHistorySearch.trim().toLowerCase())
                            : true
                        )
                        .map((item) => {
                          const catLabel =
                            categories.find((c) => c.id === item.category)?.label ?? item.category;
                          const dateStr = new Date(item.createdAt).toLocaleDateString(
                            uiLang === 'fa' ? 'fa-IR' : 'en-US',
                            { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                          );
                          return (
                            <div
                              key={item.id}
                              className="rounded-xl border studio-border studio-canvas px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="text-xs sm:text-sm font-bold studio-ink truncate">
                                  {item.topicTitle}
                                </div>
                                <div className="text-xs studio-ink-subtle flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                                  <span>{catLabel}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono font-semibold studio-accent-text">
                                    {item.durationMinutes} {uiLang === 'fa' ? 'دقیقه' : 'min'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {item.speakerCount === 1
                                      ? copy.docFormatSingle
                                      : item.speakerCount === 2
                                        ? copy.docFormatDialogue
                                        : copy.docFormatThreeSpeaker}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{dateStr}</span>
                                  {item.savedPlan?.cleanVoiceoverScript && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="studio-accent-text font-semibold">
                                        {copy.docTopicHistoryHasPlan}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleRestoreHistoryItem(item)}
                                  className="min-h-[34px] px-3 rounded-lg studio-accent-soft border text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>{copy.docTopicHistoryRestoreBtn}</span>
                                </button>
                                <button
                                  type="button"
                                  aria-label={uiLang === 'fa' ? 'سنجاق کردن' : 'Pin topic'}
                                  aria-pressed={Boolean(item.isPinned)}
                                  onClick={() => handleTogglePinHistoryItem(item.id)}
                                  className={`min-h-[34px] min-w-[34px] rounded-lg border inline-flex items-center justify-center cursor-pointer ${
                                    item.isPinned
                                      ? 'studio-highlight-soft'
                                      : 'studio-border studio-surface studio-ink-muted hover:studio-ink'
                                  }`}
                                >
                                  <Bookmark className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={copy.historyDelete}
                                  onClick={() => handleDeleteHistoryItem(item.id)}
                                  className="min-h-[34px] min-w-[34px] rounded-lg border studio-border studio-surface text-[var(--studio-danger)] hover:bg-[var(--studio-danger-soft)] inline-flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              <input
                id="doc-custom-topic-input"
                type="text"
                dir="auto"
                value={customTopic}
                onChange={(e) => {
                  setCustomTopic(e.target.value);
                  if (!e.target.value.trim()) setSelectedTopicId('');
                }}
                placeholder={copy.docCustomTopicPlaceholder}
                className="w-full min-h-[48px] px-3.5 rounded-xl border studio-border studio-surface text-sm sm:text-base studio-ink"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <label htmlFor="doc-duration-range" className="font-bold studio-ink">
                    {copy.docDurationLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-bold studio-accent-text">
                      {targetDurationMinutes !== null
                        ? `${targetDurationMinutes} ${uiLang === 'fa' ? 'دقیقه' : 'min'}`
                        : uiLang === 'fa'
                          ? 'پاک‌شده'
                          : 'Cleared'}
                    </span>
                    {targetDurationMinutes !== null && (
                      <button
                        type="button"
                        onClick={handleClearTimeOnly}
                        className="min-h-[30px] px-2 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink-muted hover:text-[var(--studio-danger)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>{copy.docClearTimeBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
                <input
                  id="doc-duration-range"
                  type="range"
                  min={1}
                  max={20}
                  step={1}
                  value={targetDurationMinutes ?? 0}
                  onChange={(e) => setTargetDurationMinutes(Math.max(1, Number(e.target.value)))}
                  className="w-full accent-[var(--studio-accent)] cursor-pointer h-6"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {DURATION_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={targetDurationMinutes === m}
                      onClick={() => setTargetDurationMinutes(m)}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-bold cursor-pointer border ${
                        targetDurationMinutes === m
                          ? 'studio-accent-bg border-transparent'
                          : 'studio-border studio-surface studio-ink-muted hover:studio-ink'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={20}
                    aria-label={uiLang === 'fa' ? 'عدد دقیق دقیقه' : 'Exact minutes'}
                    placeholder={uiLang === 'fa' ? 'دقیقه' : 'min'}
                    value={targetDurationMinutes ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (!raw.trim()) {
                        setTargetDurationMinutes(null);
                        return;
                      }
                      const num = Math.max(1, Math.min(20, Number(raw) || 1));
                      setTargetDurationMinutes(num);
                    }}
                    className="w-20 min-h-[38px] px-2 rounded-lg border studio-border studio-surface text-xs font-mono text-center studio-ink"
                  />
                </div>
              </div>

              <div className="lg:col-span-4 space-y-2">
                <span className="block text-xs sm:text-sm font-bold studio-ink">
                  {copy.docFormatLabel}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { count: 1 as const, label: copy.docFormatSingle },
                    { count: 2 as const, label: copy.docFormatDialogue },
                    { count: 3 as const, label: copy.docFormatThreeSpeaker },
                  ].map((item) => (
                    <button
                      key={item.count}
                      type="button"
                      aria-pressed={speakerCountChoice === item.count}
                      onClick={() => handleSelectSpeakerChoice(item.count)}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        speakerCountChoice === item.count
                          ? 'studio-accent-soft'
                          : 'studio-border studio-surface studio-ink-muted'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  onClick={handleGenerateDossier}
                  disabled={!canGenerate}
                  className="w-full studio-btn-primary px-4 rounded-xl studio-accent-bg text-sm font-bold gap-2 shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isBuildingScript ? (
                    <LoaderCircle className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {isBuildingScript && chapterProgress
                      ? uiLang === 'fa'
                        ? `بخش ${chapterProgress.current}/${chapterProgress.total}`
                        : `Part ${chapterProgress.current}/${chapterProgress.total}`
                      : isBuildingScript
                        ? copy.docBuildingScript
                        : copy.docBuildScriptBtn}
                  </span>
                </button>
              </div>
            </div>

            {isBuildingScript && chapterProgress && (
              <div className="rounded-xl border studio-accent-soft p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
                  <span>
                    {uiLang === 'fa'
                      ? `در حال نگارش بخش ${chapterProgress.current} از ${chapterProgress.total} (دقیقه ${chapterProgress.startMinute} تا ${chapterProgress.endMinute}): ${chapterProgress.title}`
                      : `Writing 90s chapter ${chapterProgress.current} of ${chapterProgress.total} (min ${chapterProgress.startMinute}–${chapterProgress.endMinute}): ${chapterProgress.title}`}
                  </span>
                  <span className="font-mono tabular-nums">
                    {Math.round((chapterProgress.current / chapterProgress.total) * 100)}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[var(--studio-accent)] transition-all duration-300"
                    style={{
                      width: `${Math.max(8, Math.round((chapterProgress.current / chapterProgress.total) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {scriptError && (
            <div
              className="rounded-xl studio-alert-error px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3"
              role="alert"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">{scriptError}</div>
                  <div className="text-xs opacity-90">{copy.errorRecoveryHint}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {pendingChapterJob && (
                  <button
                    type="button"
                    onClick={handleResumeRemainingChapters}
                    disabled={isBuildingScript}
                    className="min-h-[40px] px-3.5 rounded-xl border border-current bg-white/90 dark:bg-black/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{copy.docResumeChaptersBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleGenerateDossier}
                  disabled={!canGenerate}
                  className="min-h-[40px] px-3.5 rounded-xl border border-current bg-white/80 dark:bg-black/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{uiLang === 'fa' ? 'شروع مجدد' : 'Restart'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Generated Plan Preview + Primary Teal Transfer Button */}
          {generatedPlan && plannedPartsPreview.length > 0 && (
            <div className="rounded-2xl border border-[var(--studio-success)] studio-surface p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold studio-accent-text flex items-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    <span>{copy.docStorySummaryLabel}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold studio-ink">
                    {uiLang === 'fa' ? generatedPlan.storyTitleFa : generatedPlan.storyTitleEn}
                  </h3>
                  {uiLang === 'en' &&
                    generatedPlan.storyTitleFa &&
                    generatedPlan.storyTitleFa !== generatedPlan.storyTitleEn && (
                      <div dir="rtl" className="text-xs sm:text-sm font-bold studio-ink-muted">
                        {generatedPlan.storyTitleFa}
                      </div>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg studio-success-soft border">
                    {generatedStats.totalWords.toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US')}{' '}
                    {copy.wordCountUnit} (~{generatedStats.estMinutes}{' '}
                    {uiLang === 'fa' ? 'دقیقه' : 'min'})
                  </span>
                  <span className="studio-ink-muted">
                    {plannedPartsPreview.length} {copy.docSequentialPartsBadge}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs sm:text-sm font-bold studio-ink">
                  {copy.docSequentialPlanTitle}
                </div>
                <p className="text-xs studio-ink-subtle">{copy.docSequentialPlanHint}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pe-1">
                  {plannedPartsPreview.map((p) => (
                    <div
                      key={p.index}
                      className="rounded-xl border studio-border studio-surface-muted p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono tabular-nums studio-accent-text font-bold">
                        <span>PART #{String(p.index).padStart(2, '0')}</span>
                        <span>
                          {p.wordCount} {copy.wordCountUnit}
                        </span>
                      </div>
                      <p className="studio-ink-muted line-clamp-2 leading-relaxed">{p.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setHasAppliedPlan(true);
                  onApplyPlan(generatedPlan, category);
                }}
                className="w-full studio-btn-success px-5 rounded-xl text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <Check className="w-5 h-5 shrink-0" />
                <span>
                  {generatedPlan.narrationFormat === 'dialogue'
                    ? copy.docTransferDialogueBtn
                    : copy.docUseCleanScriptBtn}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
