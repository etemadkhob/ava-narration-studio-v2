import {
  BookOpenCheck,
  LoaderCircle,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Users,
} from 'lucide-react';
import { PACE_DIRECTIVES, SAMPLE_DIALOGUE, SAMPLE_DIALOGUE_EN, TONE_OPTIONS } from '../data/voices';
import { splitTextIntoDialogueTurns } from '../utils/api';
import type { CopyStrings } from '../data/i18n';
import type {
  DialogueSpeakerId,
  DialogueTurn,
  PaceId,
  ToneId,
  UiLanguage,
  VoiceProfile,
} from '../types/narration';

interface DialogueEditorProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  speakerCount: 2 | 3;
  onChangeSpeakerCount: (count: 2 | 3) => void;
  turns: DialogueTurn[];
  onChangeTurns: (turns: DialogueTurn[]) => void;
  voices: VoiceProfile[];
  speakerAVoiceId: string;
  speakerBVoiceId: string;
  speakerCVoiceId: string;
  onChangeSpeakerAVoice: (id: string) => void;
  onChangeSpeakerBVoice: (id: string) => void;
  onChangeSpeakerCVoice: (id: string) => void;
  toneId: ToneId;
  onChangeTone: (t: ToneId) => void;
  pace: PaceId;
  onChangePace: (p: PaceId) => void;
  isGenerating: boolean;
  isCancelling?: boolean;
  onGenerate: () => void;
  onCancelGenerate: () => void;
  onOpenVoiceCoach: () => void;
}

