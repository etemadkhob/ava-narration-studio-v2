import { useMemo } from 'react';
import { BarChart3, Clock, FileAudio2, FolderKanban, Star, Users } from 'lucide-react';
import { formatBytes, formatTime } from '../utils/audio';
import type { CopyStrings } from '../data/i18n';
import type {
  HistoryItem,
  SavedProjectItem,
  UiLanguage,
  VoiceProfile,
} from '../types/narration';

interface ReportsViewProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  history: HistoryItem[];
  projects: SavedProjectItem[];
  favoriteVoiceIds: string[];
  customVoices: VoiceProfile[];
}

export function ReportsView({
  copy,
  uiLang,
  history,
  projects,
  favoriteVoiceIds,
  customVoices,
}: ReportsViewProps) {
  const stats = useMemo(() => {
    const totalDuration = history.reduce((sum, item) => sum + (item.durationSeconds || 0), 0);
    const totalBytes = history.reduce((sum, item) => sum + (item.fileSizeBytes || 0), 0);

    const byMode: Record<string, number> = { single: 0, dialogue: 0, literary: 0 };
    const byLang: Record<string, number> = { fa: 0, en: 0, bilingual: 0, auto: 0 };
    const voiceCounts = new Map<string, { label: string; count: number; seconds: number }>();

    for (const item of history) {
      byMode[item.mode] = (byMode[item.mode] || 0) + 1;
      byLang[item.language] = (byLang[item.language] || 0) + 1;
      const existing = voiceCounts.get(item.voiceId);
      if (existing) {
        existing.count += 1;
        existing.seconds += item.durationSeconds || 0;
      } else {
        voiceCounts.set(item.voiceId, {
          label: item.voiceLabel,
          count: 1,
          seconds: item.durationSeconds || 0,
        });
      }
    }

    const topVoices = Array.from(voiceCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      totalDuration,
      totalBytes,
      byMode,
      byLang,
      topVoices,
    };
  }, [history]);

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-5 py-5 border-b studio-border space-y-1">
        <h1 className="text-lg sm:text-xl font-extrabold studio-ink flex items-center gap-2">
          <BarChart3 className="w-5 h-5 studio-accent-text shrink-0" />
          <span>{copy.reportsTitle}</span>
        </h1>
        <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
          {copy.reportsSubtitle}
        </p>
      </div>

      <div className="p-5 space-y-6">
        {/* KPI Cards Computed Strictly from Real Local Data */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-1.5">
            <div className="text-xs font-semibold studio-ink-muted flex items-center gap-1.5">
              <FileAudio2 className="w-4 h-4 studio-accent-text" />
              <span>{uiLang === 'fa' ? 'تعداد کل نریشن‌ها' : 'Generated Narrations'}</span>
            </div>
            <div className="text-2xl font-extrabold studio-ink font-mono tabular-nums">
              {history.length}
            </div>
            <div className="text-xs studio-ink-subtle tabular-nums">
              {formatBytes(stats.totalBytes)}
            </div>
          </div>

          <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-1.5">
            <div className="text-xs font-semibold studio-ink-muted flex items-center gap-1.5">
              <Clock className="w-4 h-4 studio-accent-text" />
              <span>{uiLang === 'fa' ? 'مجموع زمان صوت تولیدشده' : 'Total Audio Duration'}</span>
            </div>
            <div className="text-2xl font-extrabold studio-ink font-mono tabular-nums">
              {formatTime(stats.totalDuration)}
            </div>
            <div className="text-xs studio-ink-subtle">
              {uiLang === 'fa' ? 'محاسبه‌شده از تاریخچه واقعی' : 'Computed from session history'}
            </div>
          </div>

          <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-1.5">
            <div className="text-xs font-semibold studio-ink-muted flex items-center gap-1.5">
              <FolderKanban className="w-4 h-4 studio-accent-text" />
              <span>{uiLang === 'fa' ? 'پروژه‌های ذخیره‌شده' : 'Saved Projects'}</span>
            </div>
            <div className="text-2xl font-extrabold studio-ink font-mono tabular-nums">
              {projects.length}
            </div>
            <div className="text-xs studio-ink-subtle">
              {uiLang === 'fa' ? 'آماده بارگذاری مجدد' : 'Ready to reopen'}
            </div>
          </div>

          <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-1.5">
            <div className="text-xs font-semibold studio-ink-muted flex items-center gap-1.5">
              <Star className="w-4 h-4 studio-accent-text" />
              <span>{uiLang === 'fa' ? 'گویندگان منتخب و سفارشی' : 'Favorites & Custom Voices'}</span>
            </div>
            <div className="text-2xl font-extrabold studio-ink font-mono tabular-nums">
              {favoriteVoiceIds.length} · {customVoices.length}
            </div>
            <div className="text-xs studio-ink-subtle">
              {uiLang === 'fa' ? 'منتخب · سفارشی' : 'favorites · custom'}
            </div>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed studio-border studio-surface-muted p-8 text-center text-sm studio-ink-muted leading-relaxed">
            {copy.reportsEmptyNotice}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Mode Breakdown */}
            <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-3">
              <h2 className="text-sm font-extrabold studio-ink">
                {uiLang === 'fa' ? 'توزیع بر اساس نوع پروژه' : 'Breakdown by Production Mode'}
              </h2>
              <div className="space-y-2.5 text-xs sm:text-sm">
                {(
                  [
                    { key: 'single', label: copy.modeSingle },
                    { key: 'dialogue', label: copy.modeDialogue },
                    { key: 'literary', label: copy.modeLiterary },
                  ] as const
                ).map((row) => {
                  const count = stats.byMode[row.key] || 0;
                  const pct = Math.round((count / history.length) * 100);
                  return (
                    <div key={row.key} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold studio-ink">{row.label}</span>
                        <span className="font-mono tabular-nums studio-ink-muted">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full studio-surface-muted overflow-hidden border studio-border-subtle">
                        <div
                          className="h-full rounded-full bg-[#1E3823] dark:bg-[#DCA959]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Most Used Voices */}
            <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-3">
              <h2 className="text-sm font-extrabold studio-ink flex items-center gap-1.5">
                <Users className="w-4 h-4 studio-accent-text" />
                <span>{uiLang === 'fa' ? 'پراستفاده‌ترین گویندگان' : 'Most Used Narrators'}</span>
              </h2>
              <div className="divide-y studio-border-subtle">
                {stats.topVoices.map((v) => (
                  <div
                    key={v.label}
                    className="py-2 flex items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <span className="font-semibold studio-ink truncate">{v.label}</span>
                    <span className="font-mono tabular-nums studio-ink-muted shrink-0">
                      {v.count}× · {formatTime(v.seconds)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
