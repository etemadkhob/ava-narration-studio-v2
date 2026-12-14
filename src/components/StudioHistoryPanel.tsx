import { useState } from 'react';
import {
  ChevronDown,
  Clock,
  Download,
  FileText,
  History,
  Play,
  Trash2,
} from 'lucide-react';
import { formatBytes, formatTime } from '../utils/audio';
import type { CopyStrings } from '../data/i18n';
import type { HistoryItem, UiLanguage } from '../types/narration';

interface StudioHistoryPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  items: HistoryItem[];
  onPlayItem: (item: HistoryItem) => void;
  onRestoreScript: (item: HistoryItem) => void;
  onDownloadItem: (item: HistoryItem, format: 'wav' | 'mp3') => void;
  onDeleteItem: (id: string) => void;
  onViewAllHistory: () => void;
}

export function StudioHistoryPanel({
  copy,
  uiLang,
  items,
  onPlayItem,
  onRestoreScript,
  onDownloadItem,
  onDeleteItem,
  onViewAllHistory,
}: StudioHistoryPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const recentItems = items.slice(0, 6);

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <History className="w-5 h-5 studio-accent-text shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold studio-ink truncate">
                {copy.studioHistoryTitle}
              </h2>
              {items.length > 0 && (
                <span className="text-xs font-mono tabular-nums font-bold studio-ink-muted">
                  ({items.length})
                </span>
              )}
            </div>
            <p className="text-xs studio-ink-subtle line-clamp-1">
              {copy.studioHistorySubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onViewAllHistory}
              className="min-h-[40px] px-3.5 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-bold studio-ink transition-colors cursor-pointer"
            >
              {copy.studioHistoryViewAll}
            </button>
          )}
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen((v) => !v)}
            className="min-h-[40px] px-3.5 rounded-xl border studio-border studio-surface hover:bg-[var(--studio-surface-muted)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>{isOpen ? copy.historyDrawerCloseBtn : copy.historyDrawerOpenBtn}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="border-t studio-border">
          {recentItems.length === 0 ? (
            <div className="p-5 text-sm studio-ink-subtle">{copy.historyEmptyBody}</div>
          ) : (
            <div className="divide-y divide-[var(--studio-border-subtle)] max-h-[440px] overflow-y-auto">
              {recentItems.map((item) => {
                const timeLabel = new Date(item.createdAt).toLocaleTimeString(
                  uiLang === 'fa' ? 'fa-IR' : 'en-US',
                  { hour: '2-digit', minute: '2-digit' }
                );
                return (
                  <div
                    key={item.id}
                    className="p-4 hover:bg-[var(--studio-surface-muted)]/45 transition-colors space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-bold studio-ink truncate">
                          {item.voiceLabel}
                        </span>
                        <span className="studio-ink-muted">· {item.toneLabel}</span>
                        {item.totalParts && item.totalParts > 1 && (
                          <span className="font-mono tabular-nums font-bold studio-accent-text">
                            · #{String(item.partIndex ?? 1).padStart(2, '0')}/
                            {String(item.totalParts).padStart(2, '0')}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 studio-ink-subtle font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {timeLabel} · {formatTime(item.durationSeconds)} ·{' '}
                        {formatBytes(item.fileSizeBytes)}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm studio-ink-muted line-clamp-2 leading-relaxed">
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
                        className="min-h-[38px] px-3 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
                        className="min-h-[38px] min-w-[38px] ms-auto rounded-xl border studio-border studio-surface-muted hover:text-[var(--studio-danger)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
