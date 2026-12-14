import { useState } from 'react';
import { AlertCircle, Check, LoaderCircle, Sparkles } from 'lucide-react';
import { postApiJson } from '../utils/api';
import type { CopyStrings } from '../data/i18n';
import type {
  DialogueCastRecommendation,
  DialogueTurn,
  ScriptRecommendation,
  StudioMode,
  UiLanguage,
  VoiceProfile,
} from '../types/narration';

interface SmartAdvisorPanelProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  mode: StudioMode;
  scriptText: string;
  dialogueTurns: DialogueTurn[];
  speakerCount: 2 | 3;
  voices: VoiceProfile[];
  onApplySingleRecommendation: (rec: ScriptRecommendation) => void;
  onApplyDialogueCast: (rec: DialogueCastRecommendation) => void;
}

export function SmartAdvisorPanel({
  copy,
  uiLang,
  mode,
  scriptText,
  dialogueTurns,
  speakerCount,
  voices,
  onApplySingleRecommendation,
  onApplyDialogueCast,
}: SmartAdvisorPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [singleRec, setSingleRec] = useState<ScriptRecommendation | null>(null);
  const [dialogueRec, setDialogueRec] = useState<DialogueCastRecommendation | null>(null);

  const handleAnalyze = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      if (mode === 'dialogue') {
        const res = await postApiJson<{ recommendation: DialogueCastRecommendation }>(
          '/api/advisor/dialogue-cast',
          {
            turns: dialogueTurns,
            speakerCount,
            lang: uiLang,
            availableVoices: voices.map((v) => ({
              id: v.id,
              gender: v.gender,
              language: v.language,
              category: v.category,
              nameEn: v.nameEn,
            })),
          },
          uiLang
        );
        setDialogueRec(res.recommendation);
      } else {
        const res = await postApiJson<{ recommendation: ScriptRecommendation }>(
          '/api/advisor/suggest',
          {
            text: scriptText,
            lang: uiLang,
            availableVoices: voices.map((v) => ({
              id: v.id,
              gender: v.gender,
              language: v.language,
              category: v.category,
              nameEn: v.nameEn,
            })),
          },
          uiLang
        );
        setSingleRec(res.recommendation);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Advisor failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b studio-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold studio-ink flex items-center gap-2">
            <Sparkles className="w-4 h-4 studio-accent-text shrink-0" />
            <span>{copy.advisorTitle}</span>
          </h2>
          <p className="text-xs studio-ink-muted mt-0.5">{copy.advisorSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => void handleAnalyze()}
          disabled={
            isLoading ||
            (mode === 'dialogue'
              ? dialogueTurns.every((t) => !t.text.trim())
              : !scriptText.trim())
          }
          className="min-h-[40px] px-4 rounded-xl studio-accent-soft border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {isLoading ? (
            <LoaderCircle className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{isLoading ? copy.advisorAnalyzingBtn : copy.advisorAnalyzeBtn}</span>
        </button>
      </div>

      {(errorMsg || singleRec || dialogueRec) && (
        <div className="p-4 space-y-3">
          {errorMsg && (
            <div className="studio-alert-error rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {singleRec && mode !== 'dialogue' && (
            <div className="rounded-xl border studio-border studio-canvas p-3.5 space-y-2.5">
              <p className="text-xs sm:text-sm studio-ink leading-relaxed">
                {uiLang === 'fa' ? singleRec.reasonFa : singleRec.reasonEn}
              </p>
              <button
                type="button"
                onClick={() => onApplySingleRecommendation(singleRec)}
                className="min-h-[38px] px-3.5 rounded-lg studio-btn-success text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{copy.advisorApplyBtn}</span>
              </button>
            </div>
          )}

          {dialogueRec && mode === 'dialogue' && (
            <div className="rounded-xl border studio-border studio-canvas p-3.5 space-y-2.5">
              <p className="text-xs sm:text-sm studio-ink leading-relaxed">
                {uiLang === 'fa' ? dialogueRec.reasonFa : dialogueRec.reasonEn}
              </p>
              <button
                type="button"
                onClick={() => onApplyDialogueCast(dialogueRec)}
                className="min-h-[38px] px-3.5 rounded-lg studio-btn-success text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{copy.advisorApplyBtn}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
