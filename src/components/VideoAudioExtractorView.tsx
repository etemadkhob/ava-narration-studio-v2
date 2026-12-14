import { useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Download,
  FileAudio,
  Film,
  LoaderCircle,
  Mic,
  Sparkles,
  Upload,
} from 'lucide-react';
import { postApiJson } from '../utils/api';
import { downloadFormattedAudio, formatTime } from '../utils/audio';
import { prepareMediaFileForApi, type PreparedAudioResult } from '../utils/videoAudio';
import type { CopyStrings } from '../data/i18n';
import type { UiLanguage, VoiceProfile } from '../types/narration';

interface VideoAudioExtractorViewProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  onSendTranscriptToStudio: (text: string) => void;
  onCreatedCustomVoice: (voice: VoiceProfile) => void;
}

export function VideoAudioExtractorView({
  copy,
  uiLang,
  onSendTranscriptToStudio,
  onCreatedCustomVoice,
}: VideoAudioExtractorViewProps) {
  const [extracted, setExtracted] = useState<PreparedAudioResult | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingFile(true);
    setErrorMsg(null);
    setTranscript('');
    try {
      const prepared = await prepareMediaFileForApi(file, 16000);
      setExtracted(prepared);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : uiLang === 'fa'
            ? 'استخراج صدا از فایل انجام نشد.'
            : 'Audio extraction failed.'
      );
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleTranscribe = async () => {
    if (!extracted) return;
    setIsTranscribing(true);
    setErrorMsg(null);
    try {
      const res = await postApiJson<{ transcript: string }>(
        '/api/import/transcribe-audio',
        {
          audioBase64: extracted.base64,
          mimeType: extracted.mimeType,
          lang: uiLang,
        },
        uiLang
      );
      setTranscript(res.transcript || '');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Transcription failed');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleAnalyzeAsVoice = async () => {
    if (!extracted) return;
    setIsCloning(true);
    setErrorMsg(null);
    try {
      const res = await postApiJson<{ profile: VoiceProfile }>(
        '/api/voices/clone-analyze',
        {
          audioBase64: extracted.base64,
          mimeType: extracted.mimeType,
          nameFa: `گوینده (${extracted.label.slice(0, 14)})`,
          nameEn: `Voice (${extracted.label.slice(0, 14)})`,
          lang: uiLang,
        },
        uiLang
      );
      if (res.profile) {
        onCreatedCustomVoice({
          ...res.profile,
          isCustom: true,
          createdAt: Date.now(),
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Voice analysis failed');
    } finally {
      setIsCloning(false);
    }
  };

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-5 py-5 border-b studio-border space-y-1">
        <h1 className="text-lg sm:text-xl font-extrabold studio-ink flex items-center gap-2">
          <Film className="w-5 h-5 studio-accent-text shrink-0" />
          <span>{copy.videoAudioTitle}</span>
        </h1>
        <p className="text-xs sm:text-sm studio-ink-muted">{copy.videoAudioSubtitle}</p>
      </div>

      <div className="p-5 space-y-5">
        <label className="min-h-[120px] rounded-2xl border-2 border-dashed studio-border studio-canvas hover:border-[var(--studio-accent)] p-6 flex flex-col items-center justify-center gap-2 text-center cursor-pointer">
          {isProcessingFile ? (
            <LoaderCircle className="w-8 h-8 animate-spin studio-accent-text" />
          ) : (
            <Upload className="w-8 h-8 studio-accent-text" />
          )}
          <span className="text-sm font-bold studio-ink">
            {extracted
              ? `${extracted.label} (${formatTime(extracted.durationSeconds)})`
              : uiLang === 'fa'
                ? 'فایل ویدیو یا صوت (MP4, MOV, WebM, MP3, WAV) را انتخاب کنید'
                : 'Choose a video or audio file (MP4, MOV, WebM, MP3, WAV)'}
          </span>
          <input
            type="file"
            accept="video/*,audio/*"
            onChange={(e) => void handleSelectFile(e)}
            className="hidden"
          />
        </label>

        {errorMsg && (
          <div className="studio-alert-error rounded-xl px-4 py-3 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {extracted && (
          <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold studio-ink">
              <FileAudio className="w-4 h-4 studio-accent-text" />
              <span>{uiLang === 'fa' ? 'صوت استخراج‌شده آماده پخش و دانلود' : 'Extracted Audio Track'}</span>
            </div>

            <audio controls src={extracted.previewUrl} className="w-full h-11" />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadFormattedAudio(
                    extracted.previewUrl,
                    `extracted-${Date.now()}`,
                    'wav'
                  )
                }
                className="min-h-[42px] px-4 rounded-xl studio-btn-success text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{copy.downloadWavBtn}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  void downloadFormattedAudio(
                    extracted.previewUrl,
                    `extracted-${Date.now()}`,
                    'mp3'
                  )
                }
                className="min-h-[42px] px-4 rounded-xl border studio-border studio-surface text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{copy.downloadMp3Btn}</span>
              </button>

              <button
                type="button"
                disabled={isTranscribing}
                onClick={() => void handleTranscribe()}
                className="min-h-[42px] px-4 rounded-xl studio-accent-bg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isTranscribing ? (
                  <LoaderCircle className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{uiLang === 'fa' ? 'تبدیل گفتار به متن' : 'Transcribe Audio to Script'}</span>
              </button>

              <button
                type="button"
                disabled={isCloning}
                onClick={() => void handleAnalyzeAsVoice()}
                className="min-h-[42px] px-4 rounded-xl studio-accent-soft border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isCloning ? (
                  <LoaderCircle className="w-4 h-4 animate-spin" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                <span>{uiLang === 'fa' ? 'ساخت گوینده از این صدا' : 'Create Custom Voice'}</span>
              </button>
            </div>

            {transcript && (
              <div className="space-y-2 pt-2 border-t studio-border-subtle">
                <textarea
                  rows={5}
                  dir="auto"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  className="w-full p-3 rounded-xl border studio-border studio-surface text-sm studio-ink"
                />
                <button
                  type="button"
                  onClick={() => onSendTranscriptToStudio(transcript)}
                  className="min-h-[42px] px-4 rounded-xl studio-btn-success text-xs font-bold cursor-pointer"
                >
                  {uiLang === 'fa' ? 'ارسال متن به استودیوی نریشن' : 'Send Transcript to Studio'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
