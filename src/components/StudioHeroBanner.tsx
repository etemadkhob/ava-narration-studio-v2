import { Compass, Headphones, Mic, Settings, ShieldCheck, Zap } from 'lucide-react';
import type { CopyStrings } from '../data/i18n';
import type { StudioTab, UiComplexity, UiLanguage } from '../types/narration';

interface StudioHeroBannerProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  complexity: UiComplexity;
  activeTab: StudioTab;
  onOpenSettings: () => void;
  onOpenDocumentaryWizard: () => void;
}

export function StudioHeroBanner({
  copy,
  uiLang,
  complexity,
  activeTab,
  onOpenSettings,
  onOpenDocumentaryWizard,
}: StudioHeroBannerProps) {
  if (activeTab !== 'studio') return null;

  return (
    <section
      aria-label={copy.heroTitle}
      className="relative overflow-hidden rounded-[1.5rem] border studio-border shadow-[var(--studio-card-shadow)]"
      style={{
        background:
          'linear-gradient(125deg, rgba(135, 151, 118, 0.24) 0%, var(--studio-surface) 38%, rgba(251, 219, 157, 0.48) 78%, rgba(220, 169, 89, 0.34) 100%)',
      }}
    >
      {/* Flowing Golden & Sage Acoustic Soundwaves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
      >
        <path
          d="M-40,195 C170,130 370,235 620,165 C840,105 1030,205 1240,135 L1240,250 L-40,250 Z"
          fill="#FBDB9D"
          fillOpacity="0.35"
        />
        <path
          d="M-40,215 C220,175 430,135 710,205 C940,250 1100,160 1240,195 L1240,250 L-40,250 Z"
          fill="#879776"
          fillOpacity="0.22"
        />
        <path
          d="M30,72 Q220,24 440,68 T860,56 T1180,74"
          fill="none"
          stroke="#DCA959"
          strokeWidth="2.2"
          strokeOpacity="0.55"
        />
      </svg>

      <div className="relative z-10 px-5 py-5 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-3 min-w-0 max-w-3xl">
          <h1 className="text-xl sm:text-2xl lg:text-[1.9rem] font-extrabold studio-ink leading-tight">
            {uiLang === 'fa' ? (
              <>
                استودیو تبدیل متن به نریشن{' '}
                <span className="text-[#1E3823] dark:text-[#FBDB9D]">دوزبانه</span>
              </>
            ) : (
              copy.heroTitle
            )}
          </h1>

          <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
            {copy.heroSubtitle}
          </p>

          {/* 3 Highlight Benefit Tiles matching reference layout */}
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <div className="px-3.5 py-2 rounded-xl bg-[var(--studio-surface)]/95 border studio-border text-xs font-bold studio-ink inline-flex items-center gap-2 shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-[#DCA959] shrink-0" />
              <span>{copy.heroFeatureVoices}</span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-[var(--studio-surface)]/95 border studio-border text-xs font-bold studio-ink inline-flex items-center gap-2 shadow-2xs">
              <Headphones className="w-4 h-4 text-[#1E3823] dark:text-[#DCA959] shrink-0" />
              <span>{copy.heroFeatureDialogue}</span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-[var(--studio-surface)]/95 border studio-border text-xs font-bold studio-ink inline-flex items-center gap-2 shadow-2xs">
              <Zap className="w-4 h-4 text-[#DCA959] shrink-0" />
              <span>{copy.heroFeatureExport}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenDocumentaryWizard}
              className="min-h-[40px] px-4 rounded-xl bg-[#1E3823] hover:bg-[#28492F] text-[#FBF7F3] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#DCA959] shrink-0" />
              <span>{copy.dashDocWizardTitle}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[40px] px-3.5 rounded-xl border studio-border bg-[var(--studio-surface)]/90 hover:border-[var(--studio-accent)] text-xs sm:text-sm font-semibold studio-ink inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 studio-accent-text shrink-0" />
              <span>{copy.navSettings}</span>
              <span className="opacity-45" aria-hidden="true">·</span>
              <span className="text-xs studio-ink-muted">
                {complexity === 'beginner'
                  ? uiLang === 'fa'
                    ? 'ساده'
                    : 'Simple'
                  : uiLang === 'fa'
                    ? 'حرفه‌ای'
                    : 'Pro'}
              </span>
            </button>
          </div>
        </div>

        {/* Studio Headphones, Condenser Mic & Equalizer Artwork */}
        <div
          aria-hidden="true"
          className="hidden md:flex items-center justify-center shrink-0"
        >
          <div className="w-56 h-36 rounded-2xl bg-gradient-to-br from-[#1E3823] via-[#27462C] to-[#523F1E] border border-[#DCA959]/45 shadow-lg relative overflow-hidden flex items-center justify-center">
            <svg viewBox="0 0 220 140" className="w-full h-full">
              <defs>
                <linearGradient id="avaHeroGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FBDB9D" />
                  <stop offset="100%" stopColor="#DCA959" />
                </linearGradient>
              </defs>
              {/* Acoustic wave */}
              <path
                d="M8,96 Q54,58 106,92 T212,78"
                fill="none"
                stroke="#879776"
                strokeWidth="2.5"
                strokeOpacity="0.6"
              />
              {/* Equalizer bars */}
              {[18, 27, 36, 45, 54, 63].map((x, idx) => {
                const hs = [18, 34, 48, 28, 40, 22];
                const h = hs[idx];
                return (
                  <rect
                    key={x}
                    x={x}
                    y={72 - h / 2}
                    width="4.5"
                    height={h}
                    rx="2.25"
                    fill={idx % 2 === 0 ? '#DCA959' : '#FBDB9D'}
                  />
                );
              })}
              {/* Studio Headphones */}
              <path
                d="M90,74 C90,42 136,42 136,74"
                fill="none"
                stroke="url(#avaHeroGold)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <rect x="82" y="69" width="13" height="28" rx="6.5" fill="#122115" stroke="#DCA959" strokeWidth="2.5" />
              <rect x="131" y="69" width="13" height="28" rx="6.5" fill="#122115" stroke="#DCA959" strokeWidth="2.5" />
              {/* Vintage Condenser Mic */}
              <rect x="163" y="26" width="28" height="46" rx="14" fill="url(#avaHeroGold)" />
              <line x1="169" y1="38" x2="185" y2="38" stroke="#1E3823" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="169" y1="47" x2="185" y2="47" stroke="#1E3823" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="169" y1="56" x2="185" y2="56" stroke="#1E3823" strokeWidth="2.2" strokeLinecap="round" />
              <path
                d="M154,54 C154,72 164,82 177,82 C190,82 200,72 200,54"
                fill="none"
                stroke="#FBF7F3"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line x1="177" y1="82" x2="177" y2="104" stroke="#FBF7F3" strokeWidth="3" strokeLinecap="round" />
              <line x1="161" y1="104" x2="193" y2="104" stroke="#DCA959" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <div className="sr-only">
              <Mic />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
