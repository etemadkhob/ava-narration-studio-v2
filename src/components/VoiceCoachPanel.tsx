import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileAudio,
  FileCheck2,
  Gauge,
  LoaderCircle,
  MessageSquareHeart,
  Mic,
  MonitorPlay,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  SpellCheck,
  Upload,
  Volume2,
  WandSparkles,
  Wind,
  X,
} from 'lucide-react';
import {
  COACH_SAMPLE_SCRIPTS,
  VOICE_COACH_GENRE_PRESETS,
} from '../data/voiceCoachPresets';
import type { CopyStrings } from '../data/i18n';
import { postApiJson } from '../utils/api';
import { detectScriptLanguage, formatTime } from '../utils/audio';
import { countDiacriticsAndSyllables } from '../utils/diacritics';
import { buildEnrichedCoachScript } from '../utils/scriptPreservation';
import { prepareMediaFileForApi } from '../utils/videoAudio';
import { analyzeRecordingAcoustics } from '../utils/voiceCoachAcoustics';
import { ProMicRecorder } from './ProMicRecorder';
import { VoiceCoachTeleprompter } from './VoiceCoachTeleprompter';
import { VoiceCoachWarmupModal } from './VoiceCoachWarmupModal';
import type {
  PaceId,
  ToneId,
  UiLanguage,
  VoiceCoachAcousticFlag,
  VoiceCoachAcousticStats,
  VoiceCoachAudioAnalysisResult,
  VoiceCoachGenre,
  VoiceCoachScriptMarkupResult,
} from '../types/narration';

interface VoiceCoachPanelProps {
  isOpen: boolean;
  onClose: () => void;
  copy: CopyStrings;
  uiLang: UiLanguage;
  initialScriptText: string;
  isPreFlightGate?: boolean;
  onApplyToStudio: (payload: {
    text: string;
    toneId?: ToneId;
    pace?: PaceId;
  }) => void;
  onAuthorizeNarration?: (payload: {
    textToSynthesize?: string;
    applyToEditor: boolean;
    toneId?: ToneId;
    pace?: PaceId;
  }) => void;
}

