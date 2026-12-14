import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  History,
  Mic,
  Sparkles,
  Users,
} from 'lucide-react';
import { AudioPlayerPanel } from './components/AudioPlayerPanel';
import { BackgroundMusicPanel } from './components/BackgroundMusicPanel';
import { CustomVoiceBuilder } from './components/CustomVoiceBuilder';
import { DialogueEditor } from './components/DialogueEditor';
import { DocumentaryTopicStagePanel } from './components/DocumentaryTopicStagePanel';
import { DocumentaryVisualsPanel } from './components/DocumentaryVisualsPanel';
import { Header } from './components/Header';
import { HelpFaqView } from './components/HelpFaqView';
import { HistoryView } from './components/HistoryView';
import { LiteraryStudioPanel } from './components/LiteraryStudioPanel';
import { ProjectsView } from './components/ProjectsView';
import { ReportsView } from './components/ReportsView';
import { ScriptEditorPanel } from './components/ScriptEditorPanel';
import { SmartAdvisorPanel } from './components/SmartAdvisorPanel';
import { StudioDashboardHeader } from './components/StudioDashboardHeader';
import { StudioHeroBanner } from './components/StudioHeroBanner';
import { StudioHistoryPanel } from './components/StudioHistoryPanel';
import { StudioSettingsModal } from './components/StudioSettingsModal';
import { StudioSidebar } from './components/StudioSidebar';
import { VideoAudioExtractorView } from './components/VideoAudioExtractorView';
import { VoiceCoachPanel } from './components/VoiceCoachPanel';
import { VoiceCoachWarmupModal } from './components/VoiceCoachWarmupModal';
import { VoiceSelectorPanel } from './components/VoiceSelectorPanel';
import { PRESET_BGM_TRACKS } from './data/bgmTracks';
import { COPY } from './data/i18n';
import {
  PACE_DIRECTIVES,
  SAMPLE_DIALOGUE,
  SAMPLE_DIALOGUE_EN,
  SAMPLE_SCRIPTS,
  TONE_OPTIONS,
  VOICE_PROFILES,
} from './data/voices';
import type {
  AudioTimelineEvent,
  BgmMixSettings,
  DialogueCastRecommendation,
  DialogueSpeakerId,
  DialogueTurn,
  DocumentaryCategory,
  DocumentaryScene,
  DocumentaryScriptPlan,
  DocumentarySurfaceId,
  FontScale,
  HistoryItem,
  LanguageHint,
  NarrationTrack,
  PaceId,
  SavedProjectItem,
  ScriptRecommendation,
  StudioMode,
  StudioTab,
  TextDirectionMode,
  ThemeId,
  ToneId,
  UiComplexity,
  UiLanguage,
  VoiceProfile,
} from './types/narration';
import {
  postApiJson,
  splitDialogueTurnsIntoMaxTwoMinuteBatches,
  splitScriptIntoMaxTwoMinuteParts,
} from './utils/api';
import {
  base64WavToObjectUrl,
  detectScriptLanguage,
  downloadFormattedAudio,
  estimateNarrationSeconds,
  getWavDurationSeconds,
} from './utils/audio';
import {
  clearAllHistoryInIdb,
  deleteHistoryEntryFromIdb,
  loadPersistedHistory,
  saveHistoryEntryToIdb,
} from './utils/historyCache';
import {
  deleteSavedProjectById,
  loadSavedProjects,
  upsertSavedProject,
} from './utils/projectsStore';

const PREFS_KEY = 'ava_narration_studio_prefs_v2';
const CUSTOM_VOICES_KEY = 'ava_narration_custom_voices_v1';
const FAVORITE_VOICES_KEY = 'ava_narration_favorite_voices_v1';

const INITIAL_FA_TURNS: DialogueTurn[] = SAMPLE_DIALOGUE.map((t, idx) => ({
  id: `init-fa-${idx}`,
  speaker: t.speaker,
  text: t.text,
}));

const INITIAL_EN_TURNS: DialogueTurn[] = SAMPLE_DIALOGUE_EN.map((t, idx) => ({
  id: `init-en-${idx}`,
  speaker: t.speaker,
  text: t.text,
}));

interface StoredPrefs {
  uiLang: UiLanguage;
  themeId: ThemeId;
  fontScale: FontScale;
  complexity: UiComplexity;
  direction: TextDirectionMode;
  pace: PaceId;
  languageHint: LanguageHint;
  autoPlayNext: boolean;
  sidebarCollapsed: boolean;
}

const DEFAULT_PREFS: StoredPrefs = {
  uiLang: 'fa',
  themeId: 'studio-golden-grid',
  fontScale: 'standard',
  complexity: 'advanced',
  direction: 'auto',
  pace: 'normal',
  languageHint: 'auto',
  autoPlayNext: true,
  sidebarCollapsed: false,
};

function readInitialPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<StoredPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export default function App() {
  const initialPrefs = useMemo(() => readInitialPrefs(), []);

  const [uiLang, setUiLang] = useState<UiLanguage>(initialPrefs.uiLang);
  const [themeId, setThemeId] = useState<ThemeId>(initialPrefs.themeId);
  const [fontScale, setFontScale] = useState<FontScale>(initialPrefs.fontScale);
  const [complexity, setComplexity] = useState<UiComplexity>(initialPrefs.complexity);
  const [direction, setDirection] = useState<TextDirectionMode>(initialPrefs.direction);
  const [pace, setPace] = useState<PaceId>(initialPrefs.pace);
  const [languageHint, setLanguageHint] = useState<LanguageHint>(initialPrefs.languageHint);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(initialPrefs.autoPlayNext);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    initialPrefs.sidebarCollapsed
  );

  const [activeTab, setActiveTab] = useState<StudioTab>('studio');
  const [mode, setMode] = useState<StudioMode>('single');
  const [docWizardExpandSignal, setDocWizardExpandSignal] = useState(0);

  const [scriptText, setScriptText] = useState<string>(SAMPLE_SCRIPTS.fa);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('fa-dub-radmehr');
  const [toneId, setToneId] = useState<ToneId>('cinematic');
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  const [speakerCount, setSpeakerCount] = useState<2 | 3>(2);
  const [dialogueTurns, setDialogueTurns] = useState<DialogueTurn[]>(INITIAL_FA_TURNS);
  const [speakerAVoiceId, setSpeakerAVoiceId] = useState<string>('fa-dub-radmehr');
  const [speakerBVoiceId, setSpeakerBVoiceId] = useState<string>('fa-pro-ava');
  const [speakerCVoiceId, setSpeakerCVoiceId] = useState<string>('fa-news-kian');

  const [customVoices, setCustomVoices] = useState<VoiceProfile[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_VOICES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as VoiceProfile[]) : [];
    } catch {
      return [];
    }
  });
  const [favoriteVoiceIds, setFavoriteVoiceIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITE_VOICES_KEY);
      const parsed = raw ? JSON.parse(raw) : ['fa-dub-radmehr', 'fa-pro-ava'];
      return Array.isArray(parsed) ? (parsed as string[]) : ['fa-dub-radmehr'];
    } catch {
      return ['fa-dub-radmehr'];
    }
  });

  const [tracks, setTracks] = useState<NarrationTrack[]>([]);
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [synthError, setSynthError] = useState<string | null>(null);
  const generationAbortRef = useRef<AbortController | null>(null);

  const [bgmSettings, setBgmSettings] = useState<BgmMixSettings>({
    enabled: false,
    trackId: PRESET_BGM_TRACKS[0]?.id ?? 'bgm-lit-ghazal-shour',
    musicVolume: 0.25,
    duckAmount: 0.65,
    fadeInSec: 1.5,
    fadeOutSec: 2.0,
  });

  const [storyTitle, setStoryTitle] = useState<string>(
    uiLang === 'fa' ? 'مستند پژوهشی آوا' : 'Ava Documentary Storyboard'
  );
  const [storySourceUrl, setStorySourceUrl] = useState<string | undefined>(undefined);
  const [docSurface, setDocSurface] = useState<DocumentarySurfaceId>('map-board');
  const [docScenes, setDocScenes] = useState<DocumentaryScene[]>([]);
  const [timelineRows, setTimelineRows] = useState<AudioTimelineEvent[]>([]);

  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [savedProjects, setSavedProjects] = useState<SavedProjectItem[]>(() =>
    loadSavedProjects()
  );

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCustomVoiceOpen, setIsCustomVoiceOpen] = useState(false);
  const [isCoachOpen, setIsCoachOpen] = useState(false);
  const [isCoachPreFlightGate, setIsCoachPreFlightGate] = useState(false);
  const [isWarmupOpen, setIsWarmupOpen] = useState(false);

  const copy = COPY[uiLang];

  const allVoices = useMemo(
    () => [...customVoices, ...VOICE_PROFILES],
    [customVoices]
  );

  useEffect(() => {
    try {
      const payload: StoredPrefs = {
        uiLang,
        themeId,
        fontScale,
        complexity,
        direction,
        pace,
        languageHint,
        autoPlayNext,
        sidebarCollapsed,
      };
      localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }

    const html = document.documentElement;
    html.lang = uiLang;
    html.dir = uiLang === 'fa' ? 'rtl' : 'ltr';
    html.setAttribute('data-theme', themeId);
    html.setAttribute('data-font-scale', fontScale);
    if (themeId === 'midnight' || themeId === 'graphite') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [
    uiLang,
    themeId,
    fontScale,
    complexity,
    direction,
    pace,
    languageHint,
    autoPlayNext,
    sidebarCollapsed,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_VOICES_KEY, JSON.stringify(customVoices));
    } catch {
      // ignore
    }
  }, [customVoices]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITE_VOICES_KEY, JSON.stringify(favoriteVoiceIds));
    } catch {
      // ignore
    }
  }, [favoriteVoiceIds]);

  useEffect(() => {
    let active = true;
    void loadPersistedHistory().then((items) => {
      if (active) setHistoryItems(items);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleFavoriteVoice = useCallback((voiceId: string) => {
    setFavoriteVoiceIds((prev) =>
      prev.includes(voiceId) ? prev.filter((id) => id !== voiceId) : [voiceId, ...prev]
    );
  }, []);

  const handleCreatedCustomVoice = useCallback((voice: VoiceProfile) => {
    setCustomVoices((prev) => [voice, ...prev.filter((v) => v.id !== voice.id)]);
    setSelectedVoiceId(voice.id);
  }, []);

  const handleDeleteCustomVoice = useCallback((voiceId: string) => {
    setCustomVoices((prev) => prev.filter((v) => v.id !== voiceId));
    setSelectedVoiceId((curr) => (curr === voiceId ? 'fa-dub-radmehr' : curr));
  }, []);

  const handleChangeUiLang = useCallback(
    (nextLang: UiLanguage) => {
      setUiLang(nextLang);
      if (scriptText === SAMPLE_SCRIPTS.fa && nextLang === 'en') {
        setScriptText(SAMPLE_SCRIPTS.en);
      } else if (scriptText === SAMPLE_SCRIPTS.en && nextLang === 'fa') {
        setScriptText(SAMPLE_SCRIPTS.fa);
      }
      if (dialogueTurns === INITIAL_FA_TURNS && nextLang === 'en') {
        setDialogueTurns(INITIAL_EN_TURNS);
      } else if (dialogueTurns === INITIAL_EN_TURNS && nextLang === 'fa') {
        setDialogueTurns(INITIAL_FA_TURNS);
      }
    },
    [scriptText, dialogueTurns]
  );

  const handleResetDefaults = useCallback(() => {
    setUiLang(DEFAULT_PREFS.uiLang);
    setThemeId(DEFAULT_PREFS.themeId);
    setFontScale(DEFAULT_PREFS.fontScale);
    setComplexity(DEFAULT_PREFS.complexity);
    setDirection(DEFAULT_PREFS.direction);
    setPace(DEFAULT_PREFS.pace);
    setLanguageHint(DEFAULT_PREFS.languageHint);
    setAutoPlayNext(DEFAULT_PREFS.autoPlayNext);
    setSidebarCollapsed(DEFAULT_PREFS.sidebarCollapsed);
  }, []);

  const handleCancelGeneration = useCallback(() => {
    if (!isGenerating) return;
    setIsCancelling(true);
    generationAbortRef.current?.abort();
  }, [isGenerating]);

  const executeSingleSynthesis = useCallback(
    async (textOverride?: string) => {
      const targetText = (textOverride ?? scriptText).trim();
      if (!targetText) return;

      const controller = new AbortController();
      generationAbortRef.current = controller;

      setSynthError(null);
      setIsGenerating(true);
      setIsCancelling(false);

      const selectedVoice =
        allVoices.find((v) => v.id === selectedVoiceId) ?? VOICE_PROFILES[0];
      const wpm = PACE_DIRECTIVES[pace]?.wpm ?? 142;
      const parts = splitScriptIntoMaxTwoMinuteParts(targetText, wpm);
      const createdTracks: NarrationTrack[] = [];
      const toneOpt = TONE_OPTIONS.find((t) => t.id === toneId);
      const toneLabel = toneOpt
        ? uiLang === 'fa'
          ? toneOpt.labelFa
          : toneOpt.labelEn
        : toneId;
      const voiceLabel = uiLang === 'fa' ? selectedVoice.nameFa : selectedVoice.nameEn;

      setGenerationProgress({ current: 0, total: parts.length });

      try {
        for (let i = 0; i < parts.length; i++) {
          if (controller.signal.aborted) break;
          setGenerationProgress({ current: i + 1, total: parts.length });

          const partText = parts[i];
          const synth = await postApiJson<{
            audioBase64: string;
            mimeType?: string;
            durationSeconds?: number;
            byteLength?: number;
          }>(
            '/api/tts/synthesize',
            {
              mode: 'single',
              text: partText,
              voiceId: selectedVoice.id,
              customVoiceStyle: selectedVoice.isCustom
                ? selectedVoice.voiceStyleDirective
                : undefined,
              prebuiltVoiceName: selectedVoice.geminiVoiceName,
              warmthPreset: selectedVoice.warmthPreset,
              toneId,
              pace,
              languageHint,
            },
            uiLang,
            { signal: controller.signal }
          );

          const url = base64WavToObjectUrl(
            synth.audioBase64,
            synth.mimeType || 'audio/wav'
          );
          const measuredDuration =
            synth.durationSeconds && synth.durationSeconds > 0
              ? synth.durationSeconds
              : await getWavDurationSeconds(url);
          const rawBytes = Math.round((synth.audioBase64.length * 3) / 4);

          createdTracks.push({
            id: `trk-${Date.now()}-${i + 1}`,
            partIndex: i + 1,
            totalParts: parts.length,
            partText,
            partExcerpt: partText.slice(0, 120),
            url,
            mimeType: synth.mimeType || 'audio/wav',
            durationSeconds: measuredDuration,
            fileSizeBytes: synth.byteLength || rawBytes,
            usedVoiceName: voiceLabel,
          });
        }

        if (createdTracks.length > 0) {
          setTracks(createdTracks);
          setActiveTrackIdx(0);

          const primaryTrack = createdTracks[0];
          const histEntry: HistoryItem = {
            id: `hist-${Date.now()}`,
            createdAt: Date.now(),
            mode: 'single',
            language: detectScriptLanguage(targetText),
            voiceId: selectedVoice.id,
            voiceLabel,
            toneId,
            toneLabel,
            textPreview: targetText.slice(0, 140),
            fullText: targetText,
            durationSeconds: createdTracks.reduce((s, t) => s + t.durationSeconds, 0),
            fileSizeBytes: createdTracks.reduce((s, t) => s + t.fileSizeBytes, 0),
            audioUrl: primaryTrack.url,
          };
          setHistoryItems((prev) => [histEntry, ...prev]);
          void saveHistoryEntryToIdb(histEntry);
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setSynthError(
            err instanceof Error
              ? err.message
              : uiLang === 'fa'
                ? 'تولید صدا با خطا مواجه شد.'
                : 'Audio generation failed.'
          );
        }
      } finally {
        generationAbortRef.current = null;
        setIsGenerating(false);
        setIsCancelling(false);
        setGenerationProgress(null);
      }
    },
    [
      allVoices,
      languageHint,
      pace,
      scriptText,
      selectedVoiceId,
      toneId,
      uiLang,
    ]
  );

  const handleRequestSingleGenerate = useCallback(() => {
    if (!scriptText.trim() || isGenerating) return;
    setIsCoachPreFlightGate(true);
    setIsCoachOpen(true);
  }, [scriptText, isGenerating]);

  const handleGenerateDialogue = useCallback(async () => {
    const validTurns = dialogueTurns.filter((t) => t.text.trim());
    if (validTurns.length === 0 || isGenerating) return;

    const controller = new AbortController();
    generationAbortRef.current = controller;

    setSynthError(null);
    setIsGenerating(true);
    setIsCancelling(false);

    const voiceA = allVoices.find((v) => v.id === speakerAVoiceId) ?? VOICE_PROFILES[0];
    const voiceB = allVoices.find((v) => v.id === speakerBVoiceId) ?? VOICE_PROFILES[1];
    const voiceC = allVoices.find((v) => v.id === speakerCVoiceId) ?? VOICE_PROFILES[2];

    const wpm = PACE_DIRECTIVES[pace]?.wpm ?? 142;
    const batches = splitDialogueTurnsIntoMaxTwoMinuteBatches(validTurns, wpm);
    const createdTracks: NarrationTrack[] = [];
    const toneOpt = TONE_OPTIONS.find((t) => t.id === toneId);
    const toneLabel = toneOpt
      ? uiLang === 'fa'
        ? toneOpt.labelFa
        : toneOpt.labelEn
      : toneId;

    const combinedVoiceLabel =
      speakerCount === 3
        ? `${uiLang === 'fa' ? voiceA.nameFa : voiceA.nameEn} + ${uiLang === 'fa' ? voiceB.nameFa : voiceB.nameEn} + ${uiLang === 'fa' ? voiceC.nameFa : voiceC.nameEn}`
        : `${uiLang === 'fa' ? voiceA.nameFa : voiceA.nameEn} + ${uiLang === 'fa' ? voiceB.nameFa : voiceB.nameEn}`;

    setGenerationProgress({ current: 0, total: batches.length });

    try {
      for (let i = 0; i < batches.length; i++) {
        if (controller.signal.aborted) break;
        setGenerationProgress({ current: i + 1, total: batches.length });

        const batchTurns = batches[i];
        const synth = await postApiJson<{
          audioBase64: string;
          mimeType?: string;
          durationSeconds?: number;
          byteLength?: number;
        }>(
          '/api/tts/synthesize',
          {
            mode: 'dialogue',
            speakerCount,
            turns: batchTurns,
            speakerAVoiceId: voiceA.id,
            speakerBVoiceId: voiceB.id,
            speakerCVoiceId: voiceC.id,
            speakerAPrebuilt: voiceA.geminiVoiceName,
            speakerBPrebuilt: voiceB.geminiVoiceName,
            speakerCPrebuilt: voiceC.geminiVoiceName,
            toneId,
            pace,
            languageHint,
          },
          uiLang,
          { signal: controller.signal }
        );

        const url = base64WavToObjectUrl(
          synth.audioBase64,
          synth.mimeType || 'audio/wav'
        );
        const measuredDuration =
          synth.durationSeconds && synth.durationSeconds > 0
            ? synth.durationSeconds
            : await getWavDurationSeconds(url);
        const rawBytes = Math.round((synth.audioBase64.length * 3) / 4);

        const flatText = batchTurns.map((t) => `${t.speaker}: ${t.text}`).join('\n');
        createdTracks.push({
          id: `dlg-${Date.now()}-${i + 1}`,
          partIndex: i + 1,
          totalParts: batches.length,
          partText: flatText,
          partExcerpt: flatText.slice(0, 120),
          url,
          mimeType: synth.mimeType || 'audio/wav',
          durationSeconds: measuredDuration,
          fileSizeBytes: synth.byteLength || rawBytes,
          usedVoiceName: combinedVoiceLabel,
        });
      }

      if (createdTracks.length > 0) {
        setTracks(createdTracks);
        setActiveTrackIdx(0);

        const fullDialogueText = validTurns
          .map((t) => `${t.speaker}: ${t.text}`)
          .join('\n');
        const histEntry: HistoryItem = {
          id: `hist-dlg-${Date.now()}`,
          createdAt: Date.now(),
          mode: 'dialogue',
          language: detectScriptLanguage(fullDialogueText),
          voiceId: voiceA.id,
          voiceLabel: combinedVoiceLabel,
          toneId,
          toneLabel,
          textPreview: fullDialogueText.slice(0, 140),
          fullText: fullDialogueText,
          dialogueTurns: validTurns,
          durationSeconds: createdTracks.reduce((s, t) => s + t.durationSeconds, 0),
          fileSizeBytes: createdTracks.reduce((s, t) => s + t.fileSizeBytes, 0),
          audioUrl: createdTracks[0].url,
        };
        setHistoryItems((prev) => [histEntry, ...prev]);
        void saveHistoryEntryToIdb(histEntry);
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setSynthError(
          err instanceof Error
            ? err.message
            : uiLang === 'fa'
              ? 'تولید دیالوگ ناموفق بود.'
              : 'Dialogue generation failed.'
        );
      }
    } finally {
      generationAbortRef.current = null;
      setIsGenerating(false);
      setIsCancelling(false);
      setGenerationProgress(null);
    }
  }, [
    allVoices,
    dialogueTurns,
    isGenerating,
    languageHint,
    pace,
    speakerAVoiceId,
    speakerBVoiceId,
    speakerCVoiceId,
    speakerCount,
    toneId,
    uiLang,
  ]);

  const handleTrackAudioUpdated = useCallback(
    (
      idx: number,
      newUrl: string,
      newDurationSec: number,
      newSizeBytes: number,
      updatedText?: string
    ) => {
      setTracks((prev) =>
        prev.map((trk, i) =>
          i === idx
            ? {
                ...trk,
                url: newUrl,
                durationSeconds: newDurationSec,
                fileSizeBytes: newSizeBytes,
                partText: updatedText ?? trk.partText,
              }
            : trk
        )
      );
      if (updatedText && tracks.length === 1 && mode === 'single') {
        setScriptText(updatedText);
      }
    },
    [mode, tracks.length]
  );

  const handleApplyDocumentaryPlan = useCallback(
    (plan: DocumentaryScriptPlan, _category: DocumentaryCategory) => {
      const title = uiLang === 'fa' ? plan.storyTitleFa : plan.storyTitleEn;
      if (title) setStoryTitle(title);
      if (plan.sourceUrl) setStorySourceUrl(plan.sourceUrl);
      if (plan.recommendedSurface) setDocSurface(plan.recommendedSurface);
      setToneId('cinematic');
      setDocScenes(plan.beats ?? []);
      setTimelineRows([]);

      if (plan.narrationFormat === 'dialogue' && plan.dialogueTurns && plan.dialogueTurns.length > 0) {
        setMode('dialogue');
        setSpeakerCount(plan.speakerCount === 3 ? 3 : 2);
        setDialogueTurns(
          plan.dialogueTurns.map((t, idx) => ({
            id: `doc-turn-${Date.now()}-${idx}`,
            speaker: t.speaker,
            text: t.text,
          }))
        );
      } else {
        setMode('single');
        setScriptText(plan.cleanVoiceoverScript || '');
      }
    },
    [uiLang]
  );

  const handleSaveCurrentStudio = useCallback(
    (customTitle?: string) => {
      const autoTitle =
        customTitle?.trim() ||
        storyTitle ||
        scriptText.split('\n')[0]?.slice(0, 48) ||
        (uiLang === 'fa' ? 'پروژه استودیو آوا' : 'Ava Studio Project');

      const newProject: SavedProjectItem = {
        id: `proj-${Date.now()}`,
        title: autoTitle,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        mode,
        scriptText,
        dialogueTurns,
        dialogueSpeakerCount: speakerCount,
        selectedVoiceId,
        speakerAVoiceId,
        speakerBVoiceId,
        speakerCVoiceId,
        selectedToneId: toneId,
        pace,
        languageHint,
        direction,
      };
      setSavedProjects((prev) => upsertSavedProject(prev, newProject));
    },
    [
      dialogueTurns,
      direction,
      languageHint,
      mode,
      pace,
      scriptText,
      selectedVoiceId,
      speakerAVoiceId,
      speakerBVoiceId,
      speakerCVoiceId,
      speakerCount,
      storyTitle,
      toneId,
      uiLang,
    ]
  );

  const handleLoadProject = useCallback((project: SavedProjectItem) => {
    setMode(project.mode);
    setScriptText(project.scriptText);
    setDialogueTurns(project.dialogueTurns);
    setSpeakerCount(project.dialogueSpeakerCount);
    setSelectedVoiceId(project.selectedVoiceId);
    setSpeakerAVoiceId(project.speakerAVoiceId);
    setSpeakerBVoiceId(project.speakerBVoiceId);
    setSpeakerCVoiceId(project.speakerCVoiceId);
    setToneId(project.selectedToneId);
    setPace(project.pace);
    setLanguageHint(project.languageHint);
    setDirection(project.direction);
    setActiveTab('studio');
  }, []);

  const handleRenameProject = useCallback((projectId: string, newTitle: string) => {
    setSavedProjects((prev) => {
      const target = prev.find((p) => p.id === projectId);
      if (!target) return prev;
      return upsertSavedProject(prev, { ...target, title: newTitle, updatedAt: Date.now() });
    });
  }, []);

  const handleDeleteProject = useCallback((projectId: string) => {
    setSavedProjects((prev) => deleteSavedProjectById(prev, projectId));
  }, []);

  const handlePlayHistoryItem = useCallback((item: HistoryItem) => {
    setTracks([
      {
        id: item.id,
        partIndex: 1,
        totalParts: 1,
        partExcerpt: item.textPreview,
        partText: item.fullText,
        url: item.audioUrl,
        durationSeconds: item.durationSeconds,
        fileSizeBytes: item.fileSizeBytes,
        usedVoiceName: item.voiceLabel,
      },
    ]);
    setActiveTrackIdx(0);
    setActiveTab('studio');
  }, []);

  const handleRestoreHistoryScript = useCallback((item: HistoryItem) => {
    if (item.mode === 'dialogue' && item.dialogueTurns?.length) {
      setMode('dialogue');
      setDialogueTurns(item.dialogueTurns);
    } else {
      setMode('single');
      setScriptText(item.fullText);
    }
    setSelectedVoiceId(item.voiceId);
    setToneId(item.toneId);
    setActiveTab('studio');
  }, []);

  const handleDownloadHistoryItem = useCallback(
    async (item: HistoryItem, format: 'wav' | 'mp3') => {
      await downloadFormattedAudio(
        item.audioUrl,
        `ava-history-${item.id}`,
        format
      );
    },
    []
  );

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistoryItems((prev) => prev.filter((item) => item.id !== id));
    void deleteHistoryEntryFromIdb(id);
  }, []);

  const handleClearAllHistory = useCallback(() => {
    setHistoryItems([]);
    void clearAllHistoryInIdb();
  }, []);

  const estimatedDurationSeconds = useMemo(() => {
    const combinedTracksSec = tracks.reduce((s, t) => s + (t.durationSeconds || 0), 0);
    if (combinedTracksSec > 0) return combinedTracksSec;
    if (mode === 'dialogue') {
      return estimateNarrationSeconds(
        dialogueTurns.map((t) => t.text).join(' '),
        pace
      );
    }
    return estimateNarrationSeconds(scriptText, pace);
  }, [dialogueTurns, mode, pace, scriptText, tracks]);

  const activeCoachScript = useMemo(() => {
    if (mode === 'dialogue') {
      return dialogueTurns
        .map((t) => `${t.speaker}: ${t.text}`)
        .filter((line) => line.trim())
        .join('\n');
    }
    return scriptText;
  }, [dialogueTurns, mode, scriptText]);

  return (
    <div className="min-h-screen flex flex-col studio-canvas studio-ink">
      <Header
        copy={copy}
        uiLang={uiLang}
        onChangeUiLang={handleChangeUiLang}
        themeId={themeId}
        onChangeTheme={setThemeId}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <div className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-8 py-5 flex items-start gap-6">
        <StudioSidebar
          copy={copy}
          uiLang={uiLang}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onQuickDocWizard={() => {
            setActiveTab('studio');
            setMode('single');
            setDocWizardExpandSignal((n) => n + 1);
          }}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          counts={{
            projects: savedProjects.length,
            favorites: favoriteVoiceIds.length,
            history: historyItems.length,
          }}
        />

        <main className="flex-1 min-w-0 space-y-5">
          {activeTab === 'studio' && (
            <>
              <StudioDashboardHeader
                copy={copy}
                uiLang={uiLang}
                complexity={complexity}
                activeTab={activeTab}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onOpenDocumentaryWizard={() => setDocWizardExpandSignal((n) => n + 1)}
              />

              {complexity === 'advanced' && (
                <StudioHeroBanner
                  copy={copy}
                  uiLang={uiLang}
                  complexity={complexity}
                  activeTab={activeTab}
                  onOpenSettings={() => setIsSettingsOpen(true)}
                  onOpenDocumentaryWizard={() => setDocWizardExpandSignal((n) => n + 1)}
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'single' as StudioMode, label: copy.modeSingle, icon: Mic },
                  { id: 'dialogue' as StudioMode, label: copy.modeDialogue, icon: Users },
                  { id: 'literary' as StudioMode, label: copy.modeLiterary, icon: BookOpen },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMode(tab.id)}
                      className={`min-h-[48px] px-4 py-3 rounded-2xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        active
                          ? 'studio-accent-bg border-transparent shadow-sm'
                          : 'studio-border studio-surface hover:border-[var(--studio-accent)] studio-ink'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {mode === 'literary' ? (
                <LiteraryStudioPanel
                  copy={copy}
                  uiLang={uiLang}
                  onUseInNarration={(payload) => {
                    setScriptText(payload.text);
                    if (payload.voiceId) setSelectedVoiceId(payload.voiceId);
                    if (payload.toneId) setToneId(payload.toneId);
                    if (payload.bgmTrackId) {
                      setBgmSettings((prev) => ({
                        ...prev,
                        enabled: true,
                        trackId: payload.bgmTrackId!,
                      }));
                    }
                    setMode('single');
                  }}
                  onUseInDialogue={(payload) => {
                    setDialogueTurns(
                      payload.turns.map((t, i) => ({
                        id: `lit-turn-${Date.now()}-${i}`,
                        speaker: t.speaker,
                        text: t.text,
                      }))
                    );
                    const hasC = payload.turns.some((t) => t.speaker === 'C');
                    setSpeakerCount(hasC ? 3 : 2);
                    setMode('dialogue');
                  }}
                />
              ) : (
                <>
                  <DocumentaryTopicStagePanel
                    copy={copy}
                    uiLang={uiLang}
                    complexity={complexity}
                    pace={pace}
                    currentMode={mode}
                    expandSignal={docWizardExpandSignal}
                    onApplyPlan={handleApplyDocumentaryPlan}
                  />

                  {synthError && (
                    <div
                      className="rounded-2xl studio-alert-error px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5"
                      role="alert"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">{synthError}</div>
                        <div className="text-xs opacity-90">{copy.errorRecoveryHint}</div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    <div className="xl:col-span-7 space-y-5">
                      {mode === 'single' ? (
                        <ScriptEditorPanel
                          copy={copy}
                          uiLang={uiLang}
                          complexity={complexity}
                          scriptText={scriptText}
                          onChangeScript={setScriptText}
                          languageHint={languageHint}
                          onChangeLanguageHint={setLanguageHint}
                          direction={direction}
                          onChangeDirection={setDirection}
                          toneId={toneId}
                          onChangeTone={setToneId}
                          pace={pace}
                          onChangePace={setPace}
                          isGenerating={isGenerating}
                          isCancelling={isCancelling}
                          generationProgress={generationProgress}
                          onGenerate={handleRequestSingleGenerate}
                          onCancelGenerate={handleCancelGeneration}
                          onOpenVoiceCoach={() => {
                            setIsCoachPreFlightGate(false);
                            setIsCoachOpen(true);
                          }}
                          onOpenWarmupModal={() => setIsWarmupOpen(true)}
                        />
                      ) : (
                        <DialogueEditor
                          copy={copy}
                          uiLang={uiLang}
                          speakerCount={speakerCount}
                          onChangeSpeakerCount={setSpeakerCount}
                          turns={dialogueTurns}
                          onChangeTurns={setDialogueTurns}
                          voices={allVoices}
                          speakerAVoiceId={speakerAVoiceId}
                          speakerBVoiceId={speakerBVoiceId}
                          speakerCVoiceId={speakerCVoiceId}
                          onChangeSpeakerAVoice={setSpeakerAVoiceId}
                          onChangeSpeakerBVoice={setSpeakerBVoiceId}
                          onChangeSpeakerCVoice={setSpeakerCVoiceId}
                          toneId={toneId}
                          onChangeTone={setToneId}
                          pace={pace}
                          onChangePace={setPace}
                          isGenerating={isGenerating}
                          isCancelling={isCancelling}
                          onGenerate={() => void handleGenerateDialogue()}
                          onCancelGenerate={handleCancelGeneration}
                          onOpenVoiceCoach={() => {
                            setIsCoachPreFlightGate(false);
                            setIsCoachOpen(true);
                          }}
                        />
                      )}

                      <AudioPlayerPanel
                        copy={copy}
                        uiLang={uiLang}
                        tracks={tracks}
                        activeTrackIdx={activeTrackIdx}
                        onSelectTrack={setActiveTrackIdx}
                        autoPlayNext={autoPlayNext}
                        onToggleAutoPlayNext={setAutoPlayNext}
                        playbackRate={playbackRate}
                        onChangePlaybackRate={setPlaybackRate}
                        scriptText={scriptText}
                        voiceId={selectedVoiceId}
                        toneId={toneId}
                        pace={pace}
                        languageHint={languageHint}
                        mode={mode}
                        onTrackAudioUpdated={handleTrackAudioUpdated}
                        onClearTracks={() => setTracks([])}
                        onOpenVoiceCoach={() => {
                          setIsCoachPreFlightGate(false);
                          setIsCoachOpen(true);
                        }}
                        onOpenWarmup={() => setIsWarmupOpen(true)}
                      />

                      <BackgroundMusicPanel
                        copy={copy}
                        uiLang={uiLang}
                        settings={bgmSettings}
                        onChangeSettings={setBgmSettings}
                        partTracks={tracks}
                      />
                    </div>

                    <div className="xl:col-span-5 space-y-5">
                      {mode === 'single' && (
                        <VoiceSelectorPanel
                          copy={copy}
                          uiLang={uiLang}
                          voices={allVoices}
                          selectedVoiceId={selectedVoiceId}
                          onSelectVoice={setSelectedVoiceId}
                          favoriteVoiceIds={favoriteVoiceIds}
                          onToggleFavorite={handleToggleFavoriteVoice}
                          onOpenCustomBuilder={() => setIsCustomVoiceOpen(true)}
                          onDeleteCustomVoice={handleDeleteCustomVoice}
                        />
                      )}

                      <SmartAdvisorPanel
                        copy={copy}
                        uiLang={uiLang}
                        mode={mode}
                        scriptText={scriptText}
                        dialogueTurns={dialogueTurns}
                        speakerCount={speakerCount}
                        voices={allVoices}
                        onApplySingleRecommendation={(rec: ScriptRecommendation) => {
                          if (rec.recommendedVoiceId) setSelectedVoiceId(rec.recommendedVoiceId);
                          if (rec.recommendedTone) setToneId(rec.recommendedTone);
                          if (rec.recommendedPace) setPace(rec.recommendedPace);
                        }}
                        onApplyDialogueCast={(rec: DialogueCastRecommendation) => {
                          if (rec.speakerAVoiceId) setSpeakerAVoiceId(rec.speakerAVoiceId);
                          if (rec.speakerBVoiceId) setSpeakerBVoiceId(rec.speakerBVoiceId);
                          if (rec.speakerCVoiceId) setSpeakerCVoiceId(rec.speakerCVoiceId);
                          if (rec.recommendedTone) setToneId(rec.recommendedTone);
                        }}
                      />
                    </div>
                  </div>

                  <StudioHistoryPanel
                    copy={copy}
                    uiLang={uiLang}
                    items={historyItems}
                    onPlayItem={handlePlayHistoryItem}
                    onRestoreScript={handleRestoreHistoryScript}
                    onDownloadItem={handleDownloadHistoryItem}
                    onDeleteItem={handleDeleteHistoryItem}
                    onViewAllHistory={() => setActiveTab('history')}
                  />
                </>
              )}
            </>
          )}

          {activeTab === 'projects' && (
            <ProjectsView
              copy={copy}
              uiLang={uiLang}
              projects={savedProjects}
              customVoices={customVoices}
              onSaveCurrentStudio={handleSaveCurrentStudio}
              onLoadProject={handleLoadProject}
              onRenameProject={handleRenameProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeTab === 'voices' && (
            <VoiceSelectorPanel
              copy={copy}
              uiLang={uiLang}
              voices={allVoices}
              selectedVoiceId={selectedVoiceId}
              onSelectVoice={(id) => {
                setSelectedVoiceId(id);
                setActiveTab('studio');
              }}
              favoriteVoiceIds={favoriteVoiceIds}
              onToggleFavorite={handleToggleFavoriteVoice}
              onOpenCustomBuilder={() => setIsCustomVoiceOpen(true)}
              onDeleteCustomVoice={handleDeleteCustomVoice}
            />
          )}

          {activeTab === 'favorites' && (
            <VoiceSelectorPanel
              copy={copy}
              uiLang={uiLang}
              voices={allVoices}
              selectedVoiceId={selectedVoiceId}
              onSelectVoice={(id) => {
                setSelectedVoiceId(id);
                setActiveTab('studio');
              }}
              favoriteVoiceIds={favoriteVoiceIds}
              onToggleFavorite={handleToggleFavoriteVoice}
              onOpenCustomBuilder={() => setIsCustomVoiceOpen(true)}
              onDeleteCustomVoice={handleDeleteCustomVoice}
              onlyFavorites
            />
          )}

          {activeTab === 'visuals' && (
            <DocumentaryVisualsPanel
              copy={copy}
              uiLang={uiLang}
              complexity={complexity}
              scriptText={
                mode === 'dialogue'
                  ? dialogueTurns.map((t) => `${t.speaker}: ${t.text}`).join('\n')
                  : scriptText
              }
              partTracks={tracks}
              estimatedDurationSeconds={estimatedDurationSeconds}
              storyTitle={storyTitle}
              storySourceUrl={storySourceUrl}
              surface={docSurface}
              onChangeSurface={setDocSurface}
              scenes={docScenes}
              onChangeScenes={setDocScenes}
              timelineRows={timelineRows}
              onChangeTimelineRows={setTimelineRows}
            />
          )}

          {activeTab === 'extractor' && (
            <VideoAudioExtractorView
              copy={copy}
              uiLang={uiLang}
              onSendTranscriptToStudio={(text) => {
                setScriptText(text);
                setMode('single');
                setActiveTab('studio');
              }}
              onCreatedCustomVoice={(v) => {
                handleCreatedCustomVoice(v);
                setActiveTab('voices');
              }}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              copy={copy}
              uiLang={uiLang}
              items={historyItems}
              onPlayItem={handlePlayHistoryItem}
              onRestoreScript={handleRestoreHistoryScript}
              onDownloadItem={handleDownloadHistoryItem}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearAllHistory}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              copy={copy}
              uiLang={uiLang}
              history={historyItems}
              projects={savedProjects}
              favoriteVoiceIds={favoriteVoiceIds}
              customVoices={customVoices}
            />
          )}

          {activeTab === 'help' && <HelpFaqView copy={copy} uiLang={uiLang} />}
        </main>
      </div>

      {/* Centered Desktop Footer with Creator Signature */}
      <footer className="mt-10 border-t studio-border-subtle studio-surface py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-3 items-center gap-3 text-xs studio-ink-muted">
          <div className="flex items-center justify-center md:justify-start gap-2 font-semibold">
            <Sparkles className="w-3.5 h-3.5 studio-accent-text shrink-0" />
            <span>
              {copy.appName} — {copy.appTagline}
            </span>
          </div>

          <div className="flex items-center justify-center md:justify-self-center">
            <span className="inline-flex items-center gap-2 px-5 py-2 rounded-xl border border-[var(--studio-accent)]/50 studio-accent-soft font-extrabold studio-ink text-xs sm:text-sm tracking-wide shadow-xs">
              {copy.footerCreatorLabel}
            </span>
          </div>

          <div className="flex items-center justify-center md:justify-end gap-2 font-mono tabular-nums text-[11px]">
            <span>{uiLang === 'fa' ? 'استودیو پخش دوزبانه' : 'Bilingual Broadcast Studio'}</span>
            <span aria-hidden="true">·</span>
            <span>{historyItems.length}</span>
            <History className="w-3.5 h-3.5 opacity-70" />
          </div>
        </div>
      </footer>

      <StudioSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        copy={copy}
        uiLang={uiLang}
        onChangeUiLang={handleChangeUiLang}
        themeId={themeId}
        onChangeTheme={setThemeId}
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        complexity={complexity}
        onChangeComplexity={setComplexity}
        direction={direction}
        onChangeDirection={setDirection}
        pace={pace}
        onChangePace={setPace}
        languageHint={languageHint}
        onChangeLanguageHint={setLanguageHint}
        autoPlayNext={autoPlayNext}
        onChangeAutoPlayNext={setAutoPlayNext}
        onResetDefaults={handleResetDefaults}
      />

      <CustomVoiceBuilder
        isOpen={isCustomVoiceOpen}
        onClose={() => setIsCustomVoiceOpen(false)}
        copy={copy}
        uiLang={uiLang}
        onCreatedVoice={handleCreatedCustomVoice}
      />

      <VoiceCoachPanel
        isOpen={isCoachOpen}
        onClose={() => {
          setIsCoachOpen(false);
          setIsCoachPreFlightGate(false);
        }}
        copy={copy}
        uiLang={uiLang}
        initialScriptText={activeCoachScript}
        isPreFlightGate={isCoachPreFlightGate}
        onApplyToStudio={(payload) => {
          if (mode === 'single') {
            setScriptText(payload.text);
          } else {
            const lines = payload.text
              .split(/\n+/)
              .map((l) => l.trim())
              .filter(Boolean);
            const parsed: DialogueTurn[] = lines.map((line, i) => {
              const m = line.match(/^([ABC]):\s*(.+)$/i);
              const speaker =
                (m?.[1]?.toUpperCase() as DialogueSpeakerId) || (i % 2 === 0 ? 'A' : 'B');
              return {
                id: `coach-turn-${Date.now()}-${i}`,
                speaker,
                text: (m?.[2] ?? line).trim(),
              };
            });
            if (parsed.length > 0) setDialogueTurns(parsed);
          }
          if (payload.toneId) setToneId(payload.toneId);
          if (payload.pace) setPace(payload.pace);
          setIsCoachOpen(false);
          setIsCoachPreFlightGate(false);
        }}
        onAuthorizeNarration={(payload) => {
          if (payload.applyToEditor && payload.textToSynthesize?.trim()) {
            setScriptText(payload.textToSynthesize);
          }
          if (payload.toneId) setToneId(payload.toneId);
          if (payload.pace) setPace(payload.pace);
          setIsCoachOpen(false);
          setIsCoachPreFlightGate(false);
          void executeSingleSynthesis(payload.textToSynthesize || scriptText);
        }}
      />

      <VoiceCoachWarmupModal
        isOpen={isWarmupOpen}
        onClose={() => setIsWarmupOpen(false)}
        uiLang={uiLang}
        preferredLang={detectScriptLanguage(scriptText) === 'en' ? 'en' : 'fa'}
      />
    </div>
  );
}
