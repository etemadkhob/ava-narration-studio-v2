import { Clock, Download, FileText, History, Play, Trash2 } from 'lucide-react';
import { formatBytes, formatTime } from '../utils/audio';
import type { CopyStrings } from '../data/i18n';
import type { HistoryItem, UiLanguage } from '../types/narration';

interface HistoryViewProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  items: HistoryItem[];
  onPlayItem: (item: HistoryItem) => void;
  onRestoreScript: (item: HistoryItem) => void;
  onDownloadItem: (item: HistoryItem, format: 'wav' | 'mp3') => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryView({
  copy,
  uiLang,
  items,
  onPlayItem,
  onRestoreScript,
  onDownloadItem,
  onDeleteItem,
  onClearAll,
}: HistoryViewProps) {
  return (
    <section className="studio-card overflow-hidden">
      <div className="px-5 py-5 border-b studio-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold studio-ink flex items-center gap-2">
            <History className="w-5 h-5 studio-accent-text shrink-0" />
            <span>{copy.historyTitle}</span>
          </h1>
          <p className="text-xs sm:text-sm studio-ink-muted mt-1">{copy.historySubtitle}</p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[40px] px-3.5 rounded-xl border studio-border text-xs font-bold text-red-600 hover:bg-red-500/10 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{copy.historyClearAll}</span>
          </button>
        )}
      </div>

      <div className="p-5">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed studio-border studio-canvas p-10 text-center text-sm studio-ink-muted">
            {copy.historyEmptyBody}
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border studio-border studio-canvas p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold studio-ink">{item.voiceLabel}</span>
                    <span className="studio-ink-muted">· {item.toneLabel}</span>
                  </div>
                  <span className="font-mono tabular-nums studio-ink-subtle inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {formatTime(item.durationSeconds)} · {formatBytes(item.fileSizeBytes)}
                  </span>
                </div>

                <p dir="auto" className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
                  {item.textPreview}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayItem(item)}
                    className="min-h-[38px] px-3.5 rounded-xl studio-accent-bg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{copy.playAudio}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRestoreScript(item)}
                    className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface-muted text-xs font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{copy.studioHistoryRestoreScript}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadItem(item, 'wav')}
                    className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface-muted text-xs font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>WAV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadItem(item, 'mp3')}
                    className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface-muted text-xs font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>MP3</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={copy.historyDelete}
                    className="min-h-[38px] min-w-[38px] ms-auto rounded-xl border studio-border text-red-600 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
