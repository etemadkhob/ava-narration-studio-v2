import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Gauge,
  LoaderCircle,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
  Volume2,
  WandSparkles,
  X,
} from 'lucide-react';
import type { CopyStrings } from '../data/i18n';
import type {
  LanguageHint,
  NarrationTrack,
  PaceId,
  StudioMode,
  ToneId,
  UiLanguage,
} from '../types/narration';
import { postApiJson } from '../utils/api';
import {
  base64WavToObjectUrl,
  downloadCombinedFormattedAudio,
  downloadFormattedAudio,
  formatBytes,
  formatTime,
  replaceAudioSliceWithCrossfade,
} from '../utils/audio';
import {
  buildSyncedTextTokens,
  extractClauseReplacementAroundToken,
  type SyncedTextToken,
} from '../utils/audioWordAligner';

interface AudioPlayerPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  tracks: NarrationTrack[];
  activeTrackIdx: number;
  onSelectTrack: (idx: number) => void;
  autoPlayNext: boolean;
  onToggleAutoPlayNext: (val: boolean) => void;
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  scriptText: string;
  voiceId: string;
  toneId: ToneId;
  pace: PaceId;
  languageHint: LanguageHint;
  mode: StudioMode;
  onTrackAudioUpdated: (
    idx: number,
    newUrl: string,
    newDurationSec: number,
    newSizeBytes: number,
    updatedText?: string
  ) => void;
  onClearTracks: () => void;
  onOpenVoiceCoach: () => void;
  onOpenWarmup: () => void;
}

const SPEED_PRESETS = [0.85, 1, 1.15, 1.25];

