export type UiLanguage = 'fa' | 'en';
export type UiComplexity = 'beginner' | 'advanced';
export type StudioMode = 'single' | 'dialogue' | 'literary';
export type StudioTab =
  | 'studio'
  | 'projects'
  | 'voices'
  | 'favorites'
  | 'visuals'
  | 'extractor'
  | 'history'
  | 'reports'
  | 'help';

export type ThemeId =
  | 'daylight'
  | 'midnight'
  | 'editorial'
  | 'graphite'
  | 'nordic'
  | 'studio-golden-grid';

export type FontScale = 'standard' | 'large' | 'xlarge';
export type TextDirectionMode = 'auto' | 'rtl' | 'ltr';
export type LanguageHint = 'auto' | 'fa' | 'en';

export type ToneId =
  | 'natural'
  | 'news'
  | 'storyteller'
  | 'educational'
  | 'commercial'
  | 'calm'
  | 'dramatic'
  | 'cinematic';

export type PaceId = 'slow' | 'normal' | 'brisk';
export type DialogueSpeakerId = 'A' | 'B' | 'C';

export type VoiceCategory =
  | 'dubbing'
  | 'documentary'
  | 'news'
  | 'storytelling'
  | 'educational'
  | 'commercial'
  | 'custom';

export type VoiceLanguageFilter = 'all' | 'fa' | 'en' | 'bilingual';

export interface VoiceProfile {
  id: string;
  geminiVoiceName: string;
  gender: 'male' | 'female';
  language: 'fa' | 'en' | 'bilingual';
  category: VoiceCategory;
  nameFa: string;
  nameEn: string;
  roleFa: string;
  roleEn: string;
  descriptionFa: string;
  descriptionEn: string;
  sampleTextFa: string;
  sampleTextEn: string;
  voiceStyleDirective: string;
  defaultTone: ToneId;
  pitchSemitones?: number;
  warmthPreset?: 'warm-baritone' | 'crisp-broadcast' | 'velvet-alto' | 'neutral';
  isCustom?: boolean;
  createdAt?: number;
}

export interface DialogueTurn {
  id: string;
  speaker: DialogueSpeakerId;
  text: string;
}

export interface DialogueCastRecommendation {
  detectedLanguage: 'fa' | 'en' | 'bilingual';
  recommendedTone: ToneId;
  speakerAVoiceId: string;
  speakerBVoiceId: string;
  speakerCVoiceId?: string;
  reasonFa: string;
  reasonEn: string;
}

export interface ScriptRecommendation {
  detectedLanguage: 'fa' | 'en' | 'bilingual';
  recommendedVoiceId: string;
  recommendedTone: ToneId;
  recommendedPace: PaceId;
  recommendedBgmTrackId?: string;
  polishedScript?: string;
  reasonFa: string;
  reasonEn: string;
}

export interface NarrationTrack {
  id: string;
  url: string;
  durationSeconds: number;
  fileSizeBytes: number;
  partIndex?: number;
  totalParts?: number;
  partExcerpt?: string;
  partText?: string;
  mimeType?: string;
  usedVoiceName?: string;
}

export interface HistoryItem {
  id: string;
  createdAt: number;
  mode: StudioMode;
  language: 'fa' | 'en' | 'bilingual' | 'auto';
  voiceId: string;
  voiceLabel: string;
  toneId: ToneId;
  toneLabel: string;
  textPreview: string;
  fullText: string;
  dialogueTurns?: DialogueTurn[];
  durationSeconds: number;
  fileSizeBytes: number;
  audioUrl: string;
  partIndex?: number;
  totalParts?: number;
}

export interface SavedProjectItem {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  mode: StudioMode;
  scriptText: string;
  dialogueTurns: DialogueTurn[];
  dialogueSpeakerCount: 2 | 3;
  selectedVoiceId: string;
  speakerAVoiceId: string;
  speakerBVoiceId: string;
  speakerCVoiceId: string;
  selectedToneId: ToneId;
  pace: PaceId;
  languageHint: LanguageHint;
  direction: TextDirectionMode;
}

export interface BgmTrack {
  id: string;
  nameFa: string;
  nameEn: string;
  titleFa?: string;
  titleEn?: string;
  moodFa: string;
  moodEn: string;
  category: 'literary' | 'documentary' | 'ambient' | 'cinematic';
  bpm: number;
  rootHz: number;
  scaleIntervals: number[];
  waveform: 'sine' | 'triangle' | 'warm-pad';
}

export interface BgmMixSettings {
  enabled: boolean;
  trackId: string;
  musicVolume: number;
  duckAmount: number;
  fadeInSec: number;
  fadeOutSec: number;
}

export type DocumentaryCategory =
  | 'news'
  | 'historical'
  | 'trending'
  | 'crime'
  | 'ufo';

