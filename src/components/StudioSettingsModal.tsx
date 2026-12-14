import { useEffect } from 'react';
import {
  Check,
  Globe,
  Layers,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import { PACE_DIRECTIVES, STUDIO_THEMES } from '../data/voices';
import type { CopyStrings } from '../data/i18n';
import type {
  FontScale,
  LanguageHint,
  PaceId,
  TextDirectionMode,
  ThemeId,
  UiComplexity,
  UiLanguage,
} from '../types/narration';

interface StudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  copy: CopyStrings;
  uiLang: UiLanguage;
  onChangeUiLang: (lang: UiLanguage) => void;
  themeId: ThemeId;
  onChangeTheme: (id: ThemeId) => void;
  fontScale: FontScale;
  onChangeFontScale: (scale: FontScale) => void;
  complexity: UiComplexity;
  onChangeComplexity: (mode: UiComplexity) => void;
  direction: TextDirectionMode;
  onChangeDirection: (dir: TextDirectionMode) => void;
  pace: PaceId;
  onChangePace: (pace: PaceId) => void;
  languageHint: LanguageHint;
  onChangeLanguageHint: (hint: LanguageHint) => void;
  autoPlayNext: boolean;
  onChangeAutoPlayNext: (val: boolean) => void;
  onResetDefaults: () => void;
}

