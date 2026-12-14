import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Eraser,
  FileText,
  Flame,
  Link2,
  LoaderCircle,
  Play,
  Sparkles,
  Square,
  Upload,
  WandSparkles,
} from 'lucide-react';
import { PACE_DIRECTIVES, SAMPLE_SCRIPTS, TONE_OPTIONS } from '../data/voices';
import { postApiJson } from '../utils/api';
import { detectTextDirection, estimateNarrationSeconds, formatTime } from '../utils/audio';
import { HARAKAT_QUICK_BUTTONS, insertDiacriticAtCursor } from '../utils/diacritics';
import { analyzeScriptHighlights } from '../utils/scriptHighlights';
import type { CopyStrings } from '../data/i18n';
import type {
  LanguageHint,
  PaceId,
  TextDirectionMode,
  ToneId,
  UiComplexity,
  UiLanguage,
} from '../types/narration';

interface ScriptEditorPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  complexity: UiComplexity;
  scriptText: string;
  onChangeScript: (val: string) => void;
  languageHint: LanguageHint;
  onChangeLanguageHint: (hint: LanguageHint) => void;
  direction: TextDirectionMode;
  onChangeDirection: (dir: TextDirectionMode) => void;
  toneId: ToneId;
  onChangeTone: (tone: ToneId) => void;
  pace: PaceId;
  onChangePace: (pace: PaceId) => void;
  isGenerating: boolean;
  isCancelling?: boolean;
  generationProgress?: { current: number; total: number } | null;
  onGenerate: () => void;
  onCancelGenerate: () => void;
  onOpenVoiceCoach: () => void;
  onOpenWarmupModal: () => void;
}

