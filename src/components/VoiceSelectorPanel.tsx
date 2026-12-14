import { useMemo, useRef, useState } from 'react';
import {
  Check,
  LoaderCircle,
  Mic,
  Plus,
  Search,
  Star,
  Trash2,
  Volume2,
} from 'lucide-react';
import { VOICE_CATEGORY_LABELS } from '../data/voices';
import { postApiJson } from '../utils/api';
import { base64WavToObjectUrl } from '../utils/audio';
import { getCachedPreviewBase64, setCachedPreviewBase64 } from '../utils/previewCache';
import type { CopyStrings } from '../data/i18n';
import type {
  UiLanguage,
  VoiceLanguageFilter,
  VoiceProfile,
} from '../types/narration';

interface VoiceSelectorPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  voices: VoiceProfile[];
  selectedVoiceId: string;
  onSelectVoice: (voiceId: string) => void;
  favoriteVoiceIds: string[];
  onToggleFavorite: (voiceId: string) => void;
  onOpenCustomBuilder?: () => void;
  onDeleteCustomVoice?: (voiceId: string) => void;
  onlyFavorites?: boolean;
  compact?: boolean;
}

export function VoiceSelectorPanel({
  copy,
  uiLang,
  voices,
  selectedVoiceId,
  onSelectVoice,
  favoriteVoiceIds,
  onToggleFavorite,
  onOpenCustomBuilder,
  onDeleteCustomVoice,
  onlyFavorites = false,
  compact = false,
}: VoiceSelectorPanelProps) {
  const previewAudioRef = useRef<HTMLAudioElement>(null);
  const [langFilter, setLangFilter] = useState<VoiceLanguageFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const filteredVoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voices.filter((v) => {
      if (onlyFavorites && !favoriteVoiceIds.includes(v.id)) return false;
      if (langFilter !== 'all' && v.language !== langFilter) return false;
      if (!q) return true;
      return (
        v.nameFa.toLowerCase().includes(q) ||
        v.nameEn.toLowerCase().includes(q) ||
        v.roleFa.toLowerCase().includes(q) ||
        v.roleEn.toLowerCase().includes(q) ||
        v.descriptionFa.toLowerCase().includes(q) ||
        v.descriptionEn.toLowerCase().includes(q)
      );
    });
  }, [voices, onlyFavorites, favoriteVoiceIds, langFilter, searchQuery]);

  const handlePreviewVoice = async (voice: VoiceProfile) => {
    setPreviewError(null);
    if (playingId === voice.id && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPlayingId(null);
      return;
    }

    const cacheKey = `${voice.id}:${uiLang}`;
    let b64 = getCachedPreviewBase64(cacheKey);
    if (!b64) {
      setPreviewLoadingId(voice.id);
      try {
        const res = await postApiJson<{ audioBase64: string }>(
          '/api/tts/preview',
          {
            voiceId: voice.id,
            geminiVoiceName: voice.geminiVoiceName,
            voiceStyleDirective: voice.voiceStyleDirective,
            warmthPreset: voice.warmthPreset,
            pitchSemitones: voice.pitchSemitones,
            tone: voice.defaultTone,
            text: voice.language === 'en' ? voice.sampleTextEn : voice.sampleTextFa,
          },
          uiLang
        );
        b64 = res.audioBase64;
        setCachedPreviewBase64(cacheKey, b64);
      } catch (err) {
        setPreviewError(err instanceof Error ? err.message : 'Preview failed');
        setPreviewLoadingId(null);
        return;
      } finally {
        setPreviewLoadingId(null);
      }
    }

    if (b64 && previewAudioRef.current) {
      const url = base64WavToObjectUrl(b64);
      previewAudioRef.current.src = url;
      setPlayingId(voice.id);
      await previewAudioRef.current.play().catch(() => setPlayingId(null));
    }
  };

  return (
    <section className="studio-card overflow-hidden">
      <audio
        ref={previewAudioRef}
        onEnded={() => setPlayingId(null)}
        className="hidden"
      />

      <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-bold studio-ink flex items-center gap-2">
          <Mic className="w-5 h-5 studio-accent-text shrink-0" />
          <span>{onlyFavorites ? copy.navFavorites : copy.voiceSelectLabel}</span>
        </h2>

        {onOpenCustomBuilder && (
          <button
            type="button"
            onClick={onOpenCustomBuilder}
            className="min-h-[40px] px-3.5 rounded-xl studio-accent-soft border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.customVoiceOpenBtn}</span>
          </button>
        )}
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: copy.voiceFilterAll },
                { id: 'fa', label: copy.voiceFilterFa },
                { id: 'en', label: copy.voiceFilterEn },
                { id: 'bilingual', label: copy.voiceFilterBi },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLangFilter(f.id)}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                  langFilter === f.id
                    ? 'studio-accent-bg border-transparent'
                    : 'studio-border studio-canvas studio-ink-muted'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 studio-ink-subtle absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.voiceSearchPlaceholder}
              className="w-full min-h-[38px] ps-9 pe-3 rounded-xl border studio-border studio-canvas text-xs studio-ink"
            />
          </div>
        </div>

        {previewError && (
          <div className="studio-alert-error rounded-xl px-3.5 py-2.5 text-xs">
            {previewError}
          </div>
        )}

        {filteredVoices.length === 0 ? (
          <div className="rounded-xl border border-dashed studio-border studio-canvas p-6 text-center text-xs sm:text-sm studio-ink-muted">
            {onlyFavorites
              ? uiLang === 'fa'
                ? 'هنوز گوینده‌ای را به فهرست محبوب‌ها اضافه نکرده‌اید.'
                : 'No favorite voices saved yet.'
              : uiLang === 'fa'
                ? 'گوینده‌ای با این فیلتر یافت نشد.'
                : 'No matching voices found.'}
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              compact
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {filteredVoices.map((voice) => {
              const selected = voice.id === selectedVoiceId;
              const isFav = favoriteVoiceIds.includes(voice.id);
              const catLabel =
                VOICE_CATEGORY_LABELS[voice.category]?.[uiLang] ?? voice.category;

              return (
                <article
                  key={voice.id}
                  className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-all ${
                    selected
                      ? 'studio-accent-soft border-[var(--studio-accent)] ring-2 ring-[var(--studio-accent)]/25'
                      : 'studio-canvas studio-border hover:border-[var(--studio-accent)]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectVoice(voice.id)}
                    className="text-start space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold studio-ink truncate">
                          {uiLang === 'fa' ? voice.nameFa : voice.nameEn}
                        </div>
                        <div className="text-[11px] font-semibold studio-accent-text">
                          {catLabel} · {voice.language.toUpperCase()}
                        </div>
                      </div>
                      {selected && (
                        <span className="w-6 h-6 rounded-full studio-accent-bg inline-flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs studio-ink-muted leading-relaxed line-clamp-2">
                      {uiLang === 'fa' ? voice.descriptionFa : voice.descriptionEn}
                    </p>
                  </button>

                  <div className="pt-2 border-t studio-border-subtle flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePreviewVoice(voice)}
                      disabled={previewLoadingId === voice.id}
                      className="min-h-[36px] px-3 rounded-lg border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {previewLoadingId === voice.id ? (
                        <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 studio-accent-text" />
                      )}
                      <span>
                        {playingId === voice.id
                          ? copy.pauseAudio
                          : copy.voicePreviewBtn}
                      </span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(voice.id)}
                        aria-label={isFav ? copy.voiceFavoriteRemove : copy.voiceFavoriteAdd}
                        className="min-h-[36px] min-w-[36px] rounded-lg border studio-border studio-surface inline-flex items-center justify-center cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            isFav ? 'fill-[#DCA959] text-[#DCA959]' : 'studio-ink-subtle'
                          }`}
                        />
                      </button>

                      {voice.isCustom && onDeleteCustomVoice && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomVoice(voice.id)}
                          aria-label={copy.historyDelete}
                          className="min-h-[36px] min-w-[36px] rounded-lg border studio-border studio-surface text-red-600 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