export type DocumentaryTimePreset =
  | 'all'
  | 'recent_live'
  | '2025_2026'
  | '2020_2024'
  | '2000_2019'
  | '1950_1999'
  | '1900_1949'
  | 'ancient'
  | 'custom';

export type DocumentarySurfaceId =
  | 'map-board'
  | 'paper-press'
  | 'scrapbook-dossier'
  | 'chalk-case'
  | 'digital-coda'
  | 'museum-exhibit'
  | 'noir-cinema'
  | 'editorial-magazine';

export type DocumentaryBeatType =
  | 'REVEAL_PHOTO'
  | 'MAP_PIN'
  | 'DOC_FOCUS'
  | 'HIGHLIGHT_LINE'
  | 'YEAR_CARD'
  | 'STAMP'
  | 'VINTAGE_2D'
  | 'NETWORK_REVEAL'
  | 'THESIS'
  | 'TITLE_GLITCH';

export type DocumentaryAnnotationMode = 'none' | 'underline' | 'circle';

export type DocumentaryVisualMotif =
  | 'archive-file'
  | 'radar-uap'
  | 'evidence-network'
  | 'world-map'
  | 'vintage-reel'
  | 'newspaper-clip'
  | 'blueprint-grid'
  | 'portrait-plate'
  | 'timeline-graph';

export interface RealPhotoCandidate {
  id: string;
  title: string;
  source: string;
  credit: string;
  thumbnailUrl: string;
  fullUrl: string;
  proxyUrl: string;
}

export interface DocumentaryScene {
  id: string;
  order: number;
  startSec: number;
  endSec: number;
  beatType: DocumentaryBeatType;
  headlineFa: string;
  headlineEn: string;
  sublineFa: string;
  sublineEn: string;
  highlightPhrase?: string;
  annotationMode: DocumentaryAnnotationMode;
  monoTag: string;
  yearLabel?: string;
  locationName?: string;
  stampText?: string;
  visualMotif: DocumentaryVisualMotif;
  imageSearchQuery?: string;
  resolvedImageUrl?: string;
  customImageUrl?: string;
  photoCredit?: string;
  availablePhotoUrls?: RealPhotoCandidate[];
  mapNormalizedX?: number;
  mapNormalizedY?: number;
}

export interface DocumentaryTopic {
  id: string;
  category: DocumentaryCategory;
  subTrack?: string;
  titleFa: string;
  titleEn: string;
  hookFa: string;
  hookEn: string;
  eraOrYear: string;
  recommendedSurface: DocumentarySurfaceId;
  sourceLabel?: string;
  sourceUrl?: string;
  trendScore?: number;
  trendMultiplier?: number;
  trendWindowFa?: string;
  trendWindowEn?: string;
  trendVolumeFa?: string;
  trendVolumeEn?: string;
  groundedSourcesCount?: number;
  isRecommended?: boolean;
  recommendReasonFa?: string;
  recommendReasonEn?: string;
}

export interface DocumentaryChapterOutline {
  order: number;
  title: string;
  focus: string;
  wordBudget: number;
  startMinute: number;
  endMinute: number;
}

export interface DocumentaryScriptPlan {
  storyTitleFa: string;
  storyTitleEn: string;
  narrationFormat: 'single' | 'dialogue';
  speakerCount?: 1 | 2 | 3;
  recommendedSurface: DocumentarySurfaceId;
  cleanVoiceoverScript: string;
  dialogueTurns?: Array<{ speaker: DialogueSpeakerId; text: string }>;
  speakerAName?: string;
  speakerBName?: string;
  speakerCName?: string;
  sourceUrl?: string;
  chapters?: DocumentaryChapterOutline[];
  beats?: DocumentaryScene[];
}

export interface DocumentaryTopicHistoryItem {
  id: string;
  topicTitle: string;
  topicHook?: string;
  category: DocumentaryCategory;
  durationMinutes: number;
  speakerCount: 1 | 2 | 3;
  recommendedSurface?: DocumentarySurfaceId;
  createdAt: number;
  isPinned?: boolean;
  savedPlan?: DocumentaryScriptPlan;
}

export interface AudioTimelineEvent {
  id: string;
  startSec: number;
  endSec: number;
  audioEvent: string;
  visualAndSfxEvent: string;
  beatType: DocumentaryBeatType;
  searchQuery?: string;
}

export type LiteraryCategory = 'poetry' | 'prose' | 'story' | 'dialogue';
export type LiteraryLengthPreset = 'short' | 'medium' | 'long';
export type LiteraryHarakatStyle =
  | 'none'
  | 'ezafe'
  | 'full'
  | 'literary_ezafe'
  | 'full_prosody';

