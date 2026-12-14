import { Compass, Settings } from 'lucide-react';
import type { CopyStrings } from '../data/i18n';
import type { StudioTab, UiComplexity, UiLanguage } from '../types/narration';

interface StudioDashboardHeaderProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  complexity: UiComplexity;
  activeTab: StudioTab;
  onOpenSettings: () => void;
  onOpenDocumentaryWizard: () => void;
}

export function StudioDashboardHeader({
  copy,
  uiLang,
  complexity,
  activeTab,
  onOpenSettings,
  onOpenDocumentaryWizard,
}: StudioDashboardHeaderProps) {
  if (activeTab !== 'studio') return null;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 pb-1 ${
        complexity === 'beginner' ? 'max-w-4xl mx-auto w-full' : ''
      }`}
    >
      <div className="min-w-0 space-y-0.5">
        <h1 className="text-lg sm:text-2xl font-extrabold studio-ink tracking-tight">
          {copy.heroTitle}
        </h1>
        <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
          {copy.studioCleanSubtitle}
          <span className="mx-2 opacity-50" aria-hidden="true">·</span>
          <span className="font-semibold studio-ink">
            {complexity === 'beginner' ? copy.complexityBeginner : copy.complexityAdvanced}
          </span>
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {complexity === 'beginner' && (
          <button
            type="button"
            onClick={onOpenDocumentaryWizard}
            className="min-h-[42px] px-3.5 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs font-semibold studio-ink inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-4 h-4 studio-accent-text shrink-0" />
            <span>{copy.dashDocWizardTitle}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[42px] px-3.5 rounded-xl border studio-border studio-surface hover:border-[var(--studio-accent)] text-xs font-semibold studio-ink inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          title={uiLang === 'fa' ? 'زبان، تم، اندازه متن و حالت میز کار' : 'Language, theme, text size & workspace mode'}
        >
          <Settings className="w-4 h-4 studio-accent-text shrink-0" />
          <span>{copy.navSettings}</span>
        </button>
      </div>
    </div>
  );
}