export function StudioSettingsModal({
  isOpen,
  onClose,
  copy,
  uiLang,
  onChangeUiLang,
  themeId,
  onChangeTheme,
  fontScale,
  onChangeFontScale,
  complexity,
  onChangeComplexity,
  direction,
  onChangeDirection,
  pace,
  onChangePace,
  languageHint,
  onChangeLanguageHint,
  autoPlayNext,
  onChangeAutoPlayNext,
  onResetDefaults,
}: StudioSettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const fontOptions: Array<{ id: FontScale; label: string; sample: string }> = [
    { id: 'standard', label: copy.fontSizeStandard, sample: 'A' },
    { id: 'large', label: copy.fontSizeLarge, sample: 'A+' },
    { id: 'xlarge', label: copy.fontSizeXLarge, sample: 'A++' },
  ];

  const dirOptions: Array<{ id: TextDirectionMode; label: string }> = [
    { id: 'auto', label: copy.dirAuto },
    { id: 'rtl', label: copy.dirRtl },
    { id: 'ltr', label: copy.dirLtr },
  ];

  const langHintOptions: Array<{ id: LanguageHint; label: string }> = [
    { id: 'auto', label: copy.hintAuto },
    { id: 'fa', label: copy.hintFa },
    { id: 'en', label: copy.hintEn },
  ];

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
        aria-labelledby="studio-settings-title"
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border studio-border studio-surface shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b studio-border-subtle flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1">
            <h2
              id="studio-settings-title"
              className="text-lg sm:text-xl font-extrabold studio-ink flex items-center gap-2"
            >
              <SlidersHorizontal className="w-5 h-5 studio-accent-text shrink-0" />
              <span>{copy.settingsTitle}</span>
            </h2>
            <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
              {copy.settingsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.settingsDoneBtn}
            className="min-w-[44px] min-h-[44px] rounded-xl border studio-border studio-surface-muted studio-ink hover:border-[var(--studio-accent)] inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Section 1: Appearance & Readability */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold studio-ink flex items-center gap-2 pb-2 border-b studio-border-subtle">
              <Palette className="w-4 h-4 studio-accent-text shrink-0" />
              <span>{copy.settingsSectionAppearance}</span>
            </h3>

            {/* UI Language + Font Size Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold studio-ink-muted flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>{copy.settingsUiLanguageLabel}</span>
                </label>
                <div
                  role="group"
                  aria-label={copy.settingsUiLanguageLabel}
                  className="grid grid-cols-2 p-1 rounded-xl border studio-border studio-surface-muted"
                >
                  <button
                    type="button"
                    aria-pressed={uiLang === 'fa'}
                    onClick={() => onChangeUiLang('fa')}
                    className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      uiLang === 'fa'
                        ? 'studio-accent-bg shadow-xs'
                        : 'studio-ink-muted hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    فارسی
                  </button>
                  <button
                    type="button"
                    aria-pressed={uiLang === 'en'}
                    onClick={() => onChangeUiLang('en')}
                    className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      uiLang === 'en'
                        ? 'studio-accent-bg shadow-xs'
                        : 'studio-ink-muted hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold studio-ink-muted flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 shrink-0" />
                  <span>{copy.fontSizeLabel}</span>
                </label>
                <div
                  role="group"
                  aria-label={copy.fontSizeLabel}
                  className="grid grid-cols-3 p-1 rounded-xl border studio-border studio-surface-muted"
                >
                  {fontOptions.map((opt) => {
                    const active = fontScale === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeFontScale(opt.id)}
                        className={`min-h-[44px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                          active
                            ? 'studio-accent-bg shadow-xs'
                            : 'studio-ink-muted hover:text-[var(--studio-ink)]'
                        }`}
                      >
                        <span className="tabular-nums opacity-80">{opt.sample}</span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Theme Grid */}
            <div className="space-y-2">
              <div className="text-xs font-bold studio-ink-muted">{copy.themeLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {STUDIO_THEMES.map((theme) => {
                  const isSelected = theme.id === themeId;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onChangeTheme(theme.id)}
                      className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-start flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'studio-accent-soft border-[var(--studio-accent)] font-bold'
                          : 'studio-canvas studio-border studio-ink hover:border-[var(--studio-accent)]/60'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex items-center shrink-0" aria-hidden="true">
                          <span
                            className="w-5 h-5 rounded-full border border-black/20"
                            style={{ backgroundColor: theme.canvasSwatch }}
                          />
                          <span
                            className="w-5 h-5 rounded-full -ms-2 border border-black/20"
                            style={{ backgroundColor: theme.accentSwatch }}
                          />
                        </span>
                        <span className="text-xs sm:text-sm truncate">
                          {uiLang === 'fa' ? theme.nameFa : theme.nameEn}
                        </span>
                      </span>
                      {isSelected && (
                        <Check className="w-4 h-4 studio-accent-text shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Section 2: Workspace & Editor */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold studio-ink flex items-center gap-2 pb-2 border-b studio-border-subtle">
              <Layers className="w-4 h-4 studio-accent-text shrink-0" />
              <span>{copy.settingsSectionWorkspace}</span>
            </h3>

            <div className="space-y-2">
              <div className="text-xs font-bold studio-ink-muted">
                {copy.complexityModeLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={complexity === 'beginner'}
                  onClick={() => onChangeComplexity('beginner')}
                  className={`p-3.5 rounded-xl border text-start space-y-1 transition-colors cursor-pointer ${
                    complexity === 'beginner'
                      ? 'studio-accent-soft border-[var(--studio-accent)]'
                      : 'studio-canvas studio-border studio-ink hover:border-[var(--studio-accent)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 studio-accent-text shrink-0" />
                      <span>{copy.complexityBeginner}</span>
                    </span>
                    {complexity === 'beginner' && (
                      <Check className="w-4 h-4 studio-accent-text shrink-0" />
                    )}
                  </div>
                  <p className="text-xs studio-ink-muted leading-relaxed">
                    {copy.complexityBeginnerHint}
                  </p>
                </button>

                <button
                  type="button"
                  aria-pressed={complexity === 'advanced'}
                  onClick={() => onChangeComplexity('advanced')}
                  className={`p-3.5 rounded-xl border text-start space-y-1 transition-colors cursor-pointer ${
                    complexity === 'advanced'
                      ? 'studio-accent-soft border-[var(--studio-accent)]'
                      : 'studio-canvas studio-border studio-ink hover:border-[var(--studio-accent)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <SlidersHorizontal className="w-4 h-4 studio-accent-text shrink-0" />
                      <span>{copy.complexityAdvanced}</span>
                    </span>
                    {complexity === 'advanced' && (
                      <Check className="w-4 h-4 studio-accent-text shrink-0" />
                    )}
                  </div>
                  <p className="text-xs studio-ink-muted leading-relaxed">
                    {copy.complexityAdvancedHint}
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold studio-ink-muted">
                {copy.settingsDirectionLabel}
              </div>
              <div
                role="group"
                aria-label={copy.settingsDirectionLabel}
                className="grid grid-cols-3 p-1 rounded-xl border studio-border studio-surface-muted"
              >
                {dirOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={direction === opt.id}
                    onClick={() => onChangeDirection(opt.id)}
                    className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      direction === opt.id
                        ? 'studio-accent-bg shadow-xs'
                        : 'studio-ink-muted hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Section 3: Audio & Playback */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold studio-ink flex items-center gap-2 pb-2 border-b studio-border-subtle">
              <Volume2 className="w-4 h-4 studio-accent-text shrink-0" />
              <span>{copy.settingsSectionAudio}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-bold studio-ink-muted">{copy.paceLabel}</div>
                <div
                  role="group"
                  aria-label={copy.paceLabel}
                  className="grid grid-cols-3 p-1 rounded-xl border studio-border studio-surface-muted"
                >
                  {(Object.keys(PACE_DIRECTIVES) as PaceId[]).map((pid) => {
                    const p = PACE_DIRECTIVES[pid];
                    return (
                      <button
                        key={pid}
                        type="button"
                        aria-pressed={pace === pid}
                        onClick={() => onChangePace(pid)}
                        className={`min-h-[44px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          pace === pid
                            ? 'studio-accent-bg shadow-xs'
                            : 'studio-ink-muted hover:text-[var(--studio-ink)]'
                        }`}
                      >
                        {uiLang === 'fa' ? p.labelFa : p.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold studio-ink-muted">
                  {copy.scriptLangHintLabel}
                </div>
                <div
                  role="group"
                  aria-label={copy.scriptLangHintLabel}
                  className="grid grid-cols-3 p-1 rounded-xl border studio-border studio-surface-muted"
                >
                  {langHintOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={languageHint === opt.id}
                      onClick={() => onChangeLanguageHint(opt.id)}
                      className={`min-h-[44px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        languageHint === opt.id
                          ? 'studio-accent-bg shadow-xs'
                          : 'studio-ink-muted hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl border studio-border studio-canvas cursor-pointer">
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs sm:text-sm font-bold studio-ink">
                  {copy.settingsAutoPlayLabel}
                </div>
                <div className="text-xs studio-ink-muted leading-relaxed">
                  {copy.settingsAutoPlayDesc}
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoPlayNext}
                onChange={(e) => onChangeAutoPlayNext(e.target.checked)}
                className="w-5 h-5 accent-[var(--studio-accent)] shrink-0 cursor-pointer"
              />
            </label>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t studio-border-subtle studio-surface-muted flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            className="min-h-[44px] px-3.5 rounded-xl border studio-border studio-surface text-xs sm:text-sm font-semibold studio-ink-muted hover:text-[var(--studio-ink)] inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{copy.settingsResetBtn}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl studio-accent-bg text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{copy.settingsDoneBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
