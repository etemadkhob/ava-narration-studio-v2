import { useEffect, useState } from 'react';
import { Download, LoaderCircle, Music2, Play, Square } from 'lucide-react';
import { PRESET_BGM_TRACKS } from '../data/bgmTracks';
import { downloadFormattedAudio } from '../utils/audio';
import { getPresetBgmWavUrl, mixNarrationWithBackground } from '../utils/musicMixer';
import type { CopyStrings } from '../data/i18n';
import type { BgmMixSettings, NarrationTrack, UiLanguage } from '../types/narration';

interface BackgroundMusicPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  settings: BgmMixSettings;
  onChangeSettings: (next: BgmMixSettings) => void;
  partTracks: NarrationTrack[];
}

export function BackgroundMusicPanel({
  copy,
  uiLang,
  settings,
  onChangeSettings,
  partTracks,
}: BackgroundMusicPanelProps) {
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isMixing, setIsMixing] = useState(false);

  useEffect(() => {
    return () => {
      previewAudio?.pause();
    };
  }, [previewAudio]);

  const togglePreview = async () => {
    if (isPreviewing && previewAudio) {
      previewAudio.pause();
      setIsPreviewing(false);
      return;
    }
    const url = await getPresetBgmWavUrl(settings.trackId, 20);
    const audio = new Audio(url);
    audio.onended = () => setIsPreviewing(false);
    setPreviewAudio(audio);
    setIsPreviewing(true);
    await audio.play().catch(() => setIsPreviewing(false));
  };

  const handleMixDownload = async (format: 'wav' | 'mp3') => {
    if (partTracks.length === 0) return;
    setIsMixing(true);
    try {
      const mixed = await mixNarrationWithBackground(
        partTracks.map((t) => t.url),
        settings
      );
      await downloadFormattedAudio(mixed.url, `avaa-mixed-${Date.now()}`, format);
      window.setTimeout(() => URL.revokeObjectURL(mixed.url), 6000);
    } finally {
      setIsMixing(false);
    }
  };

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold studio-ink flex items-center gap-2">
            <Music2 className="w-4 h-4 studio-accent-text shrink-0" />
            <span>{copy.bgmTitle}</span>
          </h2>
          <p className="text-xs studio-ink-muted mt-0.5">{copy.bgmSubtitle}</p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold studio-ink cursor-pointer">
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(e) =>
              onChangeSettings({ ...settings, enabled: e.target.checked })
            }
            className="w-4 h-4 accent-[var(--studio-accent)]"
          />
          <span>{copy.bgmEnableLabel}</span>
        </label>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            aria-label={copy.bgmTrackLabel}
            value={settings.trackId}
            onChange={(e) =>
              onChangeSettings({ ...settings, trackId: e.target.value })
            }
            className="flex-1 min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
          >
            {PRESET_BGM_TRACKS.map((track) => (
              <option key={track.id} value={track.id}>
                {uiLang === 'fa' ? track.nameFa : track.nameEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void togglePreview()}
            className="min-h-[42px] px-4 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isPreviewing ? (
              <Square className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 studio-accent-text" />
            )}
            <span>
              {isPreviewing
                ? uiLang === 'fa'
                  ? 'توقف'
                  : 'Stop'
                : copy.previewAudioBtn}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <div className="flex justify-between font-bold studio-ink-muted">
              <span>{copy.bgmVolumeLabel}</span>
              <span className="font-mono tabular-nums">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.04}
              max={0.5}
              step={0.02}
              value={settings.musicVolume}
              onChange={(e) =>
                onChangeSettings({ ...settings, musicVolume: Number(e.target.value) })
              }
              className="w-full accent-[var(--studio-accent)]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between font-bold studio-ink-muted">
              <span>{copy.bgmDuckLabel}</span>
              <span className="font-mono tabular-nums">
                {Math.round(settings.duckAmount * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={0.9}
              step={0.05}
              value={settings.duckAmount}
              onChange={(e) =>
                onChangeSettings({ ...settings, duckAmount: Number(e.target.value) })
              }
              className="w-full accent-[var(--studio-accent)]"
            />
          </div>
        </div>

        {partTracks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isMixing}
              onClick={() => void handleMixDownload('wav')}
              className="min-h-[42px] px-4 rounded-xl studio-btn-success text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isMixing ? (
                <LoaderCircle className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{copy.bgmMixDownloadBtn} (WAV)</span>
            </button>
            <button
              type="button"
              disabled={isMixing}
              onClick={() => void handleMixDownload('mp3')}
              className="min-h-[42px] px-4 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{copy.bgmMixDownloadBtn} (MP3)</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