export function ScriptEditorPanel({
  copy,
  uiLang,
  complexity,
  scriptText,
  onChangeScript,
  languageHint,
  onChangeLanguageHint,
  direction,
  onChangeDirection,
  toneId,
  onChangeTone,
  pace,
  onChangePace,
  isGenerating,
  isCancelling = false,
  generationProgress,
  onGenerate,
  onCancelGenerate,
  onOpenVoiceCoach,
  onOpenWarmupModal,
}: ScriptEditorPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlBar, setShowUrlBar] = useState(false);
  const [isImportingUrl, setIsImportingUrl] = useState(false);
  const [isAutoDiacritics, setIsAutoDiacritics] = useState(false);
  const [isAutoCues, setIsAutoCues] = useState(false);
  const [toolError, setToolError] = useState<string | null>(null);

  const effectiveDir =
    direction === 'auto' ? detectTextDirection(scriptText) : direction;
  const stats = analyzeScriptHighlights(scriptText);
  const estSec = estimateNarrationSeconds(scriptText, pace);

  const handleUploadTxt = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    if (text.trim()) onChangeScript(text.trim());
  };

  const handleImportUrl = async () => {
    const clean = urlInput.trim();
    if (!clean) return;
    setIsImportingUrl(true);
    setToolError(null);
    try {
      const res = await postApiJson<{ text: string; title?: string }>(
        '/api/import/text-from-url',
        { url: clean, lang: uiLang },
        uiLang
      );
      if (res.text?.trim()) {
        onChangeScript(res.text.trim());
        setShowUrlBar(false);
        setUrlInput('');
      }
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'URL import failed');
    } finally {
      setIsImportingUrl(false);
    }
  };

  const handleInsertMark = (char: string) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : scriptText.length;
    const end = el ? el.selectionEnd : scriptText.length;
    const { nextText, nextCursor } = insertDiacriticAtCursor(
      scriptText,
      start,
      end,
      char
    );
    onChangeScript(nextText);
    window.setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(nextCursor, nextCursor);
      }
    }, 10);
  };

  const handleAutoDiacritics = async () => {
    if (!scriptText.trim()) return;
    setIsAutoDiacritics(true);
    setToolError(null);
    try {
      const res = await postApiJson<{ text: string }>(
        '/api/script/diacritics',
        { text: scriptText, lang: uiLang },
        uiLang
      );
      if (res.text?.trim()) onChangeScript(res.text.trim());
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Diacritics failed');
    } finally {
      setIsAutoDiacritics(false);
    }
  };

  const handleAutoCues = async () => {
    if (!scriptText.trim()) return;
    setIsAutoCues(true);
    setToolError(null);
    try {
      const res = await postApiJson<{ text: string }>(
        '/api/script/auto-cues',
        { text: scriptText, toneId, lang: uiLang },
        uiLang
      );
      if (res.text?.trim()) onChangeScript(res.text.trim());
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Auto cues failed');
    } finally {
      setIsAutoCues(false);
    }
  };

  return (
    <section className="studio-card overflow-hidden">
      {/* Top Toolbar */}
      <div className="px-4 sm:px-6 py-3.5 border-b studio-border flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 studio-accent-text shrink-0" />
          <h2 className="text-base sm:text-lg font-bold studio-ink">{copy.scriptTitle}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onChangeScript(
                SAMPLE_SCRIPTS[
                  languageHint === 'en'
                    ? 'en'
                    : uiLang === 'en'
                      ? 'en'
                      : 'fa'
                ]
              )
            }
            className="min-h-[38px] px-3 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 studio-accent-text" />
            <span>{copy.scriptSampleBtn}</span>
          </button>

          <label className="min-h-[38px] px-3 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 studio-accent-text" />
            <span>{copy.scriptUploadTxtBtn}</span>
            <input
              type="file"
              accept=".txt,.md,.srt"
              onChange={(e) => void handleUploadTxt(e)}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowUrlBar((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 studio-accent-text" />
            <span>{copy.scriptImportUrlBtn}</span>
          </button>

          {scriptText.trim() && (
            <button
              type="button"
              onClick={() => onChangeScript('')}
              className="min-h-[38px] px-3 rounded-xl border studio-border studio-canvas hover:border-red-400 text-xs font-semibold studio-ink-muted hover:text-red-600 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>{copy.scriptClearBtn}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        {showUrlBar && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              dir="ltr"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={copy.scriptImportUrlPlaceholder}
              className="flex-1 min-h-[42px] px-3.5 rounded-xl border studio-border studio-canvas text-xs sm:text-sm studio-ink"
            />
            <button
              type="button"
              disabled={isImportingUrl || !urlInput.trim()}
              onClick={() => void handleImportUrl()}
              className="min-h-[42px] px-4 rounded-xl studio-accent-bg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isImportingUrl && <LoaderCircle className="w-4 h-4 animate-spin" />}
              <span>{copy.scriptImportUrlBtn}</span>
            </button>
          </div>
        )}

        {/* Integrated AI Voice Coach & Warmup Bar */}
        <div className="rounded-xl border studio-border studio-surface-muted p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenVoiceCoach}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#1E3823] hover:bg-[#294a2f] text-[#FBDB9D] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4 shrink-0" />
              <span>{copy.coachTitle}</span>
            </button>

            <button
              type="button"
              onClick={onOpenWarmupModal}
              className="min-h-[40px] px-3.5 rounded-xl border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Flame className="w-4 h-4 text-[#DCA959] shrink-0" />
              <span>{copy.warmupLaunchBtn}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isAutoDiacritics || !scriptText.trim()}
              onClick={() => void handleAutoDiacritics()}
              className="min-h-[36px] px-2.5 rounded-lg border studio-border studio-canvas hover:border-[var(--studio-accent)] text-[11px] font-bold studio-ink inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {isAutoDiacritics ? (
                <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <WandSparkles className="w-3.5 h-3.5 studio-accent-text" />
              )}
              <span>{uiLang === 'fa' ? 'اعراب خودکار' : 'Auto Harakat'}</span>
            </button>

            <button
              type="button"
              disabled={isAutoCues || !scriptText.trim()}
              onClick={() => void handleAutoCues()}
              className="min-h-[36px] px-2.5 rounded-lg border studio-border studio-canvas hover:border-[var(--studio-accent)] text-[11px] font-bold studio-ink inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {isAutoCues ? (
                <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 studio-accent-text" />
              )}
              <span>{uiLang === 'fa' ? 'نشانگر نفس' : 'Auto Breath Cues'}</span>
            </button>
          </div>
        </div>

        {/* Script Textarea */}
        <textarea
          ref={textareaRef}
          rows={7}
          dir={effectiveDir}
          value={scriptText}
          onChange={(e) => onChangeScript(e.target.value)}
          placeholder={copy.scriptPlaceholder}
          className="w-full p-4 rounded-2xl border studio-border studio-canvas studio-ink text-sm sm:text-base leading-[1.95] focus:outline-none focus:border-[var(--studio-accent)]"
        />

        {/* Advanced Harakat & Inline Cue Bar */}
        {complexity === 'advanced' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {HARAKAT_QUICK_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleInsertMark(btn.char)}
                className="min-h-[34px] px-2.5 rounded-lg border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-semibold studio-ink cursor-pointer"
                title={uiLang === 'fa' ? btn.labelFa : btn.labelEn}
              >
                <span className="font-bold me-1">{btn.preview}</span>
                <span className="text-[11px] studio-ink-muted">
                  {uiLang === 'fa' ? btn.labelFa : btn.labelEn}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleInsertMark(' <breath> ')}
              className="min-h-[34px] px-2.5 rounded-lg border studio-border studio-canvas hover:border-[var(--studio-accent)] text-xs font-mono font-bold studio-accent-text cursor-pointer"
            >
              + &lt;breath&gt;
            </button>
          </div>
        )}

        {/* Word Count & Stats Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs studio-ink-muted font-mono tabular-nums">
          <span>
            {stats.wordCount} {copy.wordCountUnit} · ~{formatTime(estSec)}
            {stats.breathCuesCount > 0 ? ` · ${stats.breathCuesCount} cues` : ''}
          </span>
          {stats.foreignTerms.length > 0 && (
            <span className="truncate max-w-md">
              EN: {stats.foreignTerms.join(', ')}
            </span>
          )}
        </div>

        {/* Controls Grid: Tone, Pace, Language Hint, Direction */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="space-y-1.5">
            <label htmlFor="studio-tone-select" className="text-xs font-bold studio-ink-muted block">
              {copy.toneLabel}
            </label>
            <select
              id="studio-tone-select"
              value={toneId}
              onChange={(e) => onChangeTone(e.target.value as ToneId)}
              className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {uiLang === 'fa' ? t.labelFa : t.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="studio-pace-select" className="text-xs font-bold studio-ink-muted block">
              {copy.paceLabel}
            </label>
            <select
              id="studio-pace-select"
              value={pace}
              onChange={(e) => onChangePace(e.target.value as PaceId)}
              className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
            >
              {(Object.keys(PACE_DIRECTIVES) as PaceId[]).map((pid) => (
                <option key={pid} value={pid}>
                  {uiLang === 'fa'
                    ? PACE_DIRECTIVES[pid].labelFa
                    : PACE_DIRECTIVES[pid].labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="studio-hint-select" className="text-xs font-bold studio-ink-muted block">
              {copy.scriptLangHintLabel}
            </label>
            <select
              id="studio-hint-select"
              value={languageHint}
              onChange={(e) => onChangeLanguageHint(e.target.value as LanguageHint)}
              className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
            >
              <option value="auto">{copy.hintAuto}</option>
              <option value="fa">{copy.hintFa}</option>
              <option value="en">{copy.hintEn}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="studio-dir-select" className="text-xs font-bold studio-ink-muted block">
              {copy.scriptDirectionLabel}
            </label>
            <select
              id="studio-dir-select"
              value={direction}
              onChange={(e) => onChangeDirection(e.target.value as TextDirectionMode)}
              className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
            >
              <option value="auto">{copy.dirAuto}</option>
              <option value="rtl">{copy.dirRtl}</option>
              <option value="ltr">{copy.dirLtr}</option>
            </select>
          </div>
        </div>

        {toolError && (
          <div className="studio-alert-error rounded-xl px-4 py-3 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{toolError}</span>
          </div>
        )}

        {/* Primary Action Row: Generate + Stop/Cancel */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating || !scriptText.trim()}
            className="flex-1 min-w-[220px] min-h-[48px] px-6 rounded-xl studio-accent-bg text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <LoaderCircle className="w-5 h-5 animate-spin" />
            ) : (
              <Play className="w-5 h-5 fill-current" />
            )}
            <span>
              {isGenerating
                ? generationProgress && generationProgress.total > 1
                  ? `${copy.generatingBtn} (${generationProgress.current}/${generationProgress.total})`
                  : copy.generatingBtn
                : copy.generateBtn}
            </span>
          </button>

          {isGenerating && (
            <button
              type="button"
              onClick={onCancelGenerate}
              disabled={isCancelling}
              className="min-h-[48px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>{isCancelling ? copy.generateCancellingNotice : copy.cancelGenerateBtn}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
