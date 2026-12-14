import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Clock,
  Download,
  Film,
  ImagePlus,
  Info,
  LoaderCircle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { postApiJson } from '../utils/api';
import { downloadAudioUrl, formatTime } from '../utils/audio';
import {
  exportDocumentaryVideoWithAudio,
  findSceneIndexAtTime,
  normalizeScenesTiming,
  preloadCustomImages,
  renderDocumentaryFrame,
  renderScenePreviewDataUrl,
  renderSceneToPngBlob,
} from '../utils/evidenceBoardRenderer';
import { prepareCompactAudioUrlBase64 } from '../utils/videoAudio';
import type { CopyStrings } from '../data/i18n';
import type {
  AudioTimelineEvent,
  DocumentaryAnnotationMode,
  DocumentaryBeatType,
  DocumentaryScene,
  DocumentarySurfaceId,
  NarrationTrack,
  RealPhotoCandidate,
  UiComplexity,
  UiLanguage,
} from '../types/narration';

interface DocumentaryVisualsPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  complexity?: UiComplexity;
  scriptText: string;
  partTracks: NarrationTrack[];
  estimatedDurationSeconds: number;
  storyTitle: string;
  storySourceUrl?: string;
  surface: DocumentarySurfaceId;
  onChangeSurface: (s: DocumentarySurfaceId) => void;
  scenes: DocumentaryScene[];
  onChangeScenes: (scenes: DocumentaryScene[]) => void;
  timelineRows: AudioTimelineEvent[];
  onChangeTimelineRows: (rows: AudioTimelineEvent[]) => void;
}

const BEAT_TYPE_OPTIONS: DocumentaryBeatType[] = [
  'REVEAL_PHOTO',
  'MAP_PIN',
  'DOC_FOCUS',
  'HIGHLIGHT_LINE',
  'YEAR_CARD',
  'STAMP',
  'VINTAGE_2D',
  'NETWORK_REVEAL',
  'THESIS',
  'TITLE_GLITCH',
];

