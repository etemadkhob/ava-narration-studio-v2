import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Mic, RotateCcw, Sparkles, Square } from 'lucide-react';
import { formatTime } from '../utils/audio';
import { convertAudioBlobToWav } from '../utils/videoAudio';
import type { CopyStrings } from '../data/i18n';
import type { UiLanguage } from '../types/narration';

export interface CapturedMicPayload {
  base64: string;
  mimeType: string;
  previewUrl: string;
  durationSeconds: number;
  label?: string;
}

interface ProMicRecorderProps {
  copy?: CopyStrings;
  uiLang: UiLanguage;
  onAudioCaptured: (payload: CapturedMicPayload) => void;
  actionButtonLabel?: string;
  onActionClick?: (payload: CapturedMicPayload) => void;
  actionBusy?: boolean;
}

export function ProMicRecorder({
  uiLang,
  onAudioCaptured,
  actionButtonLabel,
  onActionClick,
  actionBusy = false,
}: ProMicRecorderProps) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number>(0);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [captured, setCaptured] = useState<CapturedMicPayload | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);

  const cleanupStream = () => {
    cancelAnimationFrame(rafRef.current);
    clearInterval(timerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  };

  useEffect(() => {
    return () => {
      cleanupStream();
    };
  }, []);

  const handleStartRecording = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tickMeter = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) {
          const v = Math.abs(data[i] - 128) / 128;
          if (v > peak) peak = v;
        }
        setMicLevel(Math.min(1, peak * 1.8));
        rafRef.current = requestAnimationFrame(tickMeter);
      };
      rafRef.current = requestAnimationFrame(tickMeter);

      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        cleanupStream();
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        try {
          const wav = await convertAudioBlobToWav(blob, 16000);
          const payload: CapturedMicPayload = {
            base64: wav.base64,
            mimeType: wav.mimeType,
            previewUrl: URL.createObjectURL(wav.blob),
            durationSeconds: wav.durationSeconds,
            label: uiLang === 'fa' ? 'ضبط میکروفون' : 'Microphone Take',
          };
          setCaptured(payload);
          onAudioCaptured(payload);
        } catch {
          setMicError(
            uiLang === 'fa'
              ? 'پردازش فایل ضبط‌شده انجام نشد.'
              : 'Failed to decode microphone recording.'
          );
        }
      };

      rec.start(200);
      setIsRecording(true);
      setElapsedSec(0);
      const started = Date.now();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((Date.now() - started) / 1000);
      }, 200);
    } catch {
      setMicError(
        uiLang === 'fa'
          ? 'دسترسی به میکروفون در دسترس نیست یا مجوز داده نشد.'
          : 'Microphone permission was denied or no microphone was found.'
      );
    }
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  return (
    <div className="rounded-2xl border studio-border studio-canvas p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {!isRecording ? (
            <button
              type="button"
              onClick={() => void handleStartRecording()}
              className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>{uiLang === 'fa' ? 'شروع ضبط میکروفون' : 'Start Mic Recording'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="min-h-[44px] px-4 rounded-xl bg-neutral-900 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>{uiLang === 'fa' ? 'توقف ضبط' : 'Stop Recording'}</span>
            </button>
          )}

          {captured && !isRecording && (
            <button
              type="button"
              onClick={() => setCaptured(null)}
              className="min-h-[40px] px-3 rounded-xl border studio-border studio-surface text-xs font-semibold studio-ink-muted hover:studio-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{uiLang === 'fa' ? 'ضبط مجدد' : 'Retake'}</span>
            </button>
          )}
        </div>

        <span className="text-xs font-mono tabular-nums font-bold studio-ink-muted">
          {formatTime(isRecording ? elapsedSec : captured?.durationSeconds ?? 0)}
        </span>
      </div>

      {/* Live Input Meter */}
      <div className="h-2 rounded-full studio-surface-muted overflow-hidden border studio-border-subtle">
        <div
          className="h-full bg-[#1E3823] dark:bg-[#DCA959] transition-[width] duration-75"
          style={{ width: `${Math.round(micLevel * 100)}%` }}
        />
      </div>

      {micError && (
        <div className="studio-alert-error rounded-xl px-3 py-2 text-xs font-medium">
          {micError}
        </div>
      )}

      {captured && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t studio-border-subtle">
          <audio controls src={captured.previewUrl} className="h-9 flex-1 min-w-[200px]" />
          {actionButtonLabel && onActionClick && (
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => onActionClick(captured)}
              className="min-h-[42px] px-4 rounded-xl studio-accent-bg text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {actionBusy ? (
                <LoaderCircle className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{actionButtonLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
