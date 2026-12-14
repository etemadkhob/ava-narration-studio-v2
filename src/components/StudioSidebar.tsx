import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  FolderKanban,
  HelpCircle,
  History,
  Mic,
  Settings,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import type { CopyStrings } from '../data/i18n';
import type { StudioTab, UiLanguage } from '../types/narration';

interface StudioSidebarProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  onOpenSettings: () => void;
  onQuickDocWizard: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  counts: {
    projects: number;
    favorites: number;
    history: number;
  };
}

export function StudioSidebar({
  copy,
  uiLang,
  activeTab,
  onSelectTab,
  onOpenSettings,
  onQuickDocWizard,
  collapsed,
  onToggleCollapse,
  counts,
}: StudioSidebarProps) {
  const navItems: Array<{
    id: StudioTab;
    label: string;
    icon: typeof Mic;
    count?: number;
  }> = [
    { id: 'studio', label: copy.navStudio, icon: Mic },
    { id: 'projects', label: copy.navProjects, icon: FolderKanban, count: counts.projects },
    { id: 'voices', label: copy.navVoices, icon: Users },
    { id: 'favorites', label: copy.navFavorites, icon: Star, count: counts.favorites },
    { id: 'visuals', label: copy.navVisuals, icon: Clapperboard },
    { id: 'extractor', label: copy.navVideoAudio, icon: Film },
    { id: 'history', label: copy.navHistory, icon: History, count: counts.history },
    { id: 'reports', label: copy.navReports, icon: BarChart3 },
    { id: 'help', label: copy.navHelp, icon: HelpCircle },
  ];

  // Right-aligned in RTL (fa) and Left-aligned in LTR (en) via natural flex start order
  return (
    <aside
      aria-label={uiLang === 'fa' ? 'نوار ناوبری استودیو' : 'Studio navigation sidebar'}
      className={`hidden lg:flex flex-col shrink-0 gap-3.5 sticky top-20 self-start transition-[width] duration-200 lg:order-first ${
        collapsed ? 'w-[78px]' : 'w-[258px]'
      }`}
    >
      {/* Top Deep Forest Green Showcase Emblem Card (matching reference sidebar header) */}
      <div
        className="rounded-2xl overflow-hidden border border-[#2C4A31] shadow-md relative"
        style={{
          background:
            'linear-gradient(160deg, #132617 0%, #1E3823 55%, #2D4F32 100%)',
        }}
      >
        <div className="p-3 flex items-center justify-between gap-2 relative z-10">
          {!collapsed && (
            <button
              type="button"
              onClick={() => onSelectTab('studio')}
              className="text-start flex-1 min-w-0 cursor-pointer group"
            >
              <div className="flex items-center justify-center mb-2">
                <svg viewBox="0 0 180 86" className="w-full h-20" aria-hidden="true">
                  <defs>
                    <linearGradient id="sidebarMicGold" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FBDB9D" />
                      <stop offset="100%" stopColor="#DCA959" />
                    </linearGradient>
                  </defs>
                  {/* Warm golden soundwave bars */}
                  {[16, 24, 32, 40, 48, 132, 140, 148, 156, 164].map((x, idx) => {
                    const heights = [18, 30, 44, 28, 16, 20, 34, 46, 28, 16];
                    const h = heights[idx];
                    return (
                      <rect
                        key={x}
                        x={x}
                        y={43 - h / 2}
                        width="3.5"
                        height={h}
                        rx="1.75"
                        fill="#DCA959"
                        fillOpacity="0.65"
                      />
                    );
                  })}
                  {/* Vintage studio microphone */}
                  <rect x="75" y="14" width="30" height="44" rx="15" fill="url(#sidebarMicGold)" />
                  <line x1="81" y1="26" x2="99" y2="26" stroke="#1E3823" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="81" y1="34" x2="99" y2="34" stroke="#1E3823" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="81" y1="42" x2="99" y2="42" stroke="#1E3823" strokeWidth="2.2" strokeLinecap="round" />
                  <path
                    d="M66,44 C66,60 76,68 90,68 C104,68 114,60 114,44"
                    fill="none"
                    stroke="#FBF7F3"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <line x1="90" y1="68" x2="90" y2="79" stroke="#FBF7F3" strokeWidth="3" strokeLinecap="round" />
                  <line x1="75" y1="79" x2="105" y2="79" stroke="#DCA959" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
              </div>
              <div className="text-center space-y-0.5 px-1">
                <div className="text-sm font-extrabold text-[#FBDB9D]">
                  {uiLang === 'fa' ? 'استودیو حرفه‌ای' : 'Pro Studio'}
                </div>
                <div className="text-[11px] font-medium text-[#FBF7F3]/85 leading-snug">
                  {uiLang === 'fa'
                    ? 'تبدیل متن به نریشن دوزبانه و حرفه‌ای'
                    : 'Bilingual Voice & Narration Suite'}
                </div>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={
              collapsed
                ? uiLang === 'fa'
                  ? 'باز کردن منوی کناری'
                  : 'Expand sidebar'
                : uiLang === 'fa'
                  ? 'جمع کردن منوی کناری'
                  : 'Collapse sidebar'
            }
            className={`min-h-[36px] min-w-[36px] rounded-xl bg-white/10 hover:bg-white/20 text-[#FBDB9D] inline-flex items-center justify-center cursor-pointer shrink-0 ${
              collapsed ? 'mx-auto' : 'self-start'
            }`}
          >
            {uiLang === 'fa' ? (
              collapsed ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )
            ) : collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Warm Cream Navigation Menu Card */}
      <nav
        className="studio-sidebar rounded-2xl shadow-[var(--studio-card-shadow)] p-2 space-y-1"
        aria-label={uiLang === 'fa' ? 'بخش‌های استودیو' : 'Studio sections'}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={`w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between gap-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? 'text-[#FBF7F3] font-bold shadow-sm'
                  : 'studio-ink hover:bg-[var(--studio-surface-muted)]'
              }`}
              style={
                active
                  ? {
                      background:
                        'linear-gradient(90deg, #4E6D44 0%, #1E3823 100%)',
                    }
                  : undefined
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#FBDB9D]' : 'text-[#52554B] dark:text-[#DCA959]'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.count !== undefined && item.count > 0 && (
                <span
                  className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                    active
                      ? 'bg-white/15 text-[#FBDB9D]'
                      : 'bg-[var(--studio-surface-muted)] studio-ink-muted'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-1 mt-1 border-t studio-border-subtle">
          <button
            type="button"
            onClick={onOpenSettings}
            title={collapsed ? copy.navSettings : undefined}
            className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold studio-ink hover:bg-[var(--studio-surface-muted)] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 shrink-0 text-[#52554B] dark:text-[#DCA959]" />
            {!collapsed && <span className="truncate">{copy.navSettings}</span>}
          </button>
        </div>
      </nav>

      {/* Bottom Forest Green & Gold Quick Production Card (real documentary wizard launch) */}
      {!collapsed && (
        <div
          className="rounded-2xl p-3.5 border border-[#2C4A31] shadow-md space-y-2.5 text-center"
          style={{
            background:
              'linear-gradient(155deg, #1E3823 0%, #2D4A30 55%, #5C4621 100%)',
          }}
        >
          <div className="text-xs font-extrabold text-[#FBDB9D] leading-snug">
            {uiLang === 'fa'
              ? 'سناریو و مستند خودکار بسازید'
              : 'Build Multi-Scene Documentaries'}
          </div>
          <p className="text-[11px] text-[#FBF7F3]/80 leading-relaxed">
            {uiLang === 'fa'
              ? 'تولید سناریو، زمان‌بندی دقیق و ویدیوی مستند همگام با صدا'
              : 'Create grounded scripts, synced timelines & documentary video'}
          </p>
          <button
            type="button"
            onClick={onQuickDocWizard}
            className="w-full min-h-[40px] px-3 rounded-xl bg-gradient-to-r from-[#DCA959] to-[#FBDB9D] hover:brightness-105 text-[#1E3823] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{uiLang === 'fa' ? 'شروع مستندساز هوشمند' : 'Open Doc Wizard'}</span>
          </button>
        </div>
      )}
    </aside>
  );
}
