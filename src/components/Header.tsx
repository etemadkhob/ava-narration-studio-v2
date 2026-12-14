import { useState } from 'react';
import {
  BarChart3,
  Clapperboard,
  Film,
  FolderKanban,
  Globe,
  HelpCircle,
  History,
  Menu,
  Mic,
  Settings,
  Star,
  Users,
  X,
} from 'lucide-react';
import { ThemeSwitcher } from './ThemeSwitcher';
import type { CopyStrings } from '../data/i18n';
import type { StudioTab, ThemeId, UiLanguage } from '../types/narration';

interface HeaderProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  onChangeUiLang: (lang: UiLanguage) => void;
  themeId: ThemeId;
  onChangeTheme: (id: ThemeId) => void;
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  onOpenSettings: () => void;
}

export function Header({
  copy,
  uiLang,
  onChangeUiLang,
  themeId,
  onChangeTheme,
  activeTab,
  onSelectTab,
  onOpenSettings,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const quickNav: Array<{ id: StudioTab; label: string; icon: typeof Mic }> = [
    { id: 'studio', label: copy.navStudio, icon: Mic },
    { id: 'projects', label: copy.navProjects, icon: FolderKanban },
    { id: 'voices', label: copy.navVoices, icon: Users },
    { id: 'favorites', label: copy.navFavorites, icon: Star },
    { id: 'visuals', label: copy.navVisuals, icon: Clapperboard },
    { id: 'extractor', label: copy.navVideoAudio, icon: Film },
    { id: 'history', label: copy.navHistory, icon: History },
    { id: 'reports', label: copy.navReports, icon: BarChart3 },
    { id: 'help', label: copy.navHelp, icon: HelpCircle },
  ];

  const topTabs: Array<{ id: StudioTab; label: string; icon: typeof Mic }> = [
    { id: 'studio', label: copy.navStudio, icon: Mic },
    { id: 'history', label: copy.navHistory, icon: History },
    { id: 'help', label: copy.navHelp, icon: HelpCircle },
  ];

  return (
    <header className="sticky top-0 z-40 border-b studio-border bg-[var(--studio-surface)]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-3">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectTab('studio')}
          className="flex items-center gap-2.5 text-start cursor-pointer min-w-0"
        >
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1E3823] to-[#2F5536] border border-[#DCA959]/50 flex items-center justify-center shrink-0 shadow-xs">
            <Mic className="w-5 h-5 text-[#FBDB9D]" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm sm:text-base font-extrabold studio-ink truncate">
              {copy.appName}
            </span>
            <span className="block text-[11px] studio-ink-subtle truncate">
              {copy.appTagline}
            </span>
          </span>
        </button>

        {/* Center Compact Pill-less Nav Links */}
        <nav
          aria-label={uiLang === 'fa' ? 'دسترسی سریع بالا' : 'Top navigation'}
          className="hidden md:flex items-center gap-1 p-1 rounded-xl border studio-border studio-canvas"
        >
          {topTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'studio-accent-bg'
                    : 'studio-ink-muted hover:text-[var(--studio-ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[38px] px-3.5 rounded-lg text-xs font-bold studio-ink-muted hover:text-[var(--studio-ink)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{copy.navSettings}</span>
          </button>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChangeUiLang(uiLang === 'fa' ? 'en' : 'fa')}
            className="min-h-[40px] px-3 rounded-xl border studio-border studio-surface-muted hover:border-[var(--studio-accent)] text-xs font-bold studio-ink inline-flex items-center gap-1.5 cursor-pointer"
            title={uiLang === 'fa' ? 'Switch to English' : 'تغییر به فارسی'}
          >
            <Globe className="w-4 h-4 studio-accent-text shrink-0" />
            <span>{uiLang === 'fa' ? 'EN' : 'فارسی'}</span>
          </button>

          <ThemeSwitcher
            themeId={themeId}
            onChangeTheme={onChangeTheme}
            uiLang={uiLang}
          />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={uiLang === 'fa' ? 'منوی استودیو' : 'Studio menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl border studio-border studio-surface-muted studio-ink inline-flex items-center justify-center cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t studio-border studio-surface px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {quickNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'studio-accent-bg border-transparent'
                    : 'studio-border studio-canvas studio-ink'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenSettings();
            }}
            className="min-h-[42px] px-3 rounded-xl border studio-border studio-canvas studio-ink text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className="truncate">{copy.navSettings}</span>
          </button>
        </div>
      )}
    </header>
  );
}
