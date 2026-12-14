import { Moon, Sun } from 'lucide-react';
import { STUDIO_THEMES } from '../data/voices';
import type { ThemeId, UiLanguage } from '../types/narration';

interface ThemeSwitcherProps {
  themeId: ThemeId;
  onChangeTheme: (id: ThemeId) => void;
  uiLang: UiLanguage;
}

export function ThemeSwitcher({ themeId, onChangeTheme, uiLang }: ThemeSwitcherProps) {
  const current = STUDIO_THEMES.find((t) => t.id === themeId) ?? STUDIO_THEMES[0];
  const toggleDark = () => {
    onChangeTheme(current.isDark ? 'studio-golden-grid' : 'midnight');
  };

  return (
    <button
      type="button"
      onClick={toggleDark}
      aria-label={uiLang === 'fa' ? 'تغییر حالت روشن یا تاریک' : 'Toggle light or dark theme'}
      title={uiLang === 'fa' ? current.nameFa : current.nameEn}
      className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] studio-ink inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
    >
      {current.isDark ? (
        <Sun className="w-4 h-4 text-[#DCA959]" />
      ) : (
        <Moon className="w-4 h-4 text-[#1E3823]" />
      )}
    </button>
  );
}