export interface LiteraryTrendingTopic {
  id: string;
  topic: string;
  topicFa?: string;
  hook: string;
  hookFa?: string;
  suggestedMuse?: string;
  trendTag?: string;
  trendTagFa?: string;
  trendScore?: number;
  trendMultiplier?: number;
  trendWindowFa?: string;
  trendWindowEn?: string;
  trendVolumeFa?: string;
  trendVolumeEn?: string;
  groundedSourcesCount?: number;
}

export interface LiteraryGenerationResult {
  category: LiteraryCategory;
  formId: string;
  formLabel: string;
  lang: UiLanguage;
  title: string;
  titleFa?: string;
  subtitle?: string;
  text: string;
  turns: Array<{ speaker: DialogueSpeakerId; text: string }>;
  speakerAName?: string;
  speakerBName?: string;
  speakerCName?: string;
  translationFa?: string;
  readingNote?: string;
  readingNoteFa?: string;
  meterId?: string;
  meterName?: string;
  meterPattern?: string;
  meterScansionSample?: string;
  rhymeScheme?: string;
  structuralOutline?: string[];
  suggestedBpm?: number;
  suggestedBgmTrackId?: string;
  suggestedMusicMood?: string;
  recommendedVoiceId: string;
  recommendedToneId: ToneId;
  harakatStyle?: LiteraryHarakatStyle;
}

export type VoiceCoachGenre = 'news' | 'documentary' | 'commercial' | 'audiobook';

export interface VoiceCoachGenrePreset {
  id: VoiceCoachGenre;
  labelFa: string;
  labelEn: string;
  subtitleFa: string;
  subtitleEn: string;
  targetWpmMin: number;
  targetWpmMax: number;
  recommendedToneFa: string;
  recommendedToneEn: string;
  pauseRhythmFa: string;
  pauseRhythmEn: string;
  recommendedStudioToneId: ToneId;
  recommendedPaceId: PaceId;
}

export interface VoiceCoachTextIssue {
  original: string;
  suggestion: string;
  reason: string;
}

export interface VoiceCoachSyllableItem {
  word: string;
  vocalized: string;
  syllables: string;
  syllableCount: number;
  stressSyllable?: string;
}

export interface VoiceCoachDifficultTerm {
  term: string;
  vocalized: string;
  phoneticHint: string;
  grammarOrMeaningNote: string;
}

export interface VoiceCoachScriptSegment {
  id: string;
  text: string;
  vocalizedWord?: string;
  breathBefore: 'none' | 'short' | 'deep';
  stress: boolean;
  phoneticGuide?: string;
  deliveryCue?: string;
}

export interface VoiceCoachScriptMarkupResult {
  lang: 'fa' | 'en';
  correctedText: string;
  markedScriptText: string;
  readinessSummary: string;
  spellingIssues: VoiceCoachTextIssue[];
  grammarIssues: VoiceCoachTextIssue[];
  syllableBreakdown: VoiceCoachSyllableItem[];
  difficultTerms: VoiceCoachDifficultTerm[];
  breathingStrategy: string;
  paceGuidance: string;
  recommendedTone: string;
  segments: VoiceCoachScriptSegment[];
  conversationalRewrite: string;
  conversationalNotes: string;
}

export interface VoiceCoachPauseEvent {
  startSec: number;
  endSec: number;
  durationSec: number;
}

export interface VoiceCoachAcousticFlag {
  startSec: number;
  endSec: number;
  type: 'energy_drop' | 'intrusive_breath' | 'sibilance';
  severity: 'mild' | 'moderate' | 'high';
  note: string;
}

export interface VoiceCoachAcousticStats {
  durationSeconds: number;
  activeSpeechSeconds: number;
  waveformPeaks: number[];
  pitchContourHz: number[];
  pitchMinHz: number;
  pitchMaxHz: number;
  pitchMeanHz: number;
  pitchRangeSemitones: number;
  pauseEvents: VoiceCoachPauseEvent[];
  pauseCount: number;
  avgPauseMs: number;
  endPhraseDropCount: number;
  intrusiveBreathCount: number;
  sibilanceBurstCount: number;
  flags: VoiceCoachAcousticFlag[];
}

export interface VoiceCoachWordDiffItem {
  expected: string;
  heard?: string;
  status: 'match' | 'mumbled' | 'skipped';
  tip?: string;
}

export interface VoiceCoachAudioAnalysisResult {
  lang: 'fa' | 'en';
  transcript: string;
  actualWpm: number;
  scores: {
    overall: number;
    energyStability: number;
    rhythmAndPauses: number;
    articulation: number;
    pitchDynamics: number;
  };
  energySummary: string;
  rhythmPauseSummary: string;
  articulationSummary: string;
  pitchEmotionSummary: string;
  wordComparison: VoiceCoachWordDiffItem[];
  actionableFixes: string[];
}
