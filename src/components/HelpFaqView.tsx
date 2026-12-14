import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { CopyStrings } from '../data/i18n';
import type { UiLanguage } from '../types/narration';

interface HelpFaqViewProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
}

interface TtsStatusPayload {
  configured: boolean;
  keyCount: number;
  provider: string;
  model: string;
}

export function HelpFaqView({ copy, uiLang }: HelpFaqViewProps) {
  const [status, setStatus] = useState<TtsStatusPayload | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusError, setStatusError] = useState(false);

  const checkStatus = async () => {
    setLoadingStatus(true);
    setStatusError(false);
    try {
      const res = await fetch('/api/tts/status');
      if (!res.ok) throw new Error('status error');
      const data = (await res.json()) as TtsStatusPayload;
      setStatus(data);
    } catch {
      setStatusError(true);
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void checkStatus();
  }, []);

  const faqs =
    uiLang === 'fa'
      ? [
          {
            q: 'چگونه متن فارسی و انگلیسی را با هم نریشن کنیم؟',
            a: 'در ویرایشگر متن حالت «جهت خودکار» و تمرکز زبان «خودکار» یا «دوزبانه» را فعال نگه دارید. سیستم هوشمند تلفظ کلمات فارسی و انگلیسی را در یک جمله بدون برش اجرا می‌کند.',
          },
          {
            q: 'چگونه تلفظ یک کلمه خاص را اصلاح کنیم؟',
            a: 'پس از تولید صوت، روی هر کلمه در بخش «متن همگام با پخش صدا» کلیک کنید، اعراب یا نوشتار آوایی دقیق‌تر بنویسید (یا از دکمه پیشنهاد هوش مصنوعی استفاده کنید) و عبارت یا قسمت را بازتولید کنید.',
          },
          {
            q: 'ساخت گوینده سفارشی و استخراج صدا از فیلم چگونه کار می‌کند؟',
            a: 'در بخش «بانک صداها» گزینه «ساخت گوینده سفارشی» را باز کنید یا در بخش «جداکننده صدا از فیلم» فایل ویدیویی را بارگذاری نمایید تا پس از استخراج ترک WAV، لحن آن تحلیل و به فهرست گویندگان اضافه شود.',
          },
          {
            q: 'خروجی صوتی و پروژه‌ها کجا ذخیره می‌شوند؟',
            a: 'فایل‌های صوتی تولیدشده در حافظه ماندگار مرورگر (IndexedDB) و پروژه‌های متنی در «پروژه‌ها» نگهداری می‌شوند و می‌توانید هر زمان فایل WAV یا MP3 استودیویی دانلود کنید.',
          },
        ]
      : [
          {
            q: 'How do I narrate mixed Persian and English scripts?',
            a: 'Keep text direction on Auto and Script Language on Auto or Bilingual. The synthesis engine handles mixed-script sentences smoothly in a single pass.',
          },
          {
            q: 'How can I fix pronunciation of a specific word?',
            a: 'Click any word inside the Master Audio Player synced transcript, adjust its spelling or Persian harakat (or use AI pronunciation suggestion), and regenerate just that clause or part.',
          },
          {
            q: 'How do custom voices and Video-to-Audio work?',
            a: 'Open Custom Voice Builder inside Voice Bank or extract a clean WAV track from any video file in Video to Audio, then analyze its vocal tone into a reusable custom narrator.',
          },
          {
            q: 'Where are generated tracks and saved projects stored?',
            a: 'Audio history is stored in your browser IndexedDB and saved script setups live under Projects; you can export studio WAV or MP3 files anytime.',
          },
        ];

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-5 py-5 border-b studio-border space-y-1">
        <h1 className="text-lg sm:text-xl font-extrabold studio-ink flex items-center gap-2">
          <HelpCircle className="w-5 h-5 studio-accent-text shrink-0" />
          <span>{copy.helpTitle}</span>
        </h1>
        <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
          {copy.helpSubtitle}
        </p>
      </div>

      <div className="p-5 space-y-6">
        {/* Live Server Status Card */}
        <div className="rounded-2xl border studio-border studio-canvas p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold studio-ink-muted">
              {copy.helpServerStatusLabel}
            </div>
            {loadingStatus ? (
              <div className="flex items-center gap-2 text-sm font-bold studio-ink">
                <LoaderCircle className="w-4 h-4 animate-spin studio-accent-text" />
                <span>{uiLang === 'fa' ? 'در حال بررسی اتصال...' : 'Checking connection...'}</span>
              </div>
            ) : statusError || !status?.configured ? (
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--studio-danger)]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{copy.helpNotConfigured}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-sm font-bold studio-ink">
                <CheckCircle2 className="w-4 h-4 text-[#1E3823] dark:text-[#DCA959] shrink-0" />
                <span>{copy.helpConnected}</span>
                <span className="text-xs font-mono studio-ink-subtle">
                  · {status.model} · {status.keyCount}{' '}
                  {uiLang === 'fa' ? 'کلید فعال سرور' : 'active server key(s)'}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void checkStatus()}
            disabled={loadingStatus}
            className="min-h-[42px] px-4 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs sm:text-sm font-bold studio-ink inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />
            <span>{uiLang === 'fa' ? 'بررسی مجدد' : 'Recheck Status'}</span>
          </button>
        </div>

        {/* Bilingual FAQs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((faq) => (
            <article
              key={faq.q}
              className="rounded-2xl border studio-border studio-canvas p-4 space-y-2"
            >
              <h2 className="text-sm font-extrabold studio-ink flex items-start gap-2">
                <Sparkles className="w-4 h-4 studio-accent-text shrink-0 mt-0.5" />
                <span>{faq.q}</span>
              </h2>
              <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">{faq.a}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