export function AudioPlayerPanel({
  copy,
  uiLang,
  tracks,
  activeTrackIdx,
  onSelectTrack,
  autoPlayNext,
  onToggleAutoPlayNext,
  playbackRate,
  onChangePlaybackRate,
  scriptText,
  voiceId,
  toneId,
  pace,
  languageHint,
  mode,
  onTrackAudioUpdated,
  onClearTracks,
  onOpenVoiceCoach,
  onOpenWarmup,
}: AudioPlayerPanelProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDownloadingFormat, setIsDownloadingFormat] = useState<
    'wav' | 'mp3' | 'combo-wav' | 'combo-mp3' | null
  >(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const [tokens, setTokens] = useState<SyncedTextToken[]>([]);
  const [isAligningTokens, setIsAligningTokens] = useState(false);
  const [selectedTokenId, setSelectedTokenId] = useState<number | null>(null);
  const [phoneticInput, setPhoneticInput] = useState('');
  const [customClauseInput, setCustomClauseInput] = useState('');
  const [isRepairingWord, setIsRepairingWord] = useState(false);
  const [repairError, setRepairError] = useState<string | null>(null);

  const activeTrack = tracks[activeTrackIdx] ?? null;

  const activeTranscriptText = useMemo(() => {
    if (!activeTrack) return '';
    if (activeTrack.partText?.trim()) return activeTrack.partText;
    return tracks.length === 1 ? scriptText : activeTrack.partExcerpt || '';
  }, [activeTrack, scriptText, tracks.length]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate, activeTrack?.url]);

  useEffect(() => {
    setCurrentTime(0);
    setDuration(activeTrack?.durationSeconds || 0);
    setSelectedTokenId(null);
    setRepairError(null);
    if (!activeTrack?.url || !activeTranscriptText.trim()) {
      setTokens([]);
      return;
    }

    let cancelled = false;
    setIsAligningTokens(true);
    void buildSyncedTextTokens(
      activeTranscriptText,
      activeTrack.url,
      activeTrack.durationSeconds || 8
    )
      .then((res) => {
        if (!cancelled) setTokens(res);
      })
      .catch(() => {
        if (!cancelled) setTokens([]);
      })
      .finally(() => {
        if (!cancelled) setIsAligningTokens(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTrack?.url, activeTrack?.durationSeconds, activeTranscriptText]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.playbackRate = playbackRate;
      await audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const seekBy = (deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxD = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
    const next = Math.max(0, Math.min(maxD, audio.currentTime + deltaSec));
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const handleEnded = () => {
    if (autoPlayNext && activeTrackIdx < tracks.length - 1) {
      onSelectTrack(activeTrackIdx + 1);
      window.setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.playbackRate = playbackRate;
          void audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        }
      }, 120);
    } else {
      setIsPlaying(false);
    }
  };

  const handleDownloadCurrent = async (format: 'wav' | 'mp3') => {
    if (!activeTrack) return;
    setIsDownloadingFormat(format);
    try {
      const partNo = activeTrack.partIndex ?? activeTrackIdx + 1;
      const baseName = `ava-narration-part-${partNo}`;
      await downloadFormattedAudio(activeTrack.url, baseName, format);
    } finally {
      setIsDownloadingFormat(null);
    }
  };

  const handleDownloadCombined = async (format: 'wav' | 'mp3') => {
    if (tracks.length === 0) return;
    setIsDownloadingFormat(format === 'wav' ? 'combo-wav' : 'combo-mp3');
    try {
      await downloadCombinedFormattedAudio(
        tracks.map((t) => t.url),
        'ava-narration-complete',
        format
      );
    } finally {
      setIsDownloadingFormat(null);
    }
  };

  const selectedToken = useMemo(
    () => (selectedTokenId !== null ? tokens.find((t) => t.id === selectedTokenId) ?? null : null),
    [tokens, selectedTokenId]
  );

  const clausePreview = useMemo(() => {
    if (!selectedToken) return null;
    return extractClauseReplacementAroundToken(
      tokens,
      selectedToken.id,
      phoneticInput.trim() || selectedToken.cleanWord,
      customClauseInput.trim() || undefined
    );
  }, [selectedToken, tokens, phoneticInput, customClauseInput]);

  const handleOpenWordRepair = (tok: SyncedTextToken) => {
    setSelectedTokenId(tok.id);
    setPhoneticInput(tok.cleanWord);
    setCustomClauseInput('');
    setRepairError(null);
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, tok.startSec - 0.12);
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleApplyWordRepair = async () => {
    if (!activeTrack || !selectedToken || !clausePreview || mode !== 'single') return;
    setIsRepairingWord(true);
    setRepairError(null);
    try {
      const synth = await postApiJson<{
        audioBase64: string;
        mimeType?: string;
        durationSeconds?: number;
      }>(
        '/api/tts/synthesize',
        {
          mode: 'single',
          text: clausePreview.clauseTextFixed,
          voiceId,
          toneId,
          pace,
          languageHint,
        },
        uiLang
      );
      const clauseUrl = base64WavToObjectUrl(synth.audioBase64, synth.mimeType || 'audio/wav');
      const spliced = await replaceAudioSliceWithCrossfade(
        activeTrack.url,
        clauseUrl,
        clausePreview.clauseStartSec,
        clausePreview.clauseEndSec
      );
      URL.revokeObjectURL(clauseUrl);

      onTrackAudioUpdated(
        activeTrackIdx,
        spliced.url,
        spliced.durationSeconds,
        spliced.fileSizeBytes,
        clausePreview.updatedFullText
      );
      setSelectedTokenId(null);
    } catch (err) {
      setRepairError(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'اصلاح تلفظ انجام نشد. دوباره تلاش کنید.'
            : 'Pronunciation repair failed. Please retry.'
      );
    } finally {
      setIsRepairingWord(false);
    }
  };

  if (tracks.length === 0 || !activeTrack) {
    return (
      <section className="studio-card p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl studio-accent-soft border border-[var(--studio-accent)]/35 mx-auto flex items-center justify-center">
          <Volume2 className="w-6 h-6 studio-accent-text" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-base font-extrabold studio-ink">{copy.playerEmptyTitle}</h3>
          <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
            {copy.playerEmptyBody}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenWarmup}
            className="min-h-[40px] px-4 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Flame className="w-4 h-4 text-amber-500" />
            <span>{copy.warmupLaunchBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenVoiceCoach}
            className="min-h-[40px] px-4 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpenCheck className="w-4 h-4 studio-accent-text" />
            <span>{copy.coachTitle}</span>
          </button>
        </div>
      </section>
    );
  }

  const totalCombinedSec = tracks.reduce((sum, t) => sum + (t.durationSeconds || 0), 0);
  const effectiveDuration = duration > 0 ? duration : activeTrack.durationSeconds || 1;

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b studio-border-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl studio-accent-soft border border-[var(--studio-accent)]/35 flex items-center justify-center shrink-0">
            <Volume2 className="w-4.5 h-4.5 studio-accent-text" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold studio-ink truncate">{copy.playerTitle}</h2>
            <p className="text-xs studio-ink-muted truncate">
              {activeTrack.usedVoiceName || copy.appName} · {formatTime(totalCombinedSec)} ·{' '}
              {formatBytes(tracks.reduce((s, t) => s + (t.fileSizeBytes || 0), 0))}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenWarmup}
            className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>{copy.warmupLaunchBtn}</span>
          </button>

          <button
            type="button"
            onClick={onOpenVoiceCoach}
            className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpenCheck className="w-3.5 h-3.5 studio-accent-text" />
            <span>{copy.coachTitle}</span>
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/50 bg-red-500/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-red-700 dark:text-red-300">
                {copy.playerConfirmDelete}
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onClearTracks();
                }}
                className="px-2 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-1 rounded-lg border studio-border studio-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[38px] px-3 rounded-xl border studio-border text-xs font-semibold text-red-600 hover:bg-red-500/10 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{uiLang === 'fa' ? 'پاک کردن' : 'Clear'}</span>
            </button>
          )}
        </div>
      </div>

      {tracks.length > 1 && (
        <div className="px-4 sm:px-6 py-2.5 border-b studio-border-subtle studio-surface-muted flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {tracks.map((trk, idx) => {
              const active = idx === activeTrackIdx;
              const partNo = trk.partIndex ?? idx + 1;
              return (
                <button
                  key={trk.id}
                  type="button"
                  onClick={() => {
                    onSelectTrack(idx);
                    setIsPlaying(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'studio-accent-bg border-transparent shadow-xs'
                      : 'studio-border studio-surface studio-ink hover:border-[var(--studio-accent)]'
                  }`}
                >
                  <span>
                    {uiLang === 'fa' ? `بخش ${partNo}` : `Part ${partNo}`}
                  </span>
                  <span className="font-mono tabular-nums opacity-85">
                    {formatTime(trk.durationSeconds)}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold studio-ink cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoPlayNext}
              onChange={(e) => onToggleAutoPlayNext(e.target.checked)}
              className="w-4 h-4 accent-[var(--studio-accent)] rounded"
            />
            <span>{copy.settingsAutoPlayLabel}</span>
          </label>
        </div>
      )}

      <div className="p-4 sm:p-6 space-y-5">
        <audio
          ref={audioRef}
          src={activeTrack.url}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
            e.currentTarget.playbackRate = playbackRate;
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={handleEnded}
        />

        <div className="rounded-2xl border studio-border studio-surface-muted p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {tracks.length > 1 && (
                <button
                  type="button"
                  disabled={activeTrackIdx === 0}
                  onClick={() => onSelectTrack(Math.max(0, activeTrackIdx - 1))}
                  aria-label="Previous part"
                  className="w-10 h-10 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  {uiLang === 'fa' ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronLeft className="w-4 h-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => seekBy(-10)}
                title="-10s"
                className="w-10 h-10 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] flex items-center justify-center studio-ink cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void togglePlay()}
                aria-label={isPlaying ? copy.pauseAudio : copy.playAudio}
                className="w-14 h-14 rounded-2xl studio-accent-bg shadow-md flex items-center justify-center cursor-pointer hover:brightness-105 active:scale-95 transition-transform"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6 ms-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                title="+10s"
                className="w-10 h-10 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] flex items-center justify-center studio-ink cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              {tracks.length > 1 && (
                <button
                  type="button"
                  disabled={activeTrackIdx >= tracks.length - 1}
                  onClick={() => onSelectTrack(Math.min(tracks.length - 1, activeTrackIdx + 1))}
                  aria-label="Next part"
                  className="w-10 h-10 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  {uiLang === 'fa' ? (
                    <ChevronLeft className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <Gauge className="w-4 h-4 studio-accent-text me-1" />
              {SPEED_PRESETS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onChangePlaybackRate(rate)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold tabular-nums cursor-pointer ${
                    Math.abs(playbackRate - rate) < 0.01
                      ? 'studio-accent-bg border-transparent'
                      : 'studio-border studio-surface studio-ink hover:border-[var(--studio-accent)]'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.05}
              value={Math.min(effectiveDuration, currentTime)}
              onChange={(e) => {
                const next = Number(e.target.value);
                setCurrentTime(next);
                if (audioRef.current) audioRef.current.currentTime = next;
              }}
              aria-label="Audio scrubber"
              className="w-full accent-[var(--studio-accent)] cursor-pointer"
            />
            <div className="flex items-center justify-between text-xs font-mono tabular-nums studio-ink-muted">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(effectiveDuration)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t studio-border-subtle">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isDownloadingFormat !== null}
                onClick={() => void handleDownloadCurrent('wav')}
                className="min-h-[40px] px-4 rounded-xl studio-btn-primary studio-accent-bg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isDownloadingFormat === 'wav' ? (
                  <LoaderCircle className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{copy.downloadWavBtn}</span>
              </button>

              <button
                type="button"
                disabled={isDownloadingFormat !== null}
                onClick={() => void handleDownloadCurrent('mp3')}
                className="min-h-[40px] px-4 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isDownloadingFormat === 'mp3' ? (
                  <LoaderCircle className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 studio-accent-text" />
                )}
                <span>{copy.downloadMp3Btn}</span>
              </button>
            </div>

            {tracks.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isDownloadingFormat !== null}
                  onClick={() => void handleDownloadCombined('wav')}
                  className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 studio-accent-text" />
                  <span>{uiLang === 'fa' ? 'دانلود یکپارچه WAV' : 'Full WAV'}</span>
                </button>
                <button
                  type="button"
                  disabled={isDownloadingFormat !== null}
                  onClick={() => void handleDownloadCombined('mp3')}
                  className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 studio-accent-text" />
                  <span>{uiLang === 'fa' ? 'دانلود یکپارچه MP3' : 'Full MP3'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {activeTranscriptText.trim().length > 0 && (
          <div className="rounded-2xl border studio-border studio-surface p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold studio-ink flex items-center gap-1.5">
                <WandSparkles className="w-4 h-4 studio-accent-text" />
                <span>
                  {uiLang === 'fa'
                    ? 'متن همگام با صدا (روی هر کلمه کلیک کنید تا به آن لحظه بروید یا تلفظش را اصلاح کنید)'
                    : 'Voice-Synced Script (click any word to seek or fix its pronunciation)'}
                </span>
              </div>
              {isAligningTokens && (
                <span className="text-[11px] studio-ink-muted inline-flex items-center gap-1">
                  <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                  <span>{uiLang === 'fa' ? 'همگام‌سازی...' : 'Syncing...'}</span>
                </span>
              )}
            </div>

            <div className="leading-loose text-sm sm:text-base studio-ink max-h-56 overflow-y-auto p-3 rounded-xl studio-surface-muted border studio-border-subtle">
              {tokens.length > 0
                ? tokens.map((tok) => {
                    if (!tok.isWord) {
                      return <span key={tok.id}>{tok.raw}</span>;
                    }
                    const isActive =
                      isPlaying && currentTime >= tok.startSec && currentTime <= tok.endSec + 0.08;
                    const isSelected = selectedTokenId === tok.id;
                    return (
                      <button
                        key={tok.id}
                        type="button"
                        onClick={() => handleOpenWordRepair(tok)}
                        className={`inline px-0.5 rounded transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-400/40 text-amber-950 dark:text-amber-100 ring-1 ring-amber-500 font-bold'
                            : isActive
                              ? 'studio-accent-bg font-bold'
                              : 'hover:bg-[var(--studio-accent)]/15'
                        }`}
                      >
                        {tok.raw}
                      </button>
                    );
                  })
                : activeTranscriptText}
            </div>

            {selectedToken && clausePreview && mode === 'single' && (
              <div className="rounded-xl border border-[var(--studio-accent)]/40 studio-accent-soft p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold studio-ink flex items-center gap-1.5">
                    <Pencil className="w-3.5 h-3.5 studio-accent-text" />
                    <span>
                      {copy.playerRepairWordBtn}: «{selectedToken.cleanWord}»
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTokenId(null)}
                    className="p-1 rounded-lg studio-ink-muted hover:studio-ink cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold studio-ink-muted mb-1">
                      {uiLang === 'fa'
                        ? 'اعراب‌گذاری یا شکل آوایی کلمه'
                        : 'Phonetic / Vocalized Word'}
                    </label>
                    <input
                      type="text"
                      value={phoneticInput}
                      onChange={(e) => setPhoneticInput(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border studio-border studio-surface text-xs sm:text-sm studio-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold studio-ink-muted mb-1">
                      {uiLang === 'fa'
                        ? 'بازنویسی کل عبارت (اختیاری)'
                        : 'Full Clause Override (optional)'}
                    </label>
                    <input
                      type="text"
                      value={customClauseInput}
                      onChange={(e) => setCustomClauseInput(e.target.value)}
                      placeholder={clausePreview.clauseTextOriginal}
                      className="w-full min-h-[38px] px-3 rounded-lg border studio-border studio-surface text-xs sm:text-sm studio-ink"
                    />
                  </div>
                </div>

                <div className="text-xs studio-ink-muted">
                  <span className="font-bold studio-ink">
                    {uiLang === 'fa' ? 'عبارت جایگزین: ' : 'Replacement clause: '}
                  </span>
                  {clausePreview.clauseTextFixed}
                </div>

                {repairError && (
                  <div className="rounded-lg studio-alert-error px-3 py-2 text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{repairError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isRepairingWord || (!phoneticInput.trim() && !customClauseInput.trim())}
                    onClick={() => void handleApplyWordRepair()}
                    className="min-h-[38px] px-4 rounded-xl studio-accent-bg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isRepairingWord ? (
                      <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <WandSparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uiLang === 'fa' ? 'تولید مجدد و جایگزینی در صدا' : 'Resynthesize & Splice'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