export function VoiceCoachPanel({
  isOpen,
  onClose,
  copy,
  uiLang,
  initialScriptText,
  isPreFlightGate = false,
  onApplyToStudio,
  onAuthorizeNarration,
}: VoiceCoachPanelProps) {
  const audioPreviewRef = useRef<HTMLAudioElement>(null);
  const lastAutoScannedTextRef = useRef<string>('');

  const [toolTab, setToolTab] = useState<'inspect' | 'analyze'>('inspect');
  const [genre, setGenre] = useState<VoiceCoachGenre>('documentary');
  const [scriptInput, setScriptInput] = useState<string>(() =>
    initialScriptText.trim() ? initialScriptText : COACH_SAMPLE_SCRIPTS.documentary[uiLang]
  );
  const [includeRewrite, setIncludeRewrite] = useState(true);
  const [showTechniqueGuide, setShowTechniqueGuide] = useState(false);

  // Phase 1 Inspection state
  const [isDirecting, setIsDirecting] = useState(false);
  const [directError, setDirectError] = useState<string | null>(null);
  const [markupResult, setMarkupResult] = useState<VoiceCoachScriptMarkupResult | null>(null);
  const [activeScoreView, setActiveScoreView] = useState<
    'audit' | 'directed' | 'conversational'
  >('audit');
  const [copiedId, setCopiedId] = useState<'corrected' | 'marked' | 'rewrite' | null>(null);
  const [showVocalizedInline, setShowVocalizedInline] = useState(true);
  const [preservePriorAnnotations, setPreservePriorAnnotations] = useState(true);
  const [applyCoachVocalization, setApplyCoachVocalization] = useState(true);
  const [applyBreathCues, setApplyBreathCues] = useState(false);
  const [applySuggestedTonePace, setApplySuggestedTonePace] = useState(false);
  const [editableFinalText, setEditableFinalText] = useState<string | null>(null);

  // Companion Modals
  const [isWarmupOpen, setIsWarmupOpen] = useState(false);
  const [isTeleprompterOpen, setIsTeleprompterOpen] = useState(false);

  // Phase 2 Recording / Audio Diagnostics state
  const [captureTab, setCaptureTab] = useState<'mic' | 'upload'>('mic');
  const [audioSource, setAudioSource] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    durationSeconds?: number;
    label?: string;
  } | null>(null);
  const [isAnalyzingAudio, setIsAnalyzingAudio] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [acousticStats, setAcousticStats] = useState<VoiceCoachAcousticStats | null>(null);
  const [analysisResult, setAnalysisResult] = useState<VoiceCoachAudioAnalysisResult | null>(null);
  const [activeAudioTimeSec, setActiveAudioTimeSec] = useState(0);

  const activePreset = VOICE_COACH_GENRE_PRESETS[genre];
  const detectedLang = detectScriptLanguage(scriptInput);
  const scriptLang: 'fa' | 'en' = detectedLang === 'en' ? 'en' : 'fa';

  const runScriptInspection = async (textToInspect: string, targetGenre = genre) => {
    const clean = textToInspect.trim();
    if (!clean) {
      setDirectError(
        uiLang === 'fa'
          ? 'لطفاً ابتدا متنی را برای بررسی وارد کنید.'
          : 'Please enter a script to inspect first.'
      );
      return;
    }
    const langForText: 'fa' | 'en' = detectScriptLanguage(clean) === 'en' ? 'en' : 'fa';
    setDirectError(null);
    setIsDirecting(true);
    try {
      const data = await postApiJson<VoiceCoachScriptMarkupResult>(
        '/api/voice-coach/direct-script',
        {
          text: clean,
          genre: targetGenre,
          lang: langForText,
          includeConversationalRewrite: includeRewrite,
        },
        uiLang
      );
      setMarkupResult(data);
      setEditableFinalText(null);
      lastAutoScannedTextRef.current = clean;
      setActiveScoreView(
        data.spellingIssues.length > 0 || data.grammarIssues.length > 0 ? 'audit' : 'directed'
      );
    } catch (err) {
      setDirectError(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'خطا در بررسی تخصصی متن.'
            : 'Could not inspect script.'
      );
    } finally {
      setIsDirecting(false);
    }
  };

  // Sync script and auto-run comprehensive check when opened from Pre-Flight or with fresh script
  useEffect(() => {
    if (!isOpen) return;
    setToolTab('inspect');
    const incoming = initialScriptText.trim();
    if (incoming) {
      setScriptInput(incoming);
      if (isPreFlightGate || lastAutoScannedTextRef.current !== incoming) {
        void runScriptInspection(incoming, genre);
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isWarmupOpen && !isTeleprompterOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isPreFlightGate, initialScriptText]);

  const handleLoadGenreSample = () => {
    const sample = COACH_SAMPLE_SCRIPTS[genre][uiLang];
    setScriptInput(sample);
    setDirectError(null);
    void runScriptInspection(sample, genre);
  };

  const handleCopyText = async (text: string, which: 'corrected' | 'marked' | 'rewrite') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(which);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleUploadAudio = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAnalyzeError(null);
    try {
      const prepared = await prepareMediaFileForApi(file);
      setAudioSource({
        base64: prepared.base64,
        mimeType: prepared.mimeType,
        previewUrl: prepared.previewUrl,
        label: prepared.name,
      });
      setAnalysisResult(null);
      setAcousticStats(null);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      setAnalyzeError(
        code.includes('TOO_LARGE')
          ? uiLang === 'fa'
            ? 'حجم فایل صوتی بیش از حد مجاز (۱۰ مگابایت) است.'
            : 'Audio file exceeds 10 MB limit.'
          : uiLang === 'fa'
            ? 'خواندن فایل صوتی ممکن نشد. فرمت WAV یا MP3 انتخاب کنید.'
            : 'Could not load audio file. Try WAV or MP3.'
      );
    }
  };

  const handleAnalyzeRecording = async (overrideSource?: {
    base64: string;
    mimeType: string;
    previewUrl: string;
    durationSeconds?: number;
  }) => {
    const targetAudio = overrideSource ?? audioSource;
    if (!targetAudio) {
      setAnalyzeError(
        uiLang === 'fa'
          ? 'ابتدا با میکروفون ضبط کنید یا یک فایل صوتی آپلود نمایید.'
          : 'Record your voice or upload an audio clip first.'
      );
      return;
    }

    setAnalyzeError(null);
    setIsAnalyzingAudio(true);

    try {
      const dsp = await analyzeRecordingAcoustics(targetAudio.previewUrl, uiLang);
      setAcousticStats(dsp);

      const referenceForAnalysis =
        activeScoreView === 'conversational' && markupResult?.conversationalRewrite
          ? markupResult.conversationalRewrite
          : markupResult?.correctedText || scriptInput;

      const result = await postApiJson<VoiceCoachAudioAnalysisResult>(
        '/api/voice-coach/analyze-performance',
        {
          audioBase64: targetAudio.base64,
          mimeType: targetAudio.mimeType,
          referenceText: referenceForAnalysis,
          genre,
          lang: scriptLang,
          acousticStats: dsp,
        },
        uiLang
      );
      setAnalysisResult(result);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'تحلیل فایل صوتی ناموفق بود. لطفاً دوباره امتحان کنید.'
            : 'Audio performance analysis failed. Please try again.'
      );
    } finally {
      setIsAnalyzingAudio(false);
    }
  };

  const seekAndPlayAudioAt = (seconds: number) => {
    const el = audioPreviewRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, seconds);
    void el.play().catch(() => {});
  };

  const pitchPath = useMemo(() => {
    const pts = acousticStats?.pitchContourHz ?? [];
    const valid = pts.filter((v) => v > 0);
    if (valid.length < 2) return null;
    const minHz = Math.max(60, Math.min(...valid) - 15);
    const maxHz = Math.min(420, Math.max(...valid) + 15);
    const span = Math.max(20, maxHz - minHz);
    const width = 460;
    const height = 100;

    const coords: string[] = [];
    pts.forEach((hz, idx) => {
      if (hz <= 0) return;
      const x = (idx / Math.max(1, pts.length - 1)) * width;
      const y = height - ((hz - minHz) / span) * (height - 16) - 8;
      coords.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    });
    return {
      polyline: coords.join(' '),
      minHz: Math.round(minHz),
      maxHz: Math.round(maxHz),
      width,
      height,
    };
  }, [acousticStats]);

  const activeTeleprompterSegments = useMemo(() => {
    if (activeScoreView === 'conversational' && markupResult?.conversationalRewrite) {
      return [];
    }
    return markupResult?.segments ?? [];
  }, [activeScoreView, markupResult]);

  const activeTeleprompterPlainText =
    activeScoreView === 'conversational' && markupResult?.conversationalRewrite
      ? markupResult.conversationalRewrite
      : markupResult?.correctedText || scriptInput;

  const targetMidWpm = Math.round(
    (activePreset.targetWpmMin + activePreset.targetWpmMax) / 2
  );

  const computedReviewedText = useMemo(() => {
    if (!markupResult) return scriptInput;
    // If the user edited scriptInput after the last scan without re-scanning, keep their manual edits
    if (
      lastAutoScannedTextRef.current &&
      scriptInput.trim() !== lastAutoScannedTextRef.current.trim()
    ) {
      return scriptInput;
    }
    const baseText =
      activeScoreView === 'conversational' && markupResult.conversationalRewrite
        ? markupResult.conversationalRewrite
        : markupResult.correctedText || scriptInput;

    return buildEnrichedCoachScript(baseText, {
      originalUserText: scriptInput,
      markupResult,
      preservePriorAnnotations,
      applyCoachVocalization,
      applyBreathCues: applyBreathCues || activeScoreView === 'directed',
    });
  }, [
    markupResult,
    scriptInput,
    activeScoreView,
    preservePriorAnnotations,
    applyCoachVocalization,
    applyBreathCues,
  ]);

  // Determine the best reviewed text for user confirmation (honors manual edits in final preview box)
  const recommendedReviewedText =
    editableFinalText !== null ? editableFinalText : computedReviewedText;

  const priorAnnotationStats = useMemo(
    () => countDiacriticsAndSyllables(scriptInput),
    [scriptInput]
  );
  const outputAnnotationStats = useMemo(
    () => countDiacriticsAndSyllables(recommendedReviewedText),
    [recommendedReviewedText]
  );

  const pillars =
    uiLang === 'fa'
      ? [
          {
            title: 'کنترل نفس و مدیریت هوا',
            body: 'مدیریت عمیق و اصولی تنفس تا جملات طولانی بدون افت انرژی تمام شوند.',
          },
          {
            title: 'تلفظ شفاف و تقطیع هجایی',
            body: 'ادای دقیق حروف، هجاهای درست، سرعت متناسب با ژانر و مکث‌های هدفمند.',
          },
          {
            title: 'لحن و انتقال احساس',
            body: 'هماهنگی زیر و بم صدا با جنس متن (خبری، مستند، تبلیغاتی، داستانی).',
          },
          {
            title: 'بررسی املا و درست‌نویسی',
            body: 'اصلاح نیم‌فاصله‌ها، غلط‌های املایی، کسره اضافه و ساختار دستوری پیش از تولید.',
          },
          {
            title: 'خوانش پیش از اجرا',
            body: 'بررسی متن از نظر معنا، تأکیدها و واژه‌های دشوار پیش از ورود به تولید صدا.',
          },
          {
            title: 'مخاطب‌محوری در بیان',
            body: 'طوری بخوانید که گویی با یک شنونده گفت‌وگو می‌کنید، نه روخوانی از کاغذ.',
          },
        ]
      : [
          {
            title: 'Controlled Breath & Airflow',
            body: 'Manage deep controlled breath so long clauses finish with full presence.',
          },
          {
            title: 'Crisp Diction & Syllabic Rhythm',
            body: 'Articulate syllables cleanly, match genre WPM, and honor purposeful pauses.',
          },
          {
            title: 'Tone & Emotional Inflection',
            body: 'Align vocal pitch color with the script genre instead of flat reading.',
          },
          {
            title: 'Spelling & Grammar Audit',
            body: 'Fix orthography, spacing, ezafe links, and syntax before voice generation.',
          },
          {
            title: 'Pre-Read Script Mastery',
            body: 'Check meaning, key emphasis, and tricky terms before entering production.',
          },
          {
            title: 'One-to-One Audience Focus',
            body: 'Speak directly to a single listener rather than reciting words off a page.',
          },
        ];

  if (!isOpen) return null;

  const spellingCount = markupResult?.spellingIssues.length ?? 0;
  const grammarCount = markupResult?.grammarIssues.length ?? 0;
  const syllableCount = markupResult?.syllableBreakdown.length ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={copy.coachTitle}
    >
      <div className="studio-surface border studio-border rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Top Tool Header */}
        <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl studio-accent-bg inline-flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <h2 className="text-base sm:text-xl font-extrabold studio-ink">
                {isPreFlightGate
                  ? uiLang === 'fa'
                    ? 'بررسی کامل گوینده حرفه‌ای هوشمند پیش از تولید صدا'
                    : 'Pre-Narration Professional Script Inspection'
                  : copy.coachTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
              {isPreFlightGate
                ? uiLang === 'fa'
                  ? 'متن شما از نظر املایی، گرامری، تقطیع هجایی، اعراب و نشانه‌گذاری نفس بررسی شد. پس از بررسی و اجازه شما، وارد تولید صدا می‌شویم.'
                  : 'Your script has been audited for spelling, grammar, syllables, diacritics, and breath pacing. Confirm below to enter voice synthesis.'
                : copy.coachSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsWarmupOpen(true)}
              className="min-h-[40px] px-3 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Wind className="w-4 h-4 studio-accent-text shrink-0" />
              <span>{copy.warmupLaunchBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsTeleprompterOpen(true)}
              disabled={!scriptInput.trim()}
              className="min-h-[40px] px-3 rounded-xl studio-highlight-soft border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <MonitorPlay className="w-4 h-4 shrink-0" />
              <span>{uiLang === 'fa' ? 'تله‌پرامپتر' : 'Teleprompter'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={uiLang === 'fa' ? 'بستن ابزار' : 'Close tool'}
              className="min-h-[40px] min-w-[40px] rounded-xl border studio-border studio-canvas studio-ink inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tool Mode Switcher: Script Inspection vs Audio Performance Coach */}
        <div className="px-4 sm:px-6 py-2.5 border-b studio-border-subtle studio-canvas flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-xl border studio-border studio-surface">
            <button
              type="button"
              onClick={() => setToolTab('inspect')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                toolTab === 'inspect' ? 'studio-accent-bg' : 'studio-ink-muted hover:studio-ink'
              }`}
            >
              <SpellCheck className="w-3.5 h-3.5" />
              <span>
                {uiLang === 'fa'
                  ? 'بررسی املا، گرامر، هجا و کارگردانی'
                  : 'Spelling, Grammar, Syllables & Directing'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setToolTab('analyze')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                toolTab === 'analyze' ? 'studio-accent-bg' : 'studio-ink-muted hover:studio-ink'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>
                {uiLang === 'fa'
                  ? 'ضبط و تحلیلگر صوتی اجرا'
                  : 'Record & Analyze Vocal Delivery'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTechniqueGuide((v) => !v)}
            className="min-h-[36px] px-3 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 studio-accent-text" />
            <span>
              {uiLang === 'fa' ? 'اصول ۶گانه گویندگی' : '6 Voice Mastery Pillars'}
            </span>
          </button>
        </div>

        {/* Scrollable Workspace Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {showTechniqueGuide && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pb-4 border-b studio-border-subtle">
              {pillars.map((p, idx) => (
                <div
                  key={p.title}
                  className="rounded-xl border studio-border studio-canvas p-3 space-y-1"
                >
                  <div className="text-xs font-extrabold studio-ink">
                    <span className="font-mono tabular-nums studio-accent-text me-1.5">
                      0{idx + 1}.
                    </span>
                    {p.title}
                  </div>
                  <p className="text-xs studio-ink-muted leading-relaxed">{p.body}</p>
                </div>
              ))}
            </div>
          )}

          {toolTab === 'inspect' && (
            <>
              {/* Genre Presets */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-extrabold studio-ink">
                    {uiLang === 'fa' ? 'ژانر و لحن بررسی متن:' : 'Target Genre & Delivery:'}
                  </span>
                  <span className="text-xs font-mono tabular-nums studio-ink-subtle">
                    {activePreset.targetWpmMin}–{activePreset.targetWpmMax} WPM ·{' '}
                    {uiLang === 'fa'
                      ? activePreset.recommendedToneFa
                      : activePreset.recommendedToneEn}
                  </span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {(Object.keys(VOICE_COACH_GENRE_PRESETS) as VoiceCoachGenre[]).map((gId) => {
                    const preset = VOICE_COACH_GENRE_PRESETS[gId];
                    const active = genre === gId;
                    return (
                      <button
                        key={gId}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setGenre(gId);
                          if (scriptInput.trim()) void runScriptInspection(scriptInput, gId);
                        }}
                        className={`p-3 rounded-xl border text-start transition-colors cursor-pointer space-y-1 ${
                          active
                            ? 'studio-accent-soft ring-2 ring-[var(--studio-accent)]/25'
                            : 'studio-border studio-canvas hover:border-[var(--studio-accent)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-extrabold studio-ink truncate">
                            {uiLang === 'fa' ? preset.labelFa : preset.labelEn}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums studio-accent-text font-bold shrink-0">
                            {preset.targetWpmMin}–{preset.targetWpmMax}
                          </span>
                        </div>
                        <p className="text-[11px] studio-ink-muted line-clamp-2 leading-snug">
                          {uiLang === 'fa' ? preset.subtitleFa : preset.subtitleEn}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Script Input + Re-Scan Bar */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs sm:text-sm font-extrabold studio-ink">
                    {uiLang === 'fa' ? 'متن در حال بررسی:' : 'Script Under Inspection:'}
                  </label>
                  <button
                    type="button"
                    onClick={handleLoadGenreSample}
                    className="min-h-[34px] px-3 rounded-lg border studio-border studio-canvas text-xs font-bold studio-accent-text inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {uiLang === 'fa' ? 'نمونه متن ژانر' : 'Genre Sample'}
                    </span>
                  </button>
                </div>

                <textarea
                  rows={4}
                  dir={scriptLang === 'fa' ? 'rtl' : 'ltr'}
                  value={scriptInput}
                  onChange={(e) => setScriptInput(e.target.value)}
                  className="w-full p-3.5 rounded-2xl border studio-border studio-canvas studio-ink text-sm leading-relaxed focus:outline-none focus:border-[var(--studio-accent)]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold studio-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeRewrite}
                      onChange={(e) => setIncludeRewrite(e.target.checked)}
                      className="w-4 h-4 accent-[var(--studio-accent)]"
                    />
                    <span>
                      {uiLang === 'fa'
                        ? 'تولید نسخه گفتاری مخاطب‌محور هم‌زمان با بررسی'
                        : 'Include conversational audience-focused rewrite'}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => void runScriptInspection(scriptInput, genre)}
                    disabled={isDirecting}
                    className="min-h-[42px] px-4 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs sm:text-sm font-extrabold studio-ink inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isDirecting ? (
                      <>
                        <LoaderCircle className="w-4 h-4 animate-spin studio-accent-text" />
                        <span>
                          {uiLang === 'fa'
                            ? 'در حال بررسی املا، گرامر، هجا و گویندگی...'
                            : 'Auditing spelling, grammar, syllables & delivery...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <WandSparkles className="w-4 h-4 studio-accent-text" />
                        <span>
                          {uiLang === 'fa'
                            ? 'بررسی کامل املایی، گرامری و گویندگی'
                            : 'Run Full Inspection & Directing'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {directError && (
                  <div className="studio-alert-error rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2" role="alert">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{directError}</span>
                  </div>
                )}
              </div>

              {/* Loading Skeleton State while scanning */}
              {isDirecting && !markupResult && (
                <div className="rounded-2xl border studio-border studio-canvas p-6 flex items-center justify-center gap-3 text-sm font-bold studio-ink-muted">
                  <LoaderCircle className="w-5 h-5 animate-spin studio-accent-text" />
                  <span>
                    {uiLang === 'fa'
                      ? 'در حال بررسی تخصصی املا، دستور زبان، تقطیع هجایی، اعراب و نقاط نفس‌گیری...'
                      : 'Running comprehensive spelling, grammar, syllabic, and delivery check...'}
                  </span>
                </div>
              )}

              {/* Comprehensive Inspection Results */}
              {markupResult && (
                <div className="space-y-4 pt-3 border-t studio-border">
                  {/* Editorial Readiness Verdict Banner */}
                  <div className="rounded-2xl border border-[var(--studio-accent)]/35 studio-accent-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold studio-accent-text">
                        <FileCheck2 className="w-4 h-4 shrink-0" />
                        <span>
                          {uiLang === 'fa'
                            ? 'نتیجه بررسی تخصصی گوینده حرفه‌ای هوشمند'
                            : 'Comprehensive Inspection Verdict'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm studio-ink leading-relaxed">
                        {markupResult.readinessSummary}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums shrink-0 studio-ink">
                      <span>
                        {uiLang === 'fa' ? 'املا:' : 'Spelling:'}{' '}
                        <strong>{spellingCount}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {uiLang === 'fa' ? 'گرامر:' : 'Grammar:'}{' '}
                        <strong>{grammarCount}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {uiLang === 'fa' ? 'تقطیع هجایی:' : 'Syllables:'}{' '}
                        <strong>{syllableCount}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Result Section Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border studio-border studio-canvas">
                      <button
                        type="button"
                        onClick={() => setActiveScoreView('audit')}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          activeScoreView === 'audit'
                            ? 'studio-accent-bg'
                            : 'studio-ink-muted hover:studio-ink'
                        }`}
                      >
                        {uiLang === 'fa'
                          ? `۱. املا، گرامر و هجاشناسی (${spellingCount + grammarCount})`
                          : `1. Spelling, Grammar & Syllables (${spellingCount + grammarCount})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveScoreView('directed')}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          activeScoreView === 'directed'
                            ? 'studio-accent-bg'
                            : 'studio-ink-muted hover:studio-ink'
                        }`}
                      >
                        {uiLang === 'fa'
                          ? '۲. پارتیتور گویندگی (نفس، تأکید و اعراب)'
                          : '2. Vocal Score (Breath, Stress & Diacritics)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveScoreView('conversational')}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          activeScoreView === 'conversational'
                            ? 'studio-accent-bg'
                            : 'studio-ink-muted hover:studio-ink'
                        }`}
                      >
                        {uiLang === 'fa'
                          ? '۳. نسخه گفتاری و مخاطب‌محور'
                          : '3. Conversational Rewrite'}
                      </button>
                    </div>

                    {activeScoreView === 'directed' && (
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold studio-ink-muted cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showVocalizedInline}
                          onChange={(e) => setShowVocalizedInline(e.target.checked)}
                          className="accent-[var(--studio-accent)]"
                        />
                        <span>
                          {uiLang === 'fa' ? 'نمایش اعراب و آوانگاری' : 'Inline Phonetics'}
                        </span>
                      </label>
                    )}
                  </div>

                  {/* Tab 1: Spelling, Grammar & Syllables */}
                  {activeScoreView === 'audit' && (
                    <div className="space-y-4">
                      {/* Corrected & Preserved Final Script Box (Editable) */}
                      <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b studio-border-subtle pb-2">
                          <div className="space-y-0.5">
                            <span className="text-xs sm:text-sm font-extrabold studio-ink block">
                              {uiLang === 'fa'
                                ? 'متن نهایی بررسی‌شده برای اعمال در استودیو (املا، گرامر و حفظ تغییرات قبلی)'
                                : 'Final Inspected Script for Studio (Preserving Prior Edits)'}
                            </span>
                            {(priorAnnotationStats.diacriticCount > 0 ||
                              priorAnnotationStats.syllableMarkerCount > 0 ||
                              outputAnnotationStats.diacriticCount > 0) && (
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 block">
                                {uiLang === 'fa'
                                  ? `${outputAnnotationStats.diacriticCount} علامت اعراب و ${outputAnnotationStats.syllableMarkerCount} نشانگر هجا در خروجی نهایی حفظ/اعمال شده است.`
                                  : `${outputAnnotationStats.diacriticCount} diacritics & ${outputAnnotationStats.syllableMarkerCount} syllable marks preserved in output.`}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {editableFinalText !== null && (
                              <button
                                type="button"
                                onClick={() => setEditableFinalText(null)}
                                className="min-h-[32px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink-muted hover:studio-ink inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{uiLang === 'fa' ? 'بازنشانی' : 'Reset'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleCopyText(recommendedReviewedText, 'corrected')}
                              className="min-h-[32px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedId === 'corrected' ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{uiLang === 'fa' ? 'کپی متن نهایی' : 'Copy Final'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs studio-ink">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                            <input
                              type="checkbox"
                              checked={preservePriorAnnotations}
                              onChange={(e) => {
                                setPreservePriorAnnotations(e.target.checked);
                                setEditableFinalText(null);
                              }}
                              className="w-3.5 h-3.5 accent-[var(--studio-accent)]"
                            />
                            <span>
                              {uiLang === 'fa'
                                ? 'حفظ اعراب، علامت هجا و نشانه‌های قبلی'
                                : 'Keep prior diacritics, syllables & cues'}
                            </span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                            <input
                              type="checkbox"
                              checked={applyCoachVocalization}
                              onChange={(e) => {
                                setApplyCoachVocalization(e.target.checked);
                                setEditableFinalText(null);
                              }}
                              className="w-3.5 h-3.5 accent-[var(--studio-accent)]"
                            />
                            <span>
                              {uiLang === 'fa'
                                ? 'اعراب‌گذاری واژگان دشوار پارتیتور'
                                : 'Apply Coach vocalization'}
                            </span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                            <input
                              type="checkbox"
                              checked={applyBreathCues}
                              onChange={(e) => {
                                setApplyBreathCues(e.target.checked);
                                setEditableFinalText(null);
                              }}
                              className="w-3.5 h-3.5 accent-[var(--studio-accent)]"
                            />
                            <span>
                              {uiLang === 'fa'
                                ? 'درج نشانگر نفس (<breath>)'
                                : 'Insert <breath> pause tags'}
                            </span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                            <input
                              type="checkbox"
                              checked={applySuggestedTonePace}
                              onChange={(e) => setApplySuggestedTonePace(e.target.checked)}
                              className="w-3.5 h-3.5 accent-[var(--studio-accent)]"
                            />
                            <span>
                              {uiLang === 'fa'
                                ? 'اعمال لحن و سرعت پیشنهادی ژانر'
                                : 'Sync genre tone & pace'}
                            </span>
                          </label>
                        </div>

                        <textarea
                          rows={4}
                          dir={markupResult.lang === 'fa' ? 'rtl' : 'ltr'}
                          value={recommendedReviewedText}
                          onChange={(e) => setEditableFinalText(e.target.value)}
                          className="w-full p-3 rounded-xl border studio-border studio-surface studio-ink text-sm sm:text-base leading-[1.95] focus:outline-none focus:border-[var(--studio-accent)]"
                        />
                      </div>

                      {/* Spelling & Grammar Issues Grid */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-2.5">
                          <h3 className="text-xs sm:text-sm font-extrabold studio-ink">
                            {uiLang === 'fa'
                              ? 'اشکالات املایی و نیم‌فاصله'
                              : 'Spelling & Spacing Findings'}
                          </h3>
                          {markupResult.spellingIssues.length === 0 ? (
                            <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>
                                {uiLang === 'fa'
                                  ? 'مورد املایی یا خطای نیم‌فاصله‌ای در متن دیده نشد.'
                                  : 'No spelling or spacing errors detected.'}
                              </span>
                            </p>
                          ) : (
                            <div className="divide-y divide-[var(--studio-border-subtle)]">
                              {markupResult.spellingIssues.map((iss, idx) => (
                                <div key={idx} className="py-2 first:pt-0 last:pb-0 space-y-1 text-xs">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="line-through text-red-700 dark:text-red-300 font-semibold">
                                      {iss.original}
                                    </span>
                                    <span aria-hidden="true">←</span>
                                    <span className="font-extrabold text-emerald-700 dark:text-emerald-300">
                                      {iss.suggestion}
                                    </span>
                                  </div>
                                  <p className="studio-ink-muted">{iss.reason}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-2.5">
                          <h3 className="text-xs sm:text-sm font-extrabold studio-ink">
                            {uiLang === 'fa'
                              ? 'نکات گرامری، کسره اضافه و نگارشی'
                              : 'Grammar, Ezafe & Syntax Findings'}
                          </h3>
                          {markupResult.grammarIssues.length === 0 ? (
                            <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>
                                {uiLang === 'fa'
                                  ? 'ساختار دستوری و نگارشی متن کاملاً روان و صحیح است.'
                                  : 'Grammar and sentence flow are clean and accurate.'}
                              </span>
                            </p>
                          ) : (
                            <div className="divide-y divide-[var(--studio-border-subtle)]">
                              {markupResult.grammarIssues.map((iss, idx) => (
                                <div key={idx} className="py-2 first:pt-0 last:pb-0 space-y-1 text-xs">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="line-through text-amber-800 dark:text-amber-300 font-semibold">
                                      {iss.original}
                                    </span>
                                    <span aria-hidden="true">←</span>
                                    <span className="font-extrabold text-emerald-700 dark:text-emerald-300">
                                      {iss.suggestion}
                                    </span>
                                  </div>
                                  <p className="studio-ink-muted">{iss.reason}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Syllabic Breakdown & Difficult Terms */}
                      {markupResult.syllableBreakdown.length > 0 && (
                        <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-3">
                          <h3 className="text-xs sm:text-sm font-extrabold studio-ink">
                            {uiLang === 'fa'
                              ? 'تقطیع هجایی، اعراب و جایگاه تکیه واژگان کلیدی'
                              : 'Syllabic Breakdown, Stress & Vocalization'}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {markupResult.syllableBreakdown.map((item, idx) => (
                              <div
                                key={`${item.word}-${idx}`}
                                className="p-3 rounded-xl border studio-border-subtle studio-surface space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs sm:text-sm font-extrabold studio-ink">
                                    {item.vocalized}
                                  </span>
                                  <span className="text-[11px] font-mono tabular-nums studio-accent-text font-bold">
                                    {item.syllableCount} {uiLang === 'fa' ? 'هجا' : 'syl'}
                                  </span>
                                </div>
                                <div className="text-xs font-mono studio-accent-text">
                                  {item.syllables}
                                </div>
                                {item.stressSyllable && (
                                  <div className="text-[11px] studio-ink-subtle">
                                    {uiLang === 'fa' ? 'تکیه صدا روی:' : 'Stress:'}{' '}
                                    <strong className="studio-ink">{item.stressSyllable}</strong>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 2: Directed Vocal Score */}
                  {activeScoreView === 'directed' && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                        <div className="rounded-xl border studio-border studio-canvas p-3 space-y-1">
                          <div className="font-extrabold studio-accent-text">
                            {uiLang === 'fa' ? 'مدیریت نفس و مکث‌ها' : 'Breath Strategy'}
                          </div>
                          <p className="studio-ink-muted leading-relaxed">
                            {markupResult.breathingStrategy}
                          </p>
                        </div>
                        <div className="rounded-xl border studio-border studio-canvas p-3 space-y-1">
                          <div className="font-extrabold studio-accent-text">
                            {uiLang === 'fa' ? 'ریتم، سرعت و مکث' : 'Pace & Pause Guidance'}
                          </div>
                          <p className="studio-ink-muted leading-relaxed">
                            {markupResult.paceGuidance}
                          </p>
                        </div>
                        <div className="rounded-xl border studio-border studio-canvas p-3 space-y-1">
                          <div className="font-extrabold studio-accent-text">
                            {uiLang === 'fa' ? 'لحن و امضای بیان' : 'Target Tone & Feel'}
                          </div>
                          <p className="studio-ink-muted leading-relaxed">
                            {markupResult.recommendedTone}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl border studio-border studio-canvas p-4 sm:p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs studio-ink-subtle border-b studio-border-subtle pb-2.5">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              [{uiLang === 'fa' ? 'نفس عمیق' : 'Deep Breath'}]
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-amber-700 dark:text-amber-300">
                              [{uiLang === 'fa' ? 'نفس کوتاه' : 'Short Breath'}]
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-extrabold underline decoration-[var(--studio-accent)] decoration-2">
                              {uiLang === 'fa' ? 'تأکید کلیدواژه' : 'Key Stress'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopyText(markupResult.markedScriptText, 'marked')}
                            className="min-h-[32px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === 'marked' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{uiLang === 'fa' ? 'کپی پارتیتور' : 'Copy Score'}</span>
                          </button>
                        </div>

                        <div
                          dir={markupResult.lang === 'fa' ? 'rtl' : 'ltr'}
                          className="text-base sm:text-lg leading-[2.2] studio-ink font-medium"
                        >
                          {markupResult.segments.map((seg) => (
                            <span key={seg.id} className="inline">
                              {seg.breathBefore === 'deep' && (
                                <span className="inline-block mx-1.5 px-2 py-0.5 rounded-lg bg-emerald-600/15 border border-emerald-600/35 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold align-middle">
                                  {markupResult.lang === 'fa' ? 'نفس عمیق' : 'Deep Breath'}
                                </span>
                              )}
                              {seg.breathBefore === 'short' && (
                                <span className="inline-block mx-1 px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-xs font-bold align-middle">
                                  {markupResult.lang === 'fa' ? 'نفس کوتاه' : 'Short Breath'}
                                </span>
                              )}
                              <span
                                title={seg.deliveryCue || seg.phoneticGuide}
                                className={
                                  seg.stress
                                    ? 'font-extrabold studio-accent-text underline decoration-[var(--studio-gold)] decoration-2 underline-offset-4'
                                    : ''
                                }
                              >
                                {showVocalizedInline && seg.vocalizedWord
                                  ? seg.vocalizedWord
                                  : seg.text}
                              </span>
                              {showVocalizedInline && seg.phoneticGuide && (
                                <span className="text-[11px] font-mono studio-accent-text mx-1">
                                  ({seg.phoneticGuide})
                                </span>
                              )}{' '}
                            </span>
                          ))}
                        </div>
                      </div>

                      {markupResult.difficultTerms.length > 0 && (
                        <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-2.5">
                          <h3 className="text-xs sm:text-sm font-extrabold studio-ink">
                            {uiLang === 'fa'
                              ? 'واژگان دشوار، اعراب‌گذاری دقیق و درست‌نویسی'
                              : 'Difficult Terms & Pronunciation Notes'}
                          </h3>
                          <div className="divide-y divide-[var(--studio-border-subtle)]">
                            {markupResult.difficultTerms.map((term, idx) => (
                              <div key={`${term.term}-${idx}`} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                                  <span className="font-extrabold studio-ink">{term.vocalized}</span>
                                  {term.phoneticHint && (
                                    <span className="font-mono text-xs studio-accent-text">
                                      [{term.phoneticHint}]
                                    </span>
                                  )}
                                </div>
                                {term.grammarOrMeaningNote && (
                                  <p className="text-xs studio-ink-muted">
                                    {term.grammarOrMeaningNote}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 3: Conversational Rewrite */}
                  {activeScoreView === 'conversational' && (
                    <div className="rounded-2xl border studio-border studio-canvas p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b studio-border-subtle pb-2.5">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold studio-accent-text">
                          <MessageSquareHeart className="w-4 h-4 shrink-0" />
                          <span>
                            {uiLang === 'fa'
                              ? 'نسخه گفتاری برای حس «گفت‌وگو با یک نفر»'
                              : 'Conversational Audience-Centric Rewrite'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyText(markupResult.conversationalRewrite, 'rewrite')
                          }
                          className="min-h-[32px] px-2.5 rounded-lg border studio-border studio-surface text-xs font-semibold studio-ink inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === 'rewrite' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{uiLang === 'fa' ? 'کپی نسخه گفتاری' : 'Copy Rewrite'}</span>
                        </button>
                      </div>
                      <p
                        dir={markupResult.lang === 'fa' ? 'rtl' : 'ltr'}
                        className="text-base sm:text-lg leading-[2] studio-ink font-medium whitespace-pre-wrap"
                      >
                        {markupResult.conversationalRewrite}
                      </p>
                      <p className="text-xs studio-ink-muted pt-2 border-t studio-border-subtle">
                        {markupResult.conversationalNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {toolTab === 'analyze' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-sm sm:text-base font-extrabold studio-ink">
                    {uiLang === 'fa'
                      ? 'ضبط اجرا و تحلیلگر فنی صدا (شکل موج، WPM، تلفظ و لحن)'
                      : 'Live Recording & Acoustic Delivery Diagnostics'}
                  </h3>
                  <p className="text-xs studio-ink-muted">
                    {uiLang === 'fa'
                      ? 'صدای خود را ضبط یا آپلود کنید تا پایداری نفس و انرژی، سرعت کلمات، وضوح تلفظ و پویایی لحن اندازه‌گیری شود.'
                      : 'Record or upload your read to measure breath/energy stability, WPM pace, diction clarity, and pitch dynamics.'}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl border studio-border studio-canvas">
                  <button
                    type="button"
                    onClick={() => setCaptureTab('mic')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      captureTab === 'mic' ? 'studio-accent-bg' : 'studio-ink-muted'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{uiLang === 'fa' ? 'میکروفون' : 'Mic'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaptureTab('upload')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      captureTab === 'upload' ? 'studio-accent-bg' : 'studio-ink-muted'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uiLang === 'fa' ? 'آپلود' : 'Upload'}</span>
                  </button>
                </div>
              </div>

              {captureTab === 'mic' ? (
                <ProMicRecorder
                  copy={copy}
                  uiLang={uiLang}
                  onAudioCaptured={(res) => {
                    setAudioSource(res);
                    setAnalysisResult(null);
                    setAcousticStats(null);
                  }}
                  actionButtonLabel={
                    isAnalyzingAudio
                      ? uiLang === 'fa'
                        ? 'در حال آنالیز صوتی...'
                        : 'Analyzing Performance...'
                      : uiLang === 'fa'
                        ? 'تحلیل تخصصی این اجرا'
                        : 'Analyze Recorded Take'
                  }
                  onActionClick={(res) => {
                    setAudioSource(res);
                    void handleAnalyzeRecording(res);
                  }}
                  actionBusy={isAnalyzingAudio}
                />
              ) : (
                <label className="min-h-[96px] flex flex-col items-center justify-center p-5 rounded-2xl border border-dashed studio-border studio-canvas hover:border-[var(--studio-accent)] cursor-pointer text-center gap-2">
                  <FileAudio className="w-6 h-6 studio-accent-text" />
                  <span className="text-xs sm:text-sm font-semibold studio-ink">
                    {audioSource?.label
                      ? audioSource.label
                      : uiLang === 'fa'
                        ? 'انتخاب فایل صوتی اجرای خود (WAV, MP3, M4A, WebM — حداکثر ۱۰ مگابایت)'
                        : 'Choose your recorded audio file (WAV, MP3, M4A, WebM — max 10 MB)'}
                  </span>
                  <input
                    type="file"
                    accept="audio/*,video/*"
                    onChange={(e) => void handleUploadAudio(e)}
                    className="hidden"
                  />
                </label>
              )}

              {audioSource && (
                <div className="rounded-xl border studio-border studio-canvas p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <audio
                    ref={audioPreviewRef}
                    controls
                    src={audioSource.previewUrl}
                    onTimeUpdate={(e) => setActiveAudioTimeSec(e.currentTarget.currentTime)}
                    className="w-full sm:flex-1 h-10"
                  />
                  <button
                    type="button"
                    disabled={isAnalyzingAudio}
                    onClick={() => void handleAnalyzeRecording()}
                    className="min-h-[42px] px-4 rounded-xl studio-accent-bg disabled:opacity-60 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    {isAnalyzingAudio ? (
                      <>
                        <LoaderCircle className="w-4 h-4 animate-spin" />
                        <span>{uiLang === 'fa' ? 'در حال آنالیز...' : 'Analyzing...'}</span>
                      </>
                    ) : (
                      <>
                        <Activity className="w-4 h-4" />
                        <span>
                          {uiLang === 'fa' ? 'تحلیل تخصصی صدا' : 'Analyze Delivery'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {analyzeError && (
                <div className="studio-alert-error rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{analyzeError}</span>
                </div>
              )}

              {acousticStats && analysisResult && (
                <div className="space-y-4 pt-3 border-t studio-border">
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="col-span-2 lg:col-span-1 rounded-2xl border border-[var(--studio-accent)] studio-accent-soft p-3.5">
                      <div className="text-xs font-bold studio-accent-text">
                        {uiLang === 'fa' ? 'امتیاز کل اجرا' : 'Overall Delivery'}
                      </div>
                      <div className="text-2xl font-mono font-extrabold tabular-nums studio-ink mt-1">
                        {analysisResult.scores.overall}/100
                      </div>
                    </div>

                    {[
                      {
                        labelFa: 'پایداری نفس و انرژی',
                        labelEn: 'Breath & Energy',
                        score: analysisResult.scores.energyStability,
                      },
                      {
                        labelFa: 'ریتم و مکث‌ها',
                        labelEn: 'WPM & Pauses',
                        score: analysisResult.scores.rhythmAndPauses,
                      },
                      {
                        labelFa: 'وضوح تلفظ',
                        labelEn: 'Articulation',
                        score: analysisResult.scores.articulation,
                      },
                      {
                        labelFa: 'پویایی لحن',
                        labelEn: 'Pitch Dynamics',
                        score: analysisResult.scores.pitchDynamics,
                      },
                    ].map((m) => (
                      <div key={m.labelEn} className="rounded-2xl border studio-border studio-canvas p-3.5">
                        <div className="text-xs font-bold studio-ink-muted">
                          {uiLang === 'fa' ? m.labelFa : m.labelEn}
                        </div>
                        <div className="text-xl font-mono font-extrabold tabular-nums studio-ink mt-1">
                          {m.score}/100
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Waveform & Flags */}
                  <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold studio-ink">
                        <Volume2 className="w-4 h-4 studio-accent-text" />
                        <span>
                          {uiLang === 'fa'
                            ? 'شکل موج انرژی و نفس (کلیک برای پخش همان لحظه)'
                            : 'Energy & Breath Waveform (Click to seek)'}
                        </span>
                      </div>
                      <span className="text-xs font-mono tabular-nums studio-ink-muted">
                        {analysisResult.actualWpm} WPM · {acousticStats.pauseCount}{' '}
                        {uiLang === 'fa' ? 'مکث' : 'pauses'} · {acousticStats.pitchRangeSemitones} st
                      </span>
                    </div>

                    <div className="rounded-xl border studio-border-subtle studio-surface p-2.5">
                      <svg viewBox="0 0 960 100" className="w-full h-24 overflow-visible">
                        {acousticStats.waveformPeaks.map((peak, idx) => {
                          const barH = Math.max(6, peak * 76);
                          const x = idx * 10 + 2;
                          const y = (90 - barH) / 2;
                          const barTime =
                            (idx / Math.max(1, acousticStats.waveformPeaks.length)) *
                            acousticStats.durationSeconds;
                          const flagHere = acousticStats.flags.find(
                            (f) => barTime >= f.startSec && barTime <= f.endSec + 0.15
                          );
                          const fill = flagHere
                            ? flagHere.type === 'energy_drop'
                              ? '#D97706'
                              : flagHere.type === 'sibilance'
                                ? '#DC2626'
                                : '#0284C7'
                            : 'var(--studio-accent)';
                          return (
                            <rect
                              key={idx}
                              x={x}
                              y={y}
                              width="6.5"
                              height={barH}
                              rx="3"
                              fill={fill}
                              className="cursor-pointer"
                              onClick={() => seekAndPlayAudioAt(barTime)}
                            />
                          );
                        })}
                      </svg>
                    </div>

                    <p className="text-xs sm:text-sm studio-ink-muted">{analysisResult.energySummary}</p>

                    {acousticStats.flags.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {acousticStats.flags.map((flag: VoiceCoachAcousticFlag, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => seekAndPlayAudioAt(Math.max(0, flag.startSec - 0.3))}
                            className="p-2.5 rounded-xl border studio-border studio-surface text-start text-xs space-y-0.5 cursor-pointer"
                          >
                            <div className="flex justify-between font-bold">
                              <span>
                                {flag.type === 'energy_drop'
                                  ? uiLang === 'fa'
                                    ? 'افت انرژی انتهای جمله'
                                    : 'End Energy Drop'
                                  : flag.type === 'sibilance'
                                    ? uiLang === 'fa'
                                      ? 'تیزی س/ش'
                                      : 'Sharp Sibilance'
                                    : uiLang === 'fa'
                                      ? 'نفس شنیدنی'
                                      : 'Audible Breath'}
                              </span>
                              <span className="font-mono tabular-nums">{formatTime(flag.startSec)}</span>
                            </div>
                            <p className="studio-ink-muted">{flag.note}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pitch & WPM */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold studio-ink">
                        <Gauge className="w-4 h-4 studio-accent-text" />
                        <span>{uiLang === 'fa' ? 'ریتم و مکث‌ها' : 'WPM & Pauses'}</span>
                      </div>
                      <p className="text-xs sm:text-sm studio-ink-muted">
                        {analysisResult.rhythmPauseSummary}
                      </p>
                    </div>
                    <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-2">
                      <div className="text-xs sm:text-sm font-extrabold studio-ink">
                        {uiLang === 'fa' ? 'منحنی پویایی لحن (Hz)' : 'Pitch Contour (Hz)'}
                      </div>
                      {pitchPath && (
                        <svg viewBox={`0 0 ${pitchPath.width} ${pitchPath.height}`} className="w-full h-20">
                          <polyline
                            fill="none"
                            stroke="var(--studio-accent)"
                            strokeWidth="2.5"
                            points={pitchPath.polyline}
                          />
                        </svg>
                      )}
                      <p className="text-xs sm:text-sm studio-ink-muted">
                        {analysisResult.pitchEmotionSummary}
                      </p>
                    </div>
                  </div>

                  {/* Diction Diff & Actionable Fixes */}
                  <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-3">
                    <div className="text-xs sm:text-sm font-extrabold studio-ink">
                      {uiLang === 'fa' ? 'وضوح تلفظ و تطبیق واژگان' : 'Diction & Word Alignment'}
                    </div>
                    <p className="text-xs sm:text-sm studio-ink-muted">
                      {analysisResult.articulationSummary}
                    </p>
                    {analysisResult.wordComparison.length > 0 && (
                      <div
                        dir={scriptLang === 'fa' ? 'rtl' : 'ltr'}
                        className="flex flex-wrap gap-1.5 p-3 rounded-xl border studio-border-subtle studio-surface"
                      >
                        {analysisResult.wordComparison.map((w, idx) => (
                          <span
                            key={idx}
                            title={w.tip}
                            className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${
                              w.status === 'match'
                                ? 'studio-ink bg-emerald-500/10'
                                : w.status === 'mumbled'
                                  ? 'text-amber-900 dark:text-amber-200 bg-amber-500/20'
                                  : 'text-red-900 dark:text-red-200 bg-red-500/15 line-through'
                            }`}
                          >
                            {w.expected}
                          </span>
                        ))}
                      </div>
                    )}
                    <ul className="space-y-1 text-xs sm:text-sm studio-ink-muted list-disc ps-5">
                      {analysisResult.actionableFixes.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom Permission & Action Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t studio-border studio-canvas flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-xl border studio-border studio-surface text-xs sm:text-sm font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {uiLang === 'fa' ? 'بازگشت به ویرایشگر' : 'Back to Editor'}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {onAuthorizeNarration ? (
              <>
                <button
                  type="button"
                  disabled={isDirecting}
                  onClick={() =>
                    onAuthorizeNarration({
                      applyToEditor: false,
                    })
                  }
                  className="min-h-[44px] px-4 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs sm:text-sm font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-4 h-4 studio-accent-text" />
                  <span>
                    {uiLang === 'fa'
                      ? 'ورود به تولید صدا با متن فعلی'
                      : 'Proceed with Original Script'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isDirecting || !markupResult}
                  onClick={() =>
                    onAuthorizeNarration({
                      textToSynthesize: recommendedReviewedText,
                      applyToEditor: true,
                      toneId: applySuggestedTonePace
                        ? activePreset.recommendedStudioToneId
                        : undefined,
                      pace: applySuggestedTonePace
                        ? activePreset.recommendedPaceId
                        : undefined,
                    })
                  }
                  className="min-h-[44px] px-5 rounded-xl studio-accent-bg disabled:opacity-50 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {uiLang === 'fa'
                      ? 'تأیید بررسی، اعمال اصلاحات و تولید صدا'
                      : 'Approve Inspection, Apply & Generate Audio'}
                  </span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!scriptInput.trim()}
                onClick={() => {
                  onApplyToStudio({
                    text: recommendedReviewedText,
                    toneId: applySuggestedTonePace
                      ? activePreset.recommendedStudioToneId
                      : undefined,
                    pace: applySuggestedTonePace
                      ? activePreset.recommendedPaceId
                      : undefined,
                  });
                  onClose();
                }}
                className="min-h-[44px] px-5 rounded-xl studio-accent-bg disabled:opacity-50 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Send className="w-4 h-4" />
                <span>
                  {uiLang === 'fa'
                    ? 'اعمال متن بررسی‌شده در استودیو'
                    : 'Apply Inspected Script to Studio'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Nested Companion Modals */}
      <VoiceCoachWarmupModal
        isOpen={isWarmupOpen}
        onClose={() => setIsWarmupOpen(false)}
        uiLang={uiLang}
        preferredLang={scriptLang}
      />

      <VoiceCoachTeleprompter
        isOpen={isTeleprompterOpen}
        onClose={() => setIsTeleprompterOpen(false)}
        uiLang={uiLang}
        scriptLang={scriptLang}
        segments={activeTeleprompterSegments}
        plainFallbackText={activeTeleprompterPlainText}
        targetWpm={targetMidWpm}
        onRecordingCaptured={(res) => {
          setToolTab('analyze');
          setCaptureTab('mic');
          setAudioSource(res);
          void handleAnalyzeRecording(res);
        }}
      />
    </div>
  );
}
