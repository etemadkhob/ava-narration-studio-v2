import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Wind,
  X,
} from 'lucide-react';
import { WARMUP_TONGUE_TWISTERS } from '../data/voiceCoachPresets';
import { formatTime } from '../utils/audio';
import type { UiLanguage } from '../types/narration';

interface VoiceCoachWarmupModalProps {
  isOpen: boolean;
  onClose: () => void;
  uiLang: UiLanguage;
  preferredLang: 'fa' | 'en';
}

const TOTAL_WARMUP_SECONDS = 120;

export function VoiceCoachWarmupModal({
  isOpen,
  onClose,
  uiLang,
  preferredLang,
}: VoiceCoachWarmupModalProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [drillLang, setDrillLang] = useState<'fa' | 'en'>(preferredLang);
  const [drillIdx, setDrillIdx] = useState(0);

  useEffect(() => {
    setDrillLang(preferredLang);
  }, [preferredLang]);

  useEffect(() => {
    if (!isOpen) {
      setIsRunning(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= TOTAL_WARMUP_SECONDS) {
          setIsRunning(false);
          return TOTAL_WARMUP_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const remainingSec = Math.max(0, TOTAL_WARMUP_SECONDS - elapsedSec);

  // Stage breakdown across 120 seconds:
  // 0-50s: Diaphragmatic 4-2-8 breath pacer
  // 50-85s: Jaw release, lip trill & chest resonance hum
  // 85-120s: Crisp tongue-twisters & articulation
  const stage: 1 | 2 | 3 = elapsedSec < 50 ? 1 : elapsedSec < 85 ? 2 : 3;

  // 14-second breath cycle: 0..3 Inhale (4s), 4..5 Hold (2s), 6..13 Slow Sibilant Exhale (8s)
  const breathCycleSec = elapsedSec % 14;
  const breathPhase: 'inhale' | 'hold' | 'exhale' =
    breathCycleSec < 4 ? 'inhale' : breathCycleSec < 6 ? 'hold' : 'exhale';
  const breathPhaseRemaining =
    breathPhase === 'inhale'
      ? 4 - breathCycleSec
      : breathPhase === 'hold'
        ? 6 - breathCycleSec
        : 14 - breathCycleSec;

  const breathScale =
    breathPhase === 'inhale'
      ? 0.72 + ((breathCycleSec + 1) / 4) * 0.28
      : breathPhase === 'hold'
        ? 1
        : 1 - ((breathCycleSec - 5) / 8) * 0.28;

  const langDrills = useMemo(
    () => WARMUP_TONGUE_TWISTERS.filter((d) => d.lang === drillLang),
    [drillLang]
  );
  const activeDrill = langDrills[drillIdx % Math.max(1, langDrills.length)] ?? WARMUP_TONGUE_TWISTERS[0];

  if (!isOpen) return null;

  const jumpToStage = (target: 1 | 2 | 3) => {
    setElapsedSec(target === 1 ? 0 : target === 2 ? 50 : 85);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={uiLang === 'fa' ? 'گرم‌کردن سریع صدا (۲ دقیقه)' : '2-Minute Vocal Warm-Up'}
    >
      <div className="studio-surface border studio-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b studio-border pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Wind className="w-5 h-5 studio-accent-text shrink-0" />
              <h2 className="text-base sm:text-lg font-extrabold studio-ink">
                {uiLang === 'fa'
                  ? 'گرم‌کردن سریع صدا و تنفس (۲ دقیقه پیش از ضبط)'
                  : '2-Minute Pre-Recording Vocal Warm-Up'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm studio-ink-muted">
              {uiLang === 'fa'
                ? 'تمرین سه‌مرحله‌ای تنفس عمیق و کنترل‌شده، رهاسازی فک و شفاف‌سازی مخارج حروف'
                : '3-stage guided controlled breathing, jaw release, and crisp articulation'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={uiLang === 'fa' ? 'بستن پنجره' : 'Close warm-up'}
            className="min-h-[40px] min-w-[40px] rounded-xl border studio-border studio-canvas studio-ink inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Countdown & Stage Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border studio-border studio-canvas p-3.5">
          <div className="flex items-center gap-3">
            <span className="text-2xl sm:text-3xl font-mono font-extrabold tabular-nums studio-accent-text">
              {formatTime(remainingSec)}
            </span>
            <div className="text-xs studio-ink-muted">
              <div>
                {uiLang === 'fa'
                  ? elapsedSec >= TOTAL_WARMUP_SECONDS
                    ? 'گرم‌کردن کامل شد — آماده ضبط!'
                    : `مرحله ${stage} از ۳`
                  : elapsedSec >= TOTAL_WARMUP_SECONDS
                    ? 'Warm-up complete — ready to record!'
                    : `Stage ${stage} of 3`}
              </div>
              <div className="font-mono tabular-nums text-[11px] studio-ink-subtle">
                {Math.round((elapsedSec / TOTAL_WARMUP_SECONDS) * 100)}%
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (elapsedSec >= TOTAL_WARMUP_SECONDS) setElapsedSec(0);
                setIsRunning((v) => !v);
              }}
              className="min-h-[42px] px-4 rounded-xl studio-accent-bg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>
                {isRunning
                  ? uiLang === 'fa'
                    ? 'توقف'
                    : 'Pause'
                  : uiLang === 'fa'
                    ? 'شروع تمرین'
                    : 'Start'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => jumpToStage(stage === 1 ? 2 : stage === 2 ? 3 : 1)}
              className="min-h-[42px] px-3 rounded-xl border studio-border studio-surface text-xs font-semibold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
              <span>{uiLang === 'fa' ? 'مرحله بعد' : 'Next Stage'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setElapsedSec(0);
              }}
              aria-label={uiLang === 'fa' ? 'شروع مجدد' : 'Reset'}
              className="min-h-[42px] min-w-[42px] rounded-xl border studio-border studio-surface studio-ink inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Stage Selector Tabs */}
        <div className="grid grid-cols-3 gap-2">
          {[
            {
              id: 1 as const,
              time: '0:00–0:50',
              labelFa: '۱. تنفس کنترل‌شده ۴-۲-۸',
              labelEn: '1. 4-2-8 Breath Control',
            },
            {
              id: 2 as const,
              time: '0:50–1:25',
              labelFa: '۲. رهاسازی فک و لب',
              labelEn: '2. Jaw & Lip Trills',
            },
            {
              id: 3 as const,
              time: '1:25–2:00',
              labelFa: '۳. چرخش زبان و بیان',
              labelEn: '3. Tongue-Twisters',
            },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => jumpToStage(s.id)}
              className={`min-h-[48px] p-2.5 rounded-xl border text-start transition-colors cursor-pointer ${
                stage === s.id
                  ? 'studio-accent-soft font-bold'
                  : 'studio-border studio-canvas studio-ink-muted'
              }`}
            >
              <div className="text-xs font-bold truncate">
                {uiLang === 'fa' ? s.labelFa : s.labelEn}
              </div>
              <div className="text-[11px] font-mono tabular-nums opacity-80 mt-0.5">{s.time}</div>
            </button>
          ))}
        </div>

        {/* Stage Active Exercise Panel */}
        {stage === 1 && (
          <div className="rounded-2xl border studio-border studio-canvas p-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <div
                className="w-32 h-32 rounded-full border-4 border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] flex flex-col items-center justify-center transition-transform duration-700"
                style={{ transform: `scale(${breathScale})` }}
              >
                <span className="text-2xl font-mono font-extrabold tabular-nums studio-accent-text">
                  {breathPhaseRemaining}s
                </span>
                <span className="text-xs font-bold studio-ink mt-0.5">
                  {breathPhase === 'inhale'
                    ? uiLang === 'fa'
                      ? 'دَم عمیق'
                      : 'Inhale'
                    : breathPhase === 'hold'
                      ? uiLang === 'fa'
                        ? 'حبس آرام'
                        : 'Hold'
                      : uiLang === 'fa'
                        ? 'بازدم «سسس»'
                        : 'Sss Exhale'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs sm:text-sm leading-relaxed studio-ink-muted">
              <h3 className="text-sm sm:text-base font-extrabold studio-ink">
                {uiLang === 'fa'
                  ? 'مدیریت عمیق هوا برای جلوگیری از افت انرژی انتهای جمله'
                  : 'Controlled Breath Pacer (4s In · 2s Hold · 8s Smooth Exhale)'}
              </h3>
              <p>
                {uiLang === 'fa'
                  ? 'شانه‌ها را کاملاً ثابت نگه دارید و دمِ آرام و عمیقی بگیرید. در مرحله بازدم ۸ ثانیه‌ای، هوا را با صدای یکنواخت «سسس» بدون لرزش بیرون بدهید.'
                  : 'Keep your shoulders still during the 4-second deep inhale. Release a steady, even "ssss" hiss over 8 seconds to stabilize vocal air pressure.'}
              </p>
            </div>
          </div>
        )}

        {stage === 2 && (
          <div className="rounded-2xl border studio-border studio-canvas p-5 space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold studio-ink">
              {uiLang === 'fa'
                ? 'گرم‌کردن رزونانس سینه، لرزش لب (Lip Trill) و رهاسازی فک'
                : 'Resonance Hum, Lip Trills & Jaw Tension Release'}
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm studio-ink-muted leading-relaxed list-disc ps-5">
              <li>
                {uiLang === 'fa'
                  ? '۱۵ ثانیه لرزش لب (بْرْرْرْ) با تغییر ملایم ارتفاع صدا از بم به میانه بدون فشار به گلو.'
                  : '15s gentle lip trills ("brrrr") gliding smoothly from your chest register up and back down.'}
              </li>
              <li>
                {uiLang === 'fa'
                  ? '۱۰ ثانیه زمزمه بسته «مممم» تا زمانی که لرزش خفیف را روی لب‌ها و پل بینی احساس کنید.'
                  : '10s easy "mmmm" resonance hum focusing vibration behind the lips and nasal bridge.'}
              </li>
              <li>
                {uiLang === 'fa'
                  ? 'عضلات فک و گونه را با نوک انگشتان ماساژ دهید تا اداکردن مصوت‌های باز (آ، اَ، اُ) شفاف‌تر شود.'
                  : 'Gently relax the jaw hinges so open vowels resonate freely without tightness.'}
              </li>
            </ul>
          </div>
        )}

        {stage === 3 && (
          <div className="rounded-2xl border studio-border studio-canvas p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-extrabold studio-ink">
                {uiLang === 'fa'
                  ? 'تمرین چرخش زبان و وضوح صامت‌ها'
                  : 'Articulation & Tongue-Twister Drills'}
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-xl border studio-border studio-surface">
                {(['fa', 'en'] as const).map((dl) => (
                  <button
                    key={dl}
                    type="button"
                    onClick={() => {
                      setDrillLang(dl);
                      setDrillIdx(0);
                    }}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                      drillLang === dl ? 'studio-accent-bg' : 'studio-ink-muted'
                    }`}
                  >
                    {dl === 'fa' ? 'فارسی' : 'English'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--studio-accent)]/35 studio-surface space-y-2">
              <div className="text-xs font-bold studio-accent-text">
                {uiLang === 'fa' ? activeDrill.focusFa : activeDrill.focusEn}
              </div>
              <p
                dir={activeDrill.lang === 'fa' ? 'rtl' : 'ltr'}
                className="text-base sm:text-lg font-extrabold studio-ink leading-relaxed"
              >
                {activeDrill.text}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs studio-ink-subtle">
                {uiLang === 'fa'
                  ? 'هر جمله را ۳ بار: بار اول شمرده و اغراق‌شده، بار دوم با سرعت عادی و بار سوم با لبخند بخوانید.'
                  : 'Read 3×: once crisp & exaggerated, once at target pace, once with natural warmth.'}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setDrillIdx((i) => (i - 1 + langDrills.length) % langDrills.length)}
                  aria-label={uiLang === 'fa' ? 'تمرین قبلی' : 'Previous drill'}
                  className="min-h-[38px] min-w-[38px] rounded-xl border studio-border studio-surface studio-ink inline-flex items-center justify-center cursor-pointer"
                >
                  {uiLang === 'fa' ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronLeft className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDrillIdx((i) => (i + 1) % langDrills.length)}
                  aria-label={uiLang === 'fa' ? 'تمرین بعدی' : 'Next drill'}
                  className="min-h-[38px] min-w-[38px] rounded-xl border studio-border studio-surface studio-ink inline-flex items-center justify-center cursor-pointer"
                >
                  {uiLang === 'fa' ? (
                    <ChevronLeft className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