export function DocumentaryVisualsPanel({
  copy,
  uiLang,
  complexity = 'beginner',
  scriptText,
  partTracks,
  estimatedDurationSeconds,
  storyTitle,
  storySourceUrl,
  surface,
  onChangeSurface,
  scenes,
  onChangeScenes,
  timelineRows,
  onChangeTimelineRows,
}: DocumentaryVisualsPanelProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const syncedAudioRef = useRef<HTMLAudioElement>(null);
  const sliceAudioRef = useRef<HTMLAudioElement>(null);
  const rafRef = useRef<number>(0);
  const activeAudioPartIdxRef = useRef<number>(0);
  const lastSyncedAudioSigRef = useRef<string>('');

  const [isExtractingTimeline, setIsExtractingTimeline] = useState(false);
  const [timelineError, setTimelineError] = useState<string | null>(null);
  const [isGeneratingScenes, setIsGeneratingScenes] = useState(false);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [isEnrichingPhotos, setIsEnrichingPhotos] = useState(false);

  const [loadedImages, setLoadedImages] = useState<Map<string, HTMLImageElement>>(
    () => new Map()
  );
  const [isPlayingSynced, setIsPlayingSynced] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [activeAudioPartIdx, setActiveAudioPartIdx] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1 | 1.25 | 1.5>(1);

  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [showAdvancedTimeline, setShowAdvancedTimeline] = useState(false);
  const [expandedSceneIds, setExpandedSceneIds] = useState<Record<string, boolean>>({});

  // Per-scene real photo search modal state
  const [searchingSceneId, setSearchingSceneId] = useState<string | null>(null);
  const [photoSearchQuery, setPhotoSearchQuery] = useState('');
  const [photoSearchResults, setPhotoSearchResults] = useState<RealPhotoCandidate[]>([]);
  const [isSearchingPhotos, setIsSearchingPhotos] = useState(false);

  const surfaceOptions: Array<{ id: DocumentarySurfaceId; label: string }> = [
    { id: 'map-board', label: copy.visualsSurfaceMapBoard },
    { id: 'paper-press', label: copy.visualsSurfacePaperPress },
    { id: 'scrapbook-dossier', label: copy.visualsSurfaceScrapbook },
    { id: 'chalk-case', label: copy.visualsSurfaceChalk },
    { id: 'digital-coda', label: copy.visualsSurfaceDigital },
    { id: 'museum-exhibit', label: copy.visualsSurfaceMuseum },
    { id: 'noir-cinema', label: copy.visualsSurfaceNoir },
    { id: 'editorial-magazine', label: copy.visualsSurfaceMagazine },
  ];

  const totalAudioDuration = useMemo(() => {
    const sum = partTracks.reduce((acc, t) => acc + (t.durationSeconds || 0), 0);
    return sum > 0 ? sum : Math.max(12, estimatedDurationSeconds || 30);
  }, [partTracks, estimatedDurationSeconds]);

  const partTimings = useMemo(() => {
    let offset = 0;
    return partTracks.map((t, i) => {
      const startSec = offset;
      const endSec = offset + (t.durationSeconds || 0);
      offset = endSec;
      return {
        partNumber: i + 1,
        startSec,
        endSec,
        durationSeconds: t.durationSeconds || 0,
        excerpt: t.partText || t.partExcerpt || '',
      };
    });
  }, [partTracks]);

  const isTimelineOpen =
    complexity === 'advanced' || showAdvancedTimeline || timelineRows.length > 0;

  // Preload custom/real resolved photos into HTMLImageElement map for canvas drawing
  useEffect(() => {
    let cancelled = false;
    void preloadCustomImages(scenes, loadedImages).then((imgMap) => {
      if (!cancelled) setLoadedImages(imgMap);
    });
    return () => {
      cancelled = true;
    };
  }, [scenes]);

  // Distribute timeline table rows proportionally across total duration with zero gaps
  const normalizeTimelineRowsTiming = (
    rows: AudioTimelineEvent[],
    targetTotalSec: number
  ): AudioTimelineEvent[] => {
    if (rows.length === 0 || targetTotalSec <= 0) return rows;
    const rawSpans = rows.map((r) => Math.max(0.8, (Number(r.endSec) || 0) - (Number(r.startSec) || 0)));
    const rawSum = rawSpans.reduce((a, b) => a + b, 0) || rows.length;
    const minSlice = Math.min(1.0, targetTotalSec / (rows.length * 1.4));
    const reserved = minSlice * rows.length;
    const extraPool = Math.max(0, targetTotalSec - reserved);

    let cursor = 0;
    return rows.map((r, i) => {
      const startSec = Number(cursor.toFixed(2));
      const slice = minSlice + (rawSpans[i] / rawSum) * extraPool;
      const endSec =
        i === rows.length - 1
          ? Number(targetTotalSec.toFixed(2))
          : Number(Math.min(targetTotalSec, startSec + slice).toFixed(2));
      cursor = endSec;
      return { ...r, startSec, endSec };
    });
  };

  // Automatically resync scene timings when generated audio durations change
  const audioDurationSig = useMemo(
    () =>
      partTracks.length > 0
        ? `${partTracks.map((t) => `${t.id}:${(t.durationSeconds || 0).toFixed(2)}`).join('|')}`
        : '',
    [partTracks]
  );

  useEffect(() => {
    if (!audioDurationSig || scenes.length === 0) return;
    if (lastSyncedAudioSigRef.current === audioDurationSig) return;
    lastSyncedAudioSigRef.current = audioDurationSig;
    const actualAudioSum = partTracks.reduce((acc, t) => acc + (t.durationSeconds || 0), 0);
    if (actualAudioSum <= 1) return;
    const currentLastEnd = scenes[scenes.length - 1]?.endSec ?? 0;
    if (Math.abs(currentLastEnd - actualAudioSum) > 1.2) {
      onChangeScenes(normalizeScenesTiming(scenes, actualAudioSum));
    }
  }, [audioDurationSig, partTracks, scenes, onChangeScenes]);

  // Apply playbackRate immediately to the synced audio element
  useEffect(() => {
    if (syncedAudioRef.current) {
      syncedAudioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, activeAudioPartIdx]);

  const activeSceneIdx = useMemo(
    () => findSceneIndexAtTime(scenes, playheadSec),
    [scenes, playheadSec]
  );

  // Draw active preview frame on canvas whenever playhead or scenes/surface/images update
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || scenes.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const idx = Math.max(0, activeSceneIdx);
    const activeScene = scenes[idx] ?? scenes[0];
    const prevScene = idx > 0 ? scenes[idx - 1] : undefined;
    const transitionBlend =
      prevScene && isPlayingSynced
        ? Math.max(0, Math.min(1, (playheadSec - activeScene.startSec) / 0.4))
        : 1;
    const span = Math.max(0.5, activeScene.endSec - activeScene.startSec);
    const localProgress = Math.max(
      0,
      Math.min(1, (playheadSec - activeScene.startSec) / span)
    );
    renderDocumentaryFrame(ctx, canvas.width, canvas.height, {
      scene: activeScene,
      surface,
      uiLang,
      progress: isPlayingSynced ? localProgress : 0.72,
      customImages: loadedImages,
      allScenes: scenes,
      previousScene: prevScene,
      transitionBlend,
    });
  }, [playheadSec, activeSceneIdx, scenes, surface, uiLang, loadedImages, isPlayingSynced]);

  // Synced playback animation loop
  useEffect(() => {
    if (!isPlayingSynced) {
      cancelAnimationFrame(rafRef.current);
      return;
    }

    let lastWall = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastWall) / 1000;
      lastWall = now;

      if (partTracks.length > 0 && syncedAudioRef.current) {
        const audio = syncedAudioRef.current;
        const idx = activeAudioPartIdxRef.current;
        const offset = partTimings[idx]?.startSec ?? 0;
        if (audio.readyState >= 1) {
          const t = offset + audio.currentTime;
          setPlayheadSec(Math.min(totalAudioDuration, t));
        }
      } else {
        setPlayheadSec((prev) => {
          const next = prev + dt * playbackRate;
          if (next >= totalAudioDuration) {
            setIsPlayingSynced(false);
            return 0;
          }
          return next;
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlayingSynced, partTracks.length, partTimings, totalAudioDuration, playbackRate]);

  const seekPlayheadTo = async (rawSec: number) => {
    const clamped = Math.max(0, Math.min(totalAudioDuration, rawSec));
    setPlayheadSec(clamped);

    if (partTracks.length > 0 && syncedAudioRef.current) {
      let targetIdx = partTimings.findIndex(
        (pt) => clamped >= pt.startSec && clamped < pt.endSec
      );
      if (targetIdx === -1) {
        targetIdx = clamped >= totalAudioDuration - 0.05 ? partTracks.length - 1 : 0;
      }
      activeAudioPartIdxRef.current = targetIdx;
      setActiveAudioPartIdx(targetIdx);
      const localSec = Math.max(0, clamped - (partTimings[targetIdx]?.startSec ?? 0));
      const targetUrl = partTracks[targetIdx]?.url;
      if (targetUrl && syncedAudioRef.current.src !== targetUrl) {
        syncedAudioRef.current.src = targetUrl;
      }
      syncedAudioRef.current.playbackRate = playbackRate;
      syncedAudioRef.current.currentTime = localSec;
      if (isPlayingSynced) {
        await syncedAudioRef.current.play().catch(() => {});
      }
    }
  };

  const handleToggleSyncedPlayback = async () => {
    if (isPlayingSynced) {
      setIsPlayingSynced(false);
      syncedAudioRef.current?.pause();
      return;
    }

    if (partTracks.length > 0 && syncedAudioRef.current) {
      let targetIdx = partTimings.findIndex(
        (pt) => playheadSec >= pt.startSec && playheadSec < pt.endSec
      );
      if (targetIdx === -1) targetIdx = 0;
      activeAudioPartIdxRef.current = targetIdx;
      setActiveAudioPartIdx(targetIdx);
      const localSec = Math.max(
        0,
        playheadSec - (partTimings[targetIdx]?.startSec ?? 0)
      );
      const targetUrl = partTracks[targetIdx]?.url;
      if (targetUrl && syncedAudioRef.current.src !== targetUrl) {
        syncedAudioRef.current.src = targetUrl;
      }
      syncedAudioRef.current.playbackRate = playbackRate;
      syncedAudioRef.current.currentTime = localSec;
      await syncedAudioRef.current.play().catch(() => {});
    }
    setIsPlayingSynced(true);
  };

  const handleSyncedAudioPartEnded = () => {
    const curIdx = activeAudioPartIdxRef.current;
    if (curIdx < partTracks.length - 1) {
      const nextIdx = curIdx + 1;
      activeAudioPartIdxRef.current = nextIdx;
      setActiveAudioPartIdx(nextIdx);
      if (syncedAudioRef.current && partTracks[nextIdx]) {
        syncedAudioRef.current.src = partTracks[nextIdx].url;
        syncedAudioRef.current.playbackRate = playbackRate;
        void syncedAudioRef.current.play().catch(() => {});
      }
    } else {
      activeAudioPartIdxRef.current = 0;
      setActiveAudioPartIdx(0);
      setIsPlayingSynced(false);
      setPlayheadSec(0);
    }
  };

  const handleExtractTimeline = async () => {
    setIsExtractingTimeline(true);
    setTimelineError(null);
    try {
      const audioSamples: Array<{
        partNumber: number;
        startSec: number;
        endSec: number;
        mimeType: string;
        data: string;
      }> = [];

      for (let i = 0; i < Math.min(3, partTracks.length); i++) {
        const pt = partTracks[i];
        try {
          const compact = await prepareCompactAudioUrlBase64(pt.url, 8000);
          if (compact.byteLength <= 3 * 1024 * 1024) {
            audioSamples.push({
              partNumber: i + 1,
              startSec: partTimings[i]?.startSec ?? 0,
              endSec: partTimings[i]?.endSec ?? pt.durationSeconds,
              mimeType: compact.mimeType,
              data: compact.base64,
            });
          }
        } catch {
          // Non-fatal fallback to text + partTimings
        }
      }

      const res = await postApiJson<{ rows: AudioTimelineEvent[] }>(
        '/api/documentary/extract-timeline',
        {
          text: scriptText,
          totalDurationSeconds: totalAudioDuration,
          lang: uiLang,
          topicTitle: storyTitle,
          partTimings,
          audioSamples,
        },
        uiLang
      );
      if (Array.isArray(res.rows)) {
        onChangeTimelineRows(res.rows);
      }
    } catch (err) {
      setTimelineError(err instanceof Error ? err.message : 'Timeline extraction failed');
    } finally {
      setIsExtractingTimeline(false);
    }
  };

  const buildMergedScenesFromTimeline = (
    rows: AudioTimelineEvent[],
    baseScenes: DocumentaryScene[]
  ): DocumentaryScene[] => {
    return rows.map((row, idx) => {
      const existing = baseScenes[idx];
      const phrase = (row.audioEvent || '').trim();
      const firstWords = phrase.split(/\s+/).slice(0, 4).join(' ');
      if (existing) {
        return {
          ...existing,
          order: idx + 1,
          startSec: Math.max(0, Number(row.startSec) || existing.startSec),
          endSec: Math.max(
            (Number(row.startSec) || 0) + 0.5,
            Number(row.endSec) || existing.endSec
          ),
          beatType: row.beatType || existing.beatType,
          sublineFa: uiLang === 'fa' ? phrase || existing.sublineFa : existing.sublineFa,
          sublineEn: uiLang === 'en' ? phrase || existing.sublineEn : existing.sublineEn,
          highlightPhrase: firstWords || existing.highlightPhrase,
          imageSearchQuery: row.searchQuery || existing.imageSearchQuery,
        };
      }
      return {
        id: `scene-${row.id || idx + 1}`,
        order: idx + 1,
        startSec: Math.max(0, Number(row.startSec) || 0),
        endSec: Math.max((Number(row.startSec) || 0) + 1, Number(row.endSec) || 5),
        beatType: row.beatType || (idx === 0 ? 'REVEAL_PHOTO' : 'DOC_FOCUS'),
        headlineFa: storyTitle || `سند #${idx + 1}`,
        headlineEn: storyTitle || `Evidence #${idx + 1}`,
        sublineFa: phrase || row.visualAndSfxEvent || storyTitle,
        sublineEn: phrase || row.visualAndSfxEvent || storyTitle,
        highlightPhrase: firstWords || undefined,
        annotationMode: 'underline',
        monoTag: `EVIDENCE #${String(idx + 1).padStart(2, '0')}`,
        visualMotif: 'archive-file',
        imageSearchQuery: row.searchQuery || storyTitle,
      };
    });
  };

  const handleApplyTableToScenes = () => {
    if (timelineRows.length === 0) return;
    setSceneError(null);
    const merged = buildMergedScenesFromTimeline(timelineRows, scenes);
    onChangeScenes(merged);
    setSyncNotice(
      uiLang === 'fa'
        ? 'تغییرات جدول زمان‌بندی با حفظ عکس‌های شما روی همه صحنه‌ها اعمال شد.'
        : 'Timeline table edits applied to all scenes while keeping your photos.'
    );
    window.setTimeout(() => setSyncNotice(null), 4000);
  };

  const handleGenerateScenes = async (useTable = false) => {
    setIsGeneratingScenes(true);
    setSceneError(null);
    setSyncNotice(null);
    const prevSnapshot = [...scenes];
    try {
      const res = await postApiJson<{
        recommendedSurface?: DocumentarySurfaceId;
        scenes: DocumentaryScene[];
      }>(
        '/api/documentary/storyboard',
        {
          text: scriptText,
          totalDurationSeconds: totalAudioDuration,
          lang: uiLang,
          topicTitle: storyTitle,
          sourceUrl: storySourceUrl,
          timelineRows: useTable || timelineRows.length > 0 ? timelineRows : undefined,
          partTimings: partTimings.length > 0 ? partTimings : undefined,
        },
        uiLang
      );
      if (Array.isArray(res.scenes)) {
        // Always preserve user custom photos & fallback resolved photos if server returned fewer
        const preserved = res.scenes.map((sc, idx) => {
          const prev = prevSnapshot[idx];
          return {
            ...sc,
            customImageUrl: prev?.customImageUrl,
            resolvedImageUrl: sc.resolvedImageUrl || prev?.resolvedImageUrl,
            photoCredit: sc.resolvedImageUrl ? sc.photoCredit : prev?.photoCredit,
            availablePhotoUrls:
              sc.availablePhotoUrls && sc.availablePhotoUrls.length > 0
                ? sc.availablePhotoUrls
                : prev?.availablePhotoUrls,
          };
        });
        const finalScenes =
          useTable && timelineRows.length === preserved.length
            ? preserved
            : normalizeScenesTiming(preserved, totalAudioDuration);
        onChangeScenes(finalScenes);
      }
    } catch (err) {
      setSceneError(err instanceof Error ? err.message : 'Storyboard generation failed');
    } finally {
      setIsGeneratingScenes(false);
    }
  };

  const handleResyncScenesToAudio = () => {
    setSceneError(null);
    if (timelineRows.length > 0) {
      const syncedRows = normalizeTimelineRowsTiming(timelineRows, totalAudioDuration);
      onChangeTimelineRows(syncedRows);
      const updatedScenes =
        scenes.length > 0
          ? normalizeScenesTiming(
              scenes.length === syncedRows.length
                ? buildMergedScenesFromTimeline(syncedRows, scenes)
                : scenes,
              totalAudioDuration
            )
          : buildMergedScenesFromTimeline(syncedRows, []);
      onChangeScenes(updatedScenes);
    } else if (scenes.length > 0) {
      onChangeScenes(normalizeScenesTiming(scenes, totalAudioDuration));
    } else {
      return;
    }

    lastSyncedAudioSigRef.current = audioDurationSig;
    setSyncNotice(
      uiLang === 'fa'
        ? 'زمان‌بندی همه صحنه‌ها و جدول دقیقاً با طول صوت تولیدشده همگام شد.'
        : 'All scene cards and timeline rows synced cleanly to audio duration.'
    );
    window.setTimeout(() => setSyncNotice(null), 4000);
  };

  const handleEnrichRealPhotos = async () => {
    if (scenes.length === 0) return;
    setIsEnrichingPhotos(true);
    setSceneError(null);
    try {
      const res = await postApiJson<{ scenes: DocumentaryScene[] }>(
        '/api/documentary/enrich-photos',
        { scenes, topicTitle: storyTitle, sourceUrl: storySourceUrl },
        uiLang
      );
      if (Array.isArray(res.scenes)) {
        onChangeScenes(res.scenes);
      }
    } catch (err) {
      setSceneError(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'دریافت عکس‌های آرشیوی ناموفق بود.'
            : 'Could not refresh archival photos.'
      );
    } finally {
      setIsEnrichingPhotos(false);
    }
  };

  const handleAuditionSlice = async (startSec: number, endSec: number) => {
    const audio = sliceAudioRef.current;
    if (!audio || partTracks.length === 0) return;
    const idx = Math.max(
      0,
      partTimings.findIndex((pt) => startSec >= pt.startSec && startSec < pt.endSec)
    );
    const partStart = partTimings[idx]?.startSec ?? 0;
    const localStart = Math.max(0, startSec - partStart);
    const localEnd = Math.max(localStart + 0.5, endSec - partStart);

    audio.src = partTracks[idx].url;
    audio.currentTime = localStart;
    await audio.play().catch(() => {});

    const checkStop = () => {
      if (audio.currentTime >= localEnd || audio.paused) {
        audio.pause();
        audio.removeEventListener('timeupdate', checkStop);
      }
    };
    audio.addEventListener('timeupdate', checkStop);
  };

  const handleOpenPhotoSearch = async (scene: DocumentaryScene) => {
    setSearchingSceneId(scene.id);
    const q = scene.imageSearchQuery || scene.headlineEn || scene.headlineFa || storyTitle;
    setPhotoSearchQuery(q);
    if (!q.trim()) return;
    setIsSearchingPhotos(true);
    try {
      const res = await postApiJson<{ photos: RealPhotoCandidate[] }>(
        '/api/documentary/search-photos',
        { query: q, limit: 8 },
        uiLang
      );
      setPhotoSearchResults(res.photos ?? []);
    } finally {
      setIsSearchingPhotos(false);
    }
  };

  const handleRunPhotoSearch = async () => {
    if (!photoSearchQuery.trim()) return;
    setIsSearchingPhotos(true);
    try {
      const res = await postApiJson<{ photos: RealPhotoCandidate[] }>(
        '/api/documentary/search-photos',
        { query: photoSearchQuery.trim(), limit: 8 },
        uiLang
      );
      setPhotoSearchResults(res.photos ?? []);
    } finally {
      setIsSearchingPhotos(false);
    }
  };

  const handleExportVideo = async () => {
    if (scenes.length === 0) return;
    setIsExportingVideo(true);
    setExportProgress(0);
    setSceneError(null);
    try {
      // Respect user edits in scenes AND sync table edits cleanly if matching row count
      const latestScenes =
        timelineRows.length > 0 && timelineRows.length === scenes.length
          ? buildMergedScenesFromTimeline(timelineRows, scenes)
          : scenes;

      // Refresh preloaded images right before rendering so custom/real photos never go missing
      const freshImages = await preloadCustomImages(latestScenes, loadedImages);
      setLoadedImages(freshImages);

      const { blob, fileExtension } = await exportDocumentaryVideoWithAudio({
        scenes: latestScenes,
        surface,
        audioUrls: partTracks.map((t) => t.url),
        uiLang,
        playbackRate,
        existingImages: freshImages,
        onProgress: setExportProgress,
      });
      const url = URL.createObjectURL(blob);
      downloadAudioUrl(
        url,
        `avaa-documentary-${Date.now()}.${fileExtension}`
      );
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setSceneError(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'خروجی ویدیوی مستند با خطا مواجه شد.'
            : 'Documentary video export failed.'
      );
    } finally {
      setIsExportingVideo(false);
    }
  };

  return (
    <div className="space-y-6">
      <audio ref={syncedAudioRef} onEnded={handleSyncedAudioPartEnded} className="hidden" />
      <audio ref={sliceAudioRef} className="hidden" />

      {/* Beginner Guidance Banner */}
      {complexity === 'beginner' && (
        <div className="rounded-xl border studio-accent-soft px-4 py-3 text-sm font-medium flex items-start gap-2.5">
          <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">{copy.visualsBeginnerGuide}</p>
        </div>
      )}

      {/* Section 1: Editable Audio-Synced Timeline Table (Collapsible in Beginner Mode) */}
      <section className="studio-card overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-lg font-bold studio-ink flex items-center gap-2">
              <Clock className="w-5 h-5 studio-accent-text shrink-0" aria-hidden="true" />
              <span>{copy.timelineSectionTitle}</span>
            </h2>
            <p className="text-xs sm:text-sm studio-ink-muted mt-1 leading-relaxed">
              {copy.timelineSectionSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {complexity === 'beginner' && timelineRows.length === 0 && (
              <button
                type="button"
                aria-expanded={isTimelineOpen}
                onClick={() => setShowAdvancedTimeline((v) => !v)}
                className="min-h-[44px] px-3.5 rounded-xl border studio-border studio-surface-muted text-xs sm:text-sm font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isTimelineOpen ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {uiLang === 'fa' ? 'جدول زمان‌بندی پیشرفته' : 'Timeline Table'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExtractTimeline}
              disabled={isExtractingTimeline || (!scriptText.trim() && partTracks.length === 0)}
              className="min-h-[44px] px-4 rounded-xl studio-accent-soft border text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isExtractingTimeline ? (
                <LoaderCircle className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {isExtractingTimeline
                  ? copy.timelineExtractingBtn
                  : copy.timelineExtractBtn}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleGenerateScenes(timelineRows.length > 0)}
              disabled={isGeneratingScenes || (!scriptText.trim() && timelineRows.length === 0)}
              className="studio-btn-primary px-5 rounded-xl studio-accent-bg text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isGeneratingScenes ? (
                <LoaderCircle className="w-4 h-4 animate-spin" />
              ) : (
                <Clapperboard className="w-4 h-4" />
              )}
              <span>
                {isGeneratingScenes
                  ? copy.visualsGenerating
                  : timelineRows.length > 0
                    ? copy.timelineGenerateFromTableBtn
                    : copy.visualsGenerateBtn}
              </span>
            </button>
          </div>
        </div>

        {isTimelineOpen && (
          <div className="p-4 sm:p-6 space-y-4">
            {timelineError && (
              <div
                className="studio-alert-error rounded-xl px-4 py-3 text-xs sm:text-sm space-y-1"
                role="alert"
              >
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{timelineError}</span>
                </div>
                <p className="text-xs opacity-90">{copy.errorRecoveryHint}</p>
              </div>
            )}

            {timelineRows.length === 0 ? (
              <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
                {copy.timelineEmptyHint}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border studio-border">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="studio-surface-muted border-b studio-border text-start">
                      <th className="p-3 font-bold studio-ink w-40">
                        {copy.timelineColSeconds}
                      </th>
                      <th className="p-3 font-bold studio-ink">
                        {copy.timelineColAudioEvent}
                      </th>
                      <th className="p-3 font-bold studio-ink">
                        {copy.timelineColVisualSfx}
                      </th>
                      <th className="p-3 w-24" aria-label={uiLang === 'fa' ? 'عملیات' : 'Actions'} />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--studio-border-subtle)]">
                    {timelineRows.map((row, idx) => (
                      <tr key={row.id} className="align-top">
                        <td className="p-2.5">
                          <div className="flex items-center gap-1.5 font-mono tabular-nums">
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              aria-label={`${copy.timelineColSeconds} (${idx + 1} start)`}
                              value={row.startSec}
                              onChange={(e) =>
                                onChangeTimelineRows(
                                  timelineRows.map((r) =>
                                    r.id === row.id
                                      ? { ...r, startSec: Number(e.target.value) }
                                      : r
                                  )
                                )
                              }
                              className="w-16 min-h-[40px] px-2 rounded-lg border studio-border studio-surface-muted text-center studio-ink"
                            />
                            <span>–</span>
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              aria-label={`${copy.timelineColSeconds} (${idx + 1} end)`}
                              value={row.endSec}
                              onChange={(e) =>
                                onChangeTimelineRows(
                                  timelineRows.map((r) =>
                                    r.id === row.id
                                      ? { ...r, endSec: Number(e.target.value) }
                                      : r
                                  )
                                )
                              }
                              className="w-16 min-h-[40px] px-2 rounded-lg border studio-border studio-surface-muted text-center studio-ink"
                            />
                          </div>
                        </td>
                        <td className="p-2.5">
                          <textarea
                            rows={2}
                            dir="auto"
                            aria-label={`${copy.timelineColAudioEvent} ${idx + 1}`}
                            value={row.audioEvent}
                            onChange={(e) =>
                              onChangeTimelineRows(
                                timelineRows.map((r) =>
                                  r.id === row.id
                                    ? { ...r, audioEvent: e.target.value }
                                    : r
                                )
                              )
                            }
                            className="w-full min-w-[200px] p-2.5 rounded-lg border studio-border studio-surface-muted studio-ink text-xs sm:text-sm leading-relaxed"
                          />
                        </td>
                        <td className="p-2.5">
                          <textarea
                            rows={2}
                            dir="auto"
                            aria-label={`${copy.timelineColVisualSfx} ${idx + 1}`}
                            value={row.visualAndSfxEvent}
                            onChange={(e) =>
                              onChangeTimelineRows(
                                timelineRows.map((r) =>
                                  r.id === row.id
                                    ? { ...r, visualAndSfxEvent: e.target.value }
                                    : r
                                )
                              )
                            }
                            className="w-full min-w-[220px] p-2.5 rounded-lg border studio-border studio-surface-muted studio-ink text-xs sm:text-sm leading-relaxed"
                          />
                        </td>
                        <td className="p-2.5">
                          <div className="flex items-center gap-1.5 justify-end">
                            {partTracks.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleAuditionSlice(row.startSec, row.endSec)}
                                aria-label={copy.timelineAuditionSliceBtn}
                                title={copy.timelineAuditionSliceBtn}
                                className="min-w-[40px] min-h-[40px] p-2 rounded-lg border studio-border studio-surface-muted studio-accent-text inline-flex items-center justify-center cursor-pointer"
                              >
                                <Play className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                onChangeTimelineRows(
                                  timelineRows.filter((r) => r.id !== row.id)
                                )
                              }
                              aria-label={copy.historyDelete}
                              className="min-w-[40px] min-h-[40px] p-2 rounded-lg border studio-border text-red-600 dark:text-red-400 hover:bg-red-500/10 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const lastEnd = timelineRows[timelineRows.length - 1]?.endSec ?? 0;
                  onChangeTimelineRows([
                    ...timelineRows,
                    {
                      id: `row-${Date.now()}`,
                      startSec: lastEnd,
                      endSec: lastEnd + 8,
                      audioEvent: '',
                      visualAndSfxEvent: '',
                      beatType: 'REVEAL_PHOTO',
                    },
                  ]);
                }}
                className="min-h-[44px] px-4 rounded-xl border studio-border studio-surface-muted text-xs sm:text-sm font-semibold studio-ink hover:border-[var(--studio-accent)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{copy.timelineAddRowBtn}</span>
              </button>

              {timelineRows.length > 0 && scenes.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyTableToScenes}
                  className="min-h-[44px] px-4 rounded-xl studio-accent-soft border text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{copy.timelineApplyToScenesBtn}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Documentary Visuals & Evidence Board */}
      <section className="studio-card overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold studio-ink flex items-center gap-2">
              <Clapperboard className="w-5 h-5 studio-accent-text shrink-0" aria-hidden="true" />
              <span>{copy.visualsTitle}</span>
            </h2>
            <p className="text-xs sm:text-sm studio-ink-muted mt-1 leading-relaxed">
              {copy.visualsSubtitle}
            </p>
          </div>

          <div
            role="group"
            aria-label={copy.visualsSurfaceLabel}
            className="flex flex-wrap items-center gap-1.5"
          >
            {surfaceOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={surface === opt.id}
                onClick={() => onChangeSurface(opt.id)}
                className={`min-h-[40px] px-3 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                  surface === opt.id
                    ? 'studio-accent-bg border-transparent'
                    : 'studio-border studio-surface-muted studio-ink-muted hover:studio-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {partTracks.length === 0 && (
            <div className="rounded-xl border studio-highlight-soft px-4 py-3 text-xs sm:text-sm font-medium flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{copy.visualsNeedsAudioNote}</span>
            </div>
          )}

          {syncNotice && (
            <div
              role="status"
              className="rounded-xl border studio-success-soft px-4 py-3 text-xs sm:text-sm font-bold"
            >
              {syncNotice}
            </div>
          )}

          {sceneError && (
            <div
              className="studio-alert-error rounded-xl px-4 py-3 text-xs sm:text-sm space-y-1"
              role="alert"
            >
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{sceneError}</span>
              </div>
              <p className="text-xs opacity-90">{copy.errorRecoveryHint}</p>
            </div>
          )}

          {scenes.length === 0 ? (
            <div className="rounded-2xl border border-dashed studio-border studio-canvas p-8 sm:p-10 text-center space-y-4">
              <div className="text-base sm:text-lg font-bold studio-ink">{copy.visualsEmptyTitle}</div>
              <p className="text-xs sm:text-sm studio-ink-muted max-w-lg mx-auto leading-relaxed">
                {copy.visualsEmptyBody}
              </p>
              <button
                type="button"
                onClick={() => handleGenerateScenes(false)}
                disabled={isGeneratingScenes || !scriptText.trim()}
                className="studio-btn-primary px-6 rounded-xl studio-accent-bg text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isGeneratingScenes ? (
                  <LoaderCircle className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {isGeneratingScenes ? copy.visualsGenerating : copy.visualsGenerateBtn}
                </span>
              </button>
            </div>
          ) : (
            <>
              {/* Master 16:9 HD Preview Canvas + Export Controls */}
              <div className="space-y-4">
                <div className="rounded-2xl overflow-hidden border studio-border bg-black aspect-video relative">
                  <canvas
                    ref={previewCanvasRef}
                    width={1280}
                    height={720}
                    aria-label={copy.visualsTitle}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleSyncedPlayback}
                      className="studio-btn-primary px-5 rounded-xl studio-accent-bg text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      {isPlayingSynced ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span>
                        {isPlayingSynced
                          ? copy.visualsPauseSyncedBtn
                          : copy.visualsPlaySyncedBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResyncScenesToAudio}
                      className="min-h-[44px] px-3.5 rounded-xl border studio-border studio-surface-muted text-xs sm:text-sm font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{copy.visualsResyncNowBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleEnrichRealPhotos}
                      disabled={isEnrichingPhotos}
                      className="min-h-[44px] px-3.5 rounded-xl studio-accent-soft border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isEnrichingPhotos ? (
                        <LoaderCircle className="w-4 h-4 animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4" />
                      )}
                      <span>{copy.visualsRefreshRealPhotosBtn}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div
                      role="group"
                      aria-label={copy.visualsPlaybackRateLabel}
                      className="inline-flex items-center gap-1 p-1 rounded-xl border studio-border studio-surface-muted"
                    >
                      <span className="text-[11px] font-semibold studio-ink-muted px-2 hidden sm:inline">
                        {copy.visualsPlaybackRateLabel}
                      </span>
                      {([0.75, 1, 1.25, 1.5] as const).map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          aria-pressed={playbackRate === rate}
                          onClick={() => setPlaybackRate(rate)}
                          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-mono tabular-nums font-bold cursor-pointer transition-colors ${
                            playbackRate === rate
                              ? 'studio-accent-bg'
                              : 'studio-ink-muted hover:studio-ink'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>

                    <span className="text-xs sm:text-sm font-mono tabular-nums studio-ink-muted">
                      {formatTime(playheadSec)} / {formatTime(totalAudioDuration)}
                    </span>
                    <button
                      type="button"
                      onClick={handleExportVideo}
                      disabled={isExportingVideo}
                      className="studio-btn-success px-5 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isExportingVideo ? (
                        <LoaderCircle className="w-4 h-4 animate-spin" />
                      ) : (
                        <Film className="w-4 h-4" />
                      )}
                      <span>
                        {isExportingVideo
                          ? `${copy.visualsExportingVideo} ${exportProgress}%`
                          : copy.visualsExportVideoBtn}
                      </span>
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={totalAudioDuration}
                  step={0.1}
                  aria-label={uiLang === 'fa' ? 'زمان پخش صحنه مستند' : 'Documentary timeline scrubber'}
                  value={playheadSec}
                  onChange={(e) => void seekPlayheadTo(Number(e.target.value))}
                  className="w-full h-3 accent-[var(--studio-accent)] cursor-pointer"
                />
              </div>

              {/* Real Photo Search Drawer/Box when open */}
              {searchingSceneId && (
                <div className="rounded-xl border border-[var(--studio-accent)]/40 studio-surface-muted p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold studio-ink">
                      {copy.visualsSearchPhotoBtn}
                    </span>
                    <button
                      type="button"
                      aria-label={copy.customVoiceCloseBtn}
                      onClick={() => setSearchingSceneId(null)}
                      className="min-w-[40px] min-h-[40px] rounded-lg inline-flex items-center justify-center studio-ink-muted hover:studio-ink cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="auto"
                      value={photoSearchQuery}
                      onChange={(e) => setPhotoSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleRunPhotoSearch();
                      }}
                      placeholder={copy.visualsPhotoSearchPlaceholder}
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl border studio-border studio-surface text-sm studio-ink"
                    />
                    <button
                      type="button"
                      onClick={handleRunPhotoSearch}
                      disabled={isSearchingPhotos}
                      className="min-h-[44px] px-4 rounded-xl studio-accent-bg text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isSearchingPhotos ? (
                        <LoaderCircle className="w-4 h-4 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                      <span>{uiLang === 'fa' ? 'جستجو' : 'Search'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {photoSearchResults.map((cand) => (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => {
                          onChangeScenes(
                            scenes.map((sc) =>
                              sc.id === searchingSceneId
                                ? {
                                    ...sc,
                                    resolvedImageUrl: cand.proxyUrl,
                                    customImageUrl: undefined,
                                    photoCredit: cand.credit,
                                  }
                                : sc
                            )
                          );
                          setSearchingSceneId(null);
                        }}
                        className="rounded-xl border studio-border overflow-hidden text-start hover:ring-2 hover:ring-[var(--studio-accent)] cursor-pointer bg-black/5"
                      >
                        <img
                          src={cand.proxyUrl}
                          alt={cand.title}
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-2 text-xs studio-ink truncate">
                          {cand.title}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Scene Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {scenes.map((scene, sceneIdx) => {
                  const thumbUrl = renderScenePreviewDataUrl(
                    scene,
                    surface,
                    uiLang,
                    loadedImages,
                    scenes,
                    640,
                    360
                  );
                  const showSceneDetails =
                    complexity === 'advanced' || Boolean(expandedSceneIds[scene.id]);
                  const isCurrentBeat = activeSceneIdx === sceneIdx;

                  return (
                    <div
                      key={scene.id}
                      className={`rounded-2xl border studio-canvas p-4 space-y-3 transition-shadow ${
                        isCurrentBeat
                          ? 'border-[var(--studio-accent)] ring-2 ring-[var(--studio-accent)]/25'
                          : 'studio-border'
                      }`}
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={`${uiLang === 'fa' ? 'پخش از صحنه' : 'Seek to scene'} ${scene.order}`}
                        className="relative rounded-xl overflow-hidden border studio-border aspect-video bg-black cursor-pointer"
                        onClick={() => void seekPlayheadTo(scene.startSec)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            void seekPlayheadTo(scene.startSec);
                          }
                        }}
                      >
                        {thumbUrl && (
                          <img
                            src={thumbUrl}
                            alt={uiLang === 'fa' ? scene.headlineFa : scene.headlineEn}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      {/* Unboxed clean timing & scene metadata with inline start/end editing + delete */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums studio-ink-muted">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold studio-ink">#{scene.order}</span>
                          <span>·</span>
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            aria-label={`${copy.visualsSceneStartLabel} ${scene.order}`}
                            value={scene.startSec}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              onChangeScenes(
                                scenes.map((sc) =>
                                  sc.id === scene.id
                                    ? {
                                        ...sc,
                                        startSec: val,
                                        endSec: Math.max(val + 0.5, sc.endSec),
                                      }
                                    : sc
                                )
                              );
                            }}
                            className="w-16 min-h-[34px] px-1.5 rounded-lg border studio-border studio-surface text-center studio-ink"
                          />
                          <span>–</span>
                          <input
                            type="number"
                            min={0.5}
                            step={0.5}
                            aria-label={`${copy.visualsSceneEndLabel} ${scene.order}`}
                            value={scene.endSec}
                            onChange={(e) => {
                              const val = Math.max(scene.startSec + 0.5, Number(e.target.value) || 0.5);
                              onChangeScenes(
                                scenes.map((sc) =>
                                  sc.id === scene.id ? { ...sc, endSec: val } : sc
                                )
                              );
                            }}
                            className="w-16 min-h-[34px] px-1.5 rounded-lg border studio-border studio-surface text-center studio-ink"
                          />
                          <span className="text-[11px] opacity-80">s</span>
                          {isCurrentBeat && (
                            <span className="ms-1 font-sans font-bold studio-accent-text">
                              · {uiLang === 'fa' ? 'پخش فعال' : 'Active'}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="studio-ink-subtle">{scene.beatType}</span>
                          {scenes.length > 1 && (
                            <button
                              type="button"
                              aria-label={copy.visualsDeleteSceneBtn}
                              title={copy.visualsDeleteSceneBtn}
                              onClick={() =>
                                onChangeScenes(
                                  scenes
                                    .filter((sc) => sc.id !== scene.id)
                                    .map((sc, i) => ({ ...sc, order: i + 1 }))
                                )
                              }
                              className="min-w-[34px] min-h-[34px] rounded-lg border studio-border text-red-600 dark:text-red-400 hover:bg-red-500/10 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <input
                          type="text"
                          dir="auto"
                          aria-label={`${uiLang === 'fa' ? 'تیتر صحنه' : 'Scene headline'} ${scene.order}`}
                          value={uiLang === 'fa' ? scene.headlineFa : scene.headlineEn}
                          onChange={(e) =>
                            onChangeScenes(
                              scenes.map((sc) =>
                                sc.id === scene.id
                                  ? uiLang === 'fa'
                                    ? { ...sc, headlineFa: e.target.value }
                                    : { ...sc, headlineEn: e.target.value }
                                  : sc
                              )
                            )
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-surface text-sm font-bold studio-ink"
                        />

                        <textarea
                          rows={2}
                          dir="auto"
                          aria-label={`${uiLang === 'fa' ? 'توضیح صحنه' : 'Scene caption'} ${scene.order}`}
                          value={uiLang === 'fa' ? scene.sublineFa : scene.sublineEn}
                          onChange={(e) =>
                            onChangeScenes(
                              scenes.map((sc) =>
                                sc.id === scene.id
                                  ? uiLang === 'fa'
                                    ? { ...sc, sublineFa: e.target.value }
                                    : { ...sc, sublineEn: e.target.value }
                                  : sc
                              )
                            )
                          }
                          className="w-full p-2.5 rounded-xl border studio-border studio-surface text-xs sm:text-sm studio-ink leading-relaxed"
                        />

                        {complexity === 'beginner' && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSceneIds((prev) => ({
                                ...prev,
                                [scene.id]: !prev[scene.id],
                              }))
                            }
                            className="text-xs font-semibold studio-accent-text inline-flex items-center gap-1 cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>
                              {showSceneDetails
                                ? uiLang === 'fa'
                                  ? 'بستن تنظیمات خط قرمز و نوع صحنه'
                                  : 'Hide beat & ink style'
                                : uiLang === 'fa'
                                  ? 'تنظیم خط قرمز و نوع صحنه'
                                  : 'Adjust beat & ink style'}
                            </span>
                          </button>
                        )}

                        {showSceneDetails && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              dir="auto"
                              placeholder={uiLang === 'fa' ? 'عبارت هایلایت' : 'Highlight'}
                              value={scene.highlightPhrase ?? ''}
                              onChange={(e) =>
                                onChangeScenes(
                                  scenes.map((sc) =>
                                    sc.id === scene.id
                                      ? { ...sc, highlightPhrase: e.target.value }
                                      : sc
                                  )
                                )
                              }
                              className="min-h-[40px] px-2.5 rounded-xl border studio-border studio-surface text-xs studio-ink"
                            />

                            <select
                              aria-label={uiLang === 'fa' ? 'حالت خط قرمز' : 'Ink style'}
                              value={scene.annotationMode}
                              onChange={(e) =>
                                onChangeScenes(
                                  scenes.map((sc) =>
                                    sc.id === scene.id
                                      ? {
                                          ...sc,
                                          annotationMode:
                                            e.target.value as DocumentaryAnnotationMode,
                                        }
                                      : sc
                                  )
                                )
                              }
                              className="min-h-[40px] px-2.5 rounded-xl border studio-border studio-surface text-xs studio-ink"
                            >
                              <option value="none">
                                {uiLang === 'fa' ? 'بدون خط قرمز' : 'No Ink'}
                              </option>
                              <option value="underline">
                                {uiLang === 'fa' ? 'خط قرمز زیر عبارت' : 'Red Underline'}
                              </option>
                              <option value="circle">
                                {uiLang === 'fa' ? 'دایره قرمز دور عبارت' : 'Red Circle'}
                              </option>
                            </select>

                            <select
                              aria-label={uiLang === 'fa' ? 'نوع قاب صحنه' : 'Beat frame type'}
                              value={scene.beatType}
                              onChange={(e) =>
                                onChangeScenes(
                                  scenes.map((sc) =>
                                    sc.id === scene.id
                                      ? {
                                          ...sc,
                                          beatType: e.target.value as DocumentaryBeatType,
                                        }
                                      : sc
                                  )
                                )
                              }
                              className="min-h-[40px] px-2.5 rounded-xl border studio-border studio-surface text-xs font-mono studio-ink"
                            >
                              {BEAT_TYPE_OPTIONS.map((bt) => (
                                <option key={bt} value={bt}>
                                  {bt}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t studio-border-subtle">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenPhotoSearch(scene)}
                            className="min-h-[40px] px-3 rounded-xl border studio-border studio-surface text-xs font-semibold studio-ink hover:studio-accent-soft inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Search className="w-3.5 h-3.5" />
                            <span>{copy.visualsSearchPhotoBtn}</span>
                          </button>

                          <label className="min-h-[40px] px-3 rounded-xl border studio-border studio-surface text-xs font-semibold studio-ink hover:studio-accent-soft inline-flex items-center gap-1.5 cursor-pointer">
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>{copy.visualsUploadPhotoBtn}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                const objUrl = URL.createObjectURL(file);
                                onChangeScenes(
                                  scenes.map((sc) =>
                                    sc.id === scene.id
                                      ? { ...sc, customImageUrl: objUrl }
                                      : sc
                                  )
                                );
                              }}
                            />
                          </label>

                          {(scene.customImageUrl || scene.resolvedImageUrl) && (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeScenes(
                                  scenes.map((sc) =>
                                    sc.id === scene.id
                                      ? {
                                          ...sc,
                                          customImageUrl: undefined,
                                          resolvedImageUrl: scene.customImageUrl
                                            ? sc.resolvedImageUrl
                                            : undefined,
                                        }
                                      : sc
                                  )
                                )
                              }
                              className="min-h-[40px] px-3 rounded-xl border studio-border text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{copy.visualsClearPhotoBtn}</span>
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={async () => {
                            const blob = await renderSceneToPngBlob(
                              scene,
                              surface,
                              uiLang,
                              loadedImages,
                              scenes
                            );
                            const url = URL.createObjectURL(blob);
                            downloadAudioUrl(url, `scene-${scene.order}-1080p.png`);
                            window.setTimeout(() => URL.revokeObjectURL(url), 5000);
                          }}
                          className="min-h-[42px] px-3.5 rounded-xl bg-[var(--studio-success)] hover:bg-[var(--studio-success-hover)] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{copy.visualsDownloadPngBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
