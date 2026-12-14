import { useState, type ChangeEvent } from 'react';
import { AlertCircle, Check, LoaderCircle, Mic, Upload, X } from 'lucide-react';
import { ProMicRecorder, type CapturedMicPayload } from './ProMicRecorder';
import { postApiJson } from '../utils/api';
import { prepareMediaFileForApi } from '../utils/videoAudio';
import type { CopyStrings } from '../data/i18n';
import type { UiLanguage, VoiceProfile } from '../types/narration';

interface CustomVoiceBuilderProps {
  isOpen: boolean;
  onClose: () => void;
  copy: CopyStrings;
  uiLang: UiLanguage;
  onCreatedVoice: (voice: VoiceProfile) => void;
}

export function CustomVoiceBuilder({
  isOpen,
  onClose,
  copy,
  uiLang,
  onCreatedVoice,
}: CustomVoiceBuilderProps) {
  const [nameFa, setNameFa] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [sample, setSample] = useState<CapturedMicPayload | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUploadSample = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      const prepared = await prepareMediaFileForApi(file, 16000);
      setSample(prepared);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'بارگذاری فایل نمونه ناموفق بود.'
            : 'Could not load audio sample.'
      );
    }
  };

  const handleAnalyzeAndSave = async () => {
    if (!sample) {
      setErrorMsg(
        uiLang === 'fa'
          ? 'ابتدا صدای خود را ضبط یا یک فایل نمونه بارگذاری کنید.'
          : 'Please record or upload a voice sample first.'
      );
      return;
    }
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await postApiJson<{ profile: VoiceProfile }>(
        '/api/voices/clone-analyze',
        {
          audioBase64: sample.base64,
          mimeType: sample.mimeType,
          nameFa: nameFa.trim() || undefined,
          nameEn: nameEn.trim() || undefined,
          gender,
          lang: uiLang,
        },
        uiLang
      );
      if (res.profile) {
        onCreatedVoice({
          ...res.profile,
          isCustom: true,
          createdAt: Date.now(),
        });
        onClose();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'تحلیل صدای سفارشی ناموفق بود.'
            : 'Custom voice analysis failed.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border studio-border studio-surface shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b studio-border flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold studio-ink flex items-center gap-2">
              <Mic className="w-5 h-5 studio-accent-text" />
              <span>{copy.customVoiceTitle}</span>
            </h2>
            <p className="text-xs sm:text-sm studio-ink-muted mt-1">{copy.customVoiceSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.customVoiceCloseBtn}
            className="min-w-[40px] min-h-[40px] rounded-xl border studio-border studio-surface-muted inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              dir="rtl"
              value={nameFa}
              onChange={(e) => setNameFa(e.target.value)}
              placeholder={uiLang === 'fa' ? 'نام فارسی گوینده (مثلاً: آرمان)' : 'Persian Name'}
              className="min-h-[44px] px-3.5 rounded-xl border studio-border studio-canvas text-sm studio-ink"
            />
            <input
              type="text"
              dir="ltr"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder={uiLang === 'fa' ? 'نام انگلیسی (Arman)' : 'English Name'}
              className="min-h-[44px] px-3.5 rounded-xl border studio-border studio-canvas text-sm studio-ink"
            />
          </div>

          <div className="flex items-center gap-2">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`min-h-[40px] px-4 rounded-xl border text-xs font-bold cursor-pointer ${
                  gender === g
                    ? 'studio-accent-bg border-transparent'
                    : 'studio-border studio-canvas studio-ink-muted'
                }`}
              >
                {g === 'male'
                  ? uiLang === 'fa'
                    ? 'صدای مردانه'
                    : 'Male Timbre'
                  : uiLang === 'fa'
                    ? 'صدای زنانه'
                    : 'Female Timbre'}
              </button>
            ))}
          </div>

          <ProMicRecorder
            copy={copy}
            uiLang={uiLang}
            onAudioCaptured={setSample}
          />

          <label className="min-h-[64px] rounded-2xl border border-dashed studio-border studio-canvas hover:border-[var(--studio-accent)] p-3 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold studio-ink cursor-pointer">
            <Upload className="w-4 h-4 studio-accent-text" />
            <span>
              {sample?.label
                ? sample.label
                : uiLang === 'fa'
                  ? 'یا انتخاب فایل صوتی / ویدیویی نمونه'
                  : 'Or upload reference audio / video clip'}
            </span>
            <input
              type="file"
              accept="audio/*,video/*"
              onChange={(e) => void handleUploadSample(e)}
              className="hidden"
            />
          </label>

          {errorMsg && (
            <div className="studio-alert-error rounded-xl px-4 py-3 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t studio-border studio-surface-muted flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl border studio-border studio-surface text-xs sm:text-sm font-semibold studio-ink cursor-pointer"
          >
            {copy.customVoiceCloseBtn}
          </button>
          <button
            type="button"
            disabled={isAnalyzing || !sample}
            onClick={() => void handleAnalyzeAndSave()}
            className="min-h-[44px] px-5 rounded-xl studio-btn-success text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isAnalyzing ? (
              <LoaderCircle className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>
              {isAnalyzing
                ? uiLang === 'fa'
                  ? 'در حال تحلیل ویژگی‌های صدا...'
                  : 'Analyzing Timbre...'
                : uiLang === 'fa'
                  ? 'تحلیل و ساخت گوینده سفارشی'
                  : 'Analyze & Save Voice'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