export function DialogueEditor({
  copy,
  uiLang,
  speakerCount,
  onChangeSpeakerCount,
  turns,
  onChangeTurns,
  voices,
  speakerAVoiceId,
  speakerBVoiceId,
  speakerCVoiceId,
  onChangeSpeakerAVoice,
  onChangeSpeakerBVoice,
  onChangeSpeakerCVoice,
  toneId,
  onChangeTone,
  pace,
  onChangePace,
  isGenerating,
  isCancelling = false,
  onGenerate,
  onCancelGenerate,
  onOpenVoiceCoach,
}: DialogueEditorProps) {
  const speakerOptions: DialogueSpeakerId[] =
    speakerCount === 3 ? ['A', 'B', 'C'] : ['A', 'B'];

  const handleLoadSample = () => {
    const sample = uiLang === 'en' ? SAMPLE_DIALOGUE_EN : SAMPLE_DIALOGUE;
    onChangeTurns(
      sample
        .filter((s) => speakerCount === 3 || s.speaker !== 'C')
        .map((s, idx) => ({
          id: `sample-${Date.now()}-${idx}`,
          speaker: s.speaker,
          text: s.text,
        }))
    );
  };

  const handleAutoFormat = () => {
    const combined = turns.map((t) => t.text).join('\n');
    const parsed = splitTextIntoDialogueTurns(combined, speakerCount);
    if (parsed.length > 0) onChangeTurns(parsed);
  };

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold studio-ink flex items-center gap-2">
            <Users className="w-5 h-5 studio-accent-text shrink-0" />
            <span>{copy.dialogueTitle}</span>
          </h2>
          <p className="text-xs studio-ink-muted mt-0.5">{copy.dialogueSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeSpeakerCount(2)}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold cursor-pointer ${
              speakerCount === 2
                ? 'studio-accent-bg border-transparent'
                : 'studio-border studio-canvas studio-ink-muted'
            }`}
          >
            {copy.dialogueTwoSpeakersBtn}
          </button>
          <button
            type="button"
            onClick={() => onChangeSpeakerCount(3)}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold cursor-pointer ${
              speakerCount === 3
                ? 'studio-accent-bg border-transparent'
                : 'studio-border studio-canvas studio-ink-muted'
            }`}
          >
            {copy.dialogueThreeSpeakersBtn}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        {/* Speaker Voice Cast Selectors */}
        <div
          className={`grid gap-3 ${
            speakerCount === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          <div className="space-y-1.5">
            <label className="text-xs font-bold studio-ink-muted block">
              {copy.dialogueSpeakerA}
            </label>
            <select
              value={speakerAVoiceId}
              onChange={(e) => onChangeSpeakerAVoice(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
            >
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {uiLang === 'fa' ? v.nameFa : v.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold studio-ink-muted block">
              {copy.dialogueSpeakerB}
            </label>
            <select
              value={speakerBVoiceId}
              onChange={(e) => onChangeSpeakerBVoice(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
            >
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {uiLang === 'fa' ? v.nameFa : v.nameEn}
                </option>
              ))}
            </select>
          </div>

          {speakerCount === 3 && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold studio-ink-muted block">
                {copy.dialogueSpeakerC}
              </label>
              <select
                value={speakerCVoiceId}
                onChange={(e) => onChangeSpeakerCVoice(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border studio-border studio-canvas text-xs sm:text-sm font-semibold studio-ink"
              >
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {uiLang === 'fa' ? v.nameFa : v.nameEn}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="min-h-[38px] px-3 rounded-xl border studio-border studio-canvas text-xs font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 studio-accent-text" />
              <span>{copy.dialogueSampleBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleAutoFormat}
              className="min-h-[38px] px-3 rounded-xl border studio-border studio-canvas text-xs font-semibold studio-ink cursor-pointer"
            >
              {copy.dialogueAutoFormatBtn}
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenVoiceCoach}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#1E3823] text-[#FBDB9D] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpenCheck className="w-4 h-4" />
            <span>{copy.coachTitle}</span>
          </button>
        </div>

        {/* Turns List */}
        <div className="space-y-2.5">
          {turns.map((turn, idx) => (
            <div
              key={turn.id}
              className="rounded-xl border studio-border studio-canvas p-3 flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5"
            >
              <div className="flex items-center gap-1.5 shrink-0">
                {speakerOptions.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() =>
                      onChangeTurns(
                        turns.map((t) => (t.id === turn.id ? { ...t, speaker: sp } : t))
                      )
                    }
                    className={`w-9 h-9 rounded-lg border text-xs font-extrabold cursor-pointer ${
                      turn.speaker === sp
                        ? 'studio-accent-bg border-transparent'
                        : 'studio-border studio-surface studio-ink-muted'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                dir="auto"
                aria-label={`Turn ${idx + 1}`}
                value={turn.text}
                onChange={(e) =>
                  onChangeTurns(
                    turns.map((t) =>
                      t.id === turn.id ? { ...t, text: e.target.value } : t
                    )
                  )
                }
                className="flex-1 p-2.5 rounded-xl border studio-border studio-surface text-xs sm:text-sm studio-ink leading-relaxed"
              />

              {turns.length > 1 && (
                <button
                  type="button"
                  onClick={() => onChangeTurns(turns.filter((t) => t.id !== turn.id))}
                  aria-label={copy.historyDelete}
                  className="min-h-[38px] min-w-[38px] rounded-xl border studio-border text-red-600 inline-flex items-center justify-center cursor-pointer self-end sm:self-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const last = turns[turns.length - 1]?.speaker ?? 'B';
            const nextSpeaker: DialogueSpeakerId =
              speakerCount === 3
                ? last === 'A'
                  ? 'B'
                  : last === 'B'
                    ? 'C'
                    : 'A'
                : last === 'A'
                  ? 'B'
                  : 'A';
            onChangeTurns([
              ...turns,
              { id: `turn-${Date.now()}`, speaker: nextSpeaker, text: '' },
            ]);
          }}
          className="min-h-[40px] px-4 rounded-xl border studio-border studio-surface-muted text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.dialogueAddTurnBtn}</span>
        </button>

        {/* Tone & Pace Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <label className="text-xs font-bold studio-ink-muted block">{copy.toneLabel}</label>
            <select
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
          <div className="space-y-1">
            <label className="text-xs font-bold studio-ink-muted block">{copy.paceLabel}</label>
            <select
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
        </div>

        {/* Generate & Cancel */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating || turns.every((t) => !t.text.trim())}
            className="flex-1 min-w-[220px] min-h-[48px] px-6 rounded-xl studio-accent-bg text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <LoaderCircle className="w-5 h-5 animate-spin" />
            ) : (
              <Play className="w-5 h-5 fill-current" />
            )}
            <span>{isGenerating ? copy.generatingBtn : copy.generateBtn}</span>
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
