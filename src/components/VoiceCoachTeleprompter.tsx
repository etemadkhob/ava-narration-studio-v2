import { useEffect, useRef, useState } from 'react';
import {
  FlipHorizontal2,
  Mic,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { formatTime } from '../utils/audio';
import { convertAudioBlobToWav } from '../utils/videoAudio';
import type {
  UiLanguage,
  VoiceCoachScriptSegment,
} from '../types/narration';

interface VoiceCoachTeleprompterProps {
  isOpen: boolean;
  onClose: () => void;
  uiLang: UiLanguage;
  scriptLang: 'fa' | 'en';
  segments: VoiceCoachScriptSegment[];
  plainFallbackText: string;
  targetWpm: number;
  onRecordingCaptured?: (payload: {
    base64: string;
    mimeType: string;
    previewUrl: string;
    durationSeconds: number;
  }) => void;
}

export function VoiceCoachTeleprompter({
  isOpen,
  onClose,
  uiLang,
  scriptLang,
  segments,
  plainFallbackText,
  targetWpm,
  onRecordingCaptured,
}: VoiceCoachTeleprompterProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rafScrollRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);

  // Voice-activated scroll & recording refs
  const vadStreamRef = useRef<MediaStream | null>(null);
  const vadCtxRef = useRef<AudioContext | null>(null);
  const vadAnalyserRef = useRef<AnalyserNode | null>(null);
  const vadDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const voiceHoldUntilRef = useRef<number>(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceSynced, setVoiceSynced] = useState(true);
  const [micLevel, setMicLevel] = useState(0);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [scrollWpm, setScrollWpm] = useState(targetWpm || 125);
  const [fontSizePx, setFontSizePx] = useState(32);
  const [mirrored, setMirrored] = useState(false);
  const [showPhonetics, setShowPhonetics] = useState(true);

  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  useEffect(() => {
    setScrollWpm(targetWpm || 125);
  }, [targetWpm]);

  const stopMicPipeline = () => {
    if (vadStreamRef.current) {
      vadStreamRef.current.getTracks().forEach((t) => t.stop());
      vadStreamRef.current = null;
    }
    if (vadCtxRef.current) {
      void vadCtxRef.current.close().catch(() => {});
      vadCtxRef.current = null;
    }
    vadAnalyserRef.current = null;
    vadDataRef.current = null;
    setMicLevel(0);
    setIsVoiceActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      cancelAnimationFrame(rafScrollRef.current);
      clearInterval(recordTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      stopMicPipeline();
      setIsPlaying(false);
      setIsRecording(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const ensureMicForVadOrRecord = async (): Promise<MediaStream | null> => {
    if (vadStreamRef.current) return vadStreamRef.current;
    try {
      setMicError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      vadStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      vadCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      vadAnalyserRef.current = analyser;
      vadDataRef.current = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      return stream;
    } catch {
      setMicError(
        uiLang === 'fa'
          ? 'دسترسی میکروفون برای هماهنگ‌سازی صدا یا ضبط فعال نشد.'
          : 'Microphone access unavailable for voice-synced scroll.'
      );
      return null;
    }
  };

  // Start / stop scroll animation loop
  useEffect(() => {
    if (!isOpen || !isPlaying) {
      cancelAnimationFrame(rafScrollRef.current);
      return;
    }

    let cancelled = false;
    const initAndRun = async () => {
      if (voiceSynced) {
        await ensureMicForVadOrRecord();
      }
      lastFrameTimeRef.current = performance.now();

      const step = (now: number) => {
        if (cancelled) return;
        const dtSec = Math.min(0.1, (now - lastFrameTimeRef.current) / 1000);
        lastFrameTimeRef.current = now;

        let shouldAdvance = true;
        if (voiceSynced && vadAnalyserRef.current && vadDataRef.current) {
          vadAnalyserRef.current.getByteTimeDomainData(vadDataRef.current);
          let sumSq = 0;
          const arr = vadDataRef.current;
          for (let i = 0; i < arr.length; i++) {
            const norm = (arr[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / arr.length);
          const scaledLevel = Math.min(1, rms * 6.5);
          setMicLevel(scaledLevel);

          // Voice activity threshold with smooth 420ms hangover so inter-syllable dips stay fluid
          if (rms > 0.022) {
            voiceHoldUntilRef.current = now + 420;
          }
          const active = now <= voiceHoldUntilRef.current;
          setIsVoiceActive(active);
          shouldAdvance = active;
        } else {
          setIsVoiceActive(true);
        }

        const el = scrollerRef.current;
        if (el && shouldAdvance) {
          // Calibrate px/sec proportional to fontSize and scrollWpm
          const pxPerSec = (scrollWpm / 120) * (fontSizePx * 1.45);
          el.scrollTop += pxPerSec * dtSec;
        }

        rafScrollRef.current = requestAnimationFrame(step);
      };

      rafScrollRef.current = requestAnimationFrame(step);
    };

    void initAndRun();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafScrollRef.current);
    };
  }, [isOpen, isPlaying, voiceSynced, scrollWpm, fontSizePx]);

  const toggleRecordingInTeleprompter = async () => {
    if (isRecording) {
      clearInterval(recordTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      setIsRecording(false);
      setIsPlaying(false);
      return;
    }

    const stream = await ensureMicForVadOrRecord();
    if (!stream) return;

    recordChunksRef.current = [];
    setRecordElapsed(0);

    const mimeType =
      ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'].find((m) =>
        MediaRecorder.isTypeSupported(m)
      ) || '';
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordChunksRef.current.push(ev.data);
    };

    recorder.onstop = async () => {
      const rawBlob = new Blob(recordChunksRef.current, {
        type: recorder.mimeType || 'audio/webm',
      });
      try {
        const wav = await convertAudioBlobToWav(rawBlob);
        onRecordingCaptured?.({
          base64: wav.base64,
          mimeType: 'audio/wav',
          previewUrl: wav.url,
          durationSeconds: wav.durationSeconds,
        });
        onClose();
      } catch {
        setMicError(
          uiLang === 'fa'
            ? 'تبدیل صدای ضبط‌شده ناموفق بود.'
            : 'Failed to encode recorded teleprompter audio.'
        );
      }
    };

    recorder.start(200);
    setIsRecording(true);
    setIsPlaying(true);
    recordTimerRef.current = window.setInterval(() => {
      setRecordElapsed((prev) => prev + 1);
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121F15] text-[#FAF3E8] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={uiLang === 'fa' ? 'تله‌پرامپتر هوشمند' : 'Smart Teleprompter'}
    >
      {/* Top Studio Control Bar */}
      <div className="border-b border-[#2C4A31] bg-[#16271A] px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="min-h-[42px] px-4 rounded-xl bg-[#DCA959] hover:brightness-105 text-[#132617] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>
              {isPlaying
                ? uiLang === 'fa'
                  ? 'توقف اسکرول'
                  : 'Pause'
                : uiLang === 'fa'
                  ? 'شروع اسکرول'
                  : 'Start Scroll'}
            </span>
          </button>

          {onRecordingCaptured && (
            <button
              type="button"
              onClick={() => void toggleRecordingInTeleprompter()}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                isRecording
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-[#244329] hover:bg-[#2F5736] text-[#FBDB9D] border border-[#3E6A45]'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-4 h-4" />
                  <span className="font-mono tabular-nums">
                    {uiLang === 'fa' ? 'پایان ضبط' : 'Stop & Analyze'} ({formatTime(recordElapsed)})
                  </span>
                </>
              ) : (
                <>
                  <Radio className="w-4 h-4" />
                  <span>{uiLang === 'fa' ? 'ضبط همزمان روی متن' : 'Record While Reading'}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            aria-pressed={voiceSynced}
            onClick={() => setVoiceSynced((v) => !v)}
            className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              voiceSynced
                ? 'border-[#DCA959] bg-[#DCA959]/15 text-[#FBDB9D]'
                : 'border-[#2C4A31] bg-[#1E3823] text-[#CBD5C9]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>
              {uiLang === 'fa' ? 'اسکرول هماهنگ با صدا' : 'Voice-Activated Scroll'}
            </span>
          </button>

          {voiceSynced && isPlaying && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#1E3823] border border-[#2C4A31]">
              <Volume2
                className={`w-3.5 h-3.5 ${isVoiceActive ? 'text-[#DCA959]' : 'text-[#7B927E]'}`}
              />
              <div className="w-16 h-2 rounded-full bg-[#101C13] overflow-hidden">
                <div
                  className="h-full bg-[#DCA959] transition-all duration-75"
                  style={{ width: `${Math.round(micLevel * 100)}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#CBD5C9]">
                {isVoiceActive
                  ? uiLang === 'fa'
                    ? 'در حال حرکت'
                    : 'Scrolling'
                  : uiLang === 'fa'
                    ? 'مکث تنفس'
                    : 'Waiting'}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="flex items-center gap-2">
            <span className="text-[#CBD5C9]">
              {uiLang === 'fa' ? 'سرعت:' : 'Pace:'}{' '}
              <strong className="font-mono tabular-nums text-[#FBDB9D]">{scrollWpm}</strong>
            </span>
            <input
              type="range"
              min={80}
              max={190}
              step={5}
              value={scrollWpm}
              onChange={(e) => setScrollWpm(Number(e.target.value))}
              className="w-20 accent-[#DCA959]"
            />
          </label>

          <label className="flex items-center gap-2">
            <span className="text-[#CBD5C9]">
              {uiLang === 'fa' ? 'فونت:' : 'Size:'}{' '}
              <strong className="font-mono tabular-nums text-[#FBDB9D]">{fontSizePx}</strong>
            </span>
            <input
              type="range"
              min={22}
              max={52}
              step={2}
              value={fontSizePx}
              onChange={(e) => setFontSizePx(Number(e.target.value))}
              className="w-20 accent-[#DCA959]"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowPhonetics((p) => !p)}
            className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              showPhonetics
                ? 'border-[#DCA959]/60 text-[#FBDB9D]'
                : 'border-[#2C4A31] text-[#CBD5C9]'
            }`}
          >
            {uiLang === 'fa' ? 'اعراب و تلفظ' : 'Phonetics'}
          </button>

          <button
            type="button"
            onClick={() => setMirrored((m) => !m)}
            title={uiLang === 'fa' ? 'حالت آینه‌ای شیشه پرامپتر' : 'Mirror horizontal'}
            className={`min-h-[38px] min-w-[38px] rounded-lg border inline-flex items-center justify-center cursor-pointer ${
              mirrored
                ? 'border-[#DCA959] bg-[#DCA959]/20 text-[#FBDB9D]'
                : 'border-[#2C4A31] text-[#CBD5C9]'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
            }}
            title={uiLang === 'fa' ? 'بازگشت به اول متن' : 'Reset to top'}
            className="min-h-[38px] min-w-[38px] rounded-lg border border-[#2C4A31] text-[#CBD5C9] inline-flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-3 rounded-lg border border-[#2C4A31] bg-[#1E3823] text-[#FAF3E8] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{uiLang === 'fa' ? 'خروج' : 'Exit'}</span>
          </button>
        </div>
      </div>

      {micError && (
        <div className="bg-amber-950/80 border-b border-amber-700 px-4 py-2 text-xs text-amber-200 text-center">
          {micError}
        </div>
      )}

      {/* Center Eye-Line Guide & Scrolling Script */}
      <div className="relative flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[34%] h-14 border-y border-[#DCA959]/35 bg-[#DCA959]/[0.05] z-10"
        />

        <div
          ref={scrollerRef}
          dir={scriptLang === 'fa' ? 'rtl' : 'ltr'}
          className="h-full overflow-y-auto px-6 sm:px-14 lg:px-28 pt-[26vh] pb-[55vh]"
          style={{ transform: mirrored ? 'scaleX(-1)' : undefined }}
        >
          {segments.length > 0 ? (
            <div
              className="max-w-4xl mx-auto leading-[1.95] font-semibold tracking-normal"
              style={{ fontSize: `${fontSizePx}px` }}
            >
              {segments.map((seg) => (
                <span key={seg.id} className="inline">
                  {seg.breathBefore === 'deep' && (
                    <span className="inline-block mx-2 px-2.5 py-0.5 rounded-lg bg-[#2D5A36] border border-[#67B575]/45 text-[#B4F0BE] text-[0.46em] font-extrabold align-middle">
                      {scriptLang === 'fa' ? 'نفس عمیق' : 'DEEP BREATH'}
                    </span>
                  )}
                  {seg.breathBefore === 'short' && (
                    <span className="inline-block mx-1.5 px-2 py-0.5 rounded-lg bg-[#5A441A] border border-[#DCA959]/45 text-[#FBDB9D] text-[0.44em] font-bold align-middle">
                      {scriptLang === 'fa' ? 'نفس کوتاه' : 'BREATH'}
                    </span>
                  )}
                  <span
                    className={
                      seg.stress
                        ? 'text-[#FBDB9D] font-extrabold underline decoration-[#DCA959] decoration-2 underline-offset-8'
                        : 'text-[#FAF3E8]'
                    }
                  >
                    {showPhonetics && seg.vocalizedWord ? seg.vocalizedWord : seg.text}
                  </span>
                  {showPhonetics && seg.phoneticGuide && (
                    <span className="text-[0.45em] font-mono text-[#A6C8AB] mx-1 align-super">
                      ({seg.phoneticGuide})
                    </span>
                  )}{' '}
                </span>
              ))}
            </div>
          ) : (
            <p
              className="max-w-4xl mx-auto leading-[1.95] font-semibold whitespace-pre-wrap"
              style={{ fontSize: `${fontSizePx}px` }}
            >
              {plainFallbackText}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
