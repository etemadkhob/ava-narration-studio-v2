import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  FolderKanban,
  FolderOpen,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { VOICE_PROFILES } from '../data/voices';
import type { CopyStrings } from '../data/i18n';
import type { SavedProjectItem, UiLanguage, VoiceProfile } from '../types/narration';

interface ProjectsViewProps {
  copy: CopyStrings;
  uiLang: UiLanguage;
  projects: SavedProjectItem[];
  customVoices: VoiceProfile[];
  onSaveCurrentStudio: (customTitle?: string) => void;
  onLoadProject: (project: SavedProjectItem) => void;
  onRenameProject: (projectId: string, newTitle: string) => void;
  onDeleteProject: (projectId: string) => void;
}

export function ProjectsView({
  copy,
  uiLang,
  projects,
  customVoices,
  onSaveCurrentStudio,
  onLoadProject,
  onRenameProject,
  onDeleteProject,
}: ProjectsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const allVoices = useMemo(
    () => [...customVoices, ...VOICE_PROFILES],
    [customVoices]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const dialogueText = p.dialogueTurns.map((t) => t.text).join(' ');
      return (
        p.title.toLowerCase().includes(q) ||
        p.scriptText.toLowerCase().includes(q) ||
        dialogueText.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery]);

  const formatDate = (ts: number) => {
    try {
      return new Intl.DateTimeFormat(uiLang === 'fa' ? 'fa-IR' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  return (
    <section className="studio-card overflow-hidden">
      <div className="px-5 py-5 border-b studio-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-lg sm:text-xl font-extrabold studio-ink flex items-center gap-2">
            <FolderKanban className="w-5 h-5 studio-accent-text shrink-0" />
            <span>{copy.projectsTitle}</span>
          </h1>
          <p className="text-xs sm:text-sm studio-ink-muted leading-relaxed">
            {copy.projectsSubtitle}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            dir="auto"
            value={newProjectTitle}
            onChange={(e) => setNewProjectTitle(e.target.value)}
            placeholder={
              uiLang === 'fa' ? 'عنوان دلخواه پروژه (اختیاری)...' : 'Optional project name...'
            }
            className="min-h-[44px] px-3.5 rounded-xl border studio-border studio-canvas text-xs sm:text-sm studio-ink sm:w-56"
          />
          <button
            type="button"
            onClick={() => {
              onSaveCurrentStudio(newProjectTitle.trim() || undefined);
              setNewProjectTitle('');
            }}
            className="min-h-[44px] px-4 rounded-xl studio-accent-bg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <BookmarkPlus className="w-4 h-4 shrink-0" />
            <span>{copy.projectsSaveCurrentBtn}</span>
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {projects.length > 0 && (
          <div className="relative max-w-md">
            <Search className="w-4 h-4 studio-ink-subtle absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.projectsSearchPlaceholder}
              className="w-full min-h-[44px] ps-10 pe-3.5 rounded-xl border studio-border studio-canvas studio-ink text-sm"
            />
          </div>
        )}

        {filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed studio-border studio-surface-muted p-10 text-center space-y-2.5">
            <FolderKanban className="w-9 h-9 studio-ink-subtle mx-auto" />
            <div className="text-base font-bold studio-ink">{copy.projectsEmptyTitle}</div>
            <p className="text-xs sm:text-sm studio-ink-muted max-w-md mx-auto leading-relaxed">
              {copy.projectsEmptyBody}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProjects.map((project) => {
              const voice = allVoices.find((v) => v.id === project.selectedVoiceId);
              const voiceName = voice
                ? uiLang === 'fa'
                  ? voice.nameFa
                  : voice.nameEn
                : project.selectedVoiceId;
              const previewText =
                project.mode === 'dialogue'
                  ? project.dialogueTurns
                      .slice(0, 2)
                      .map((t) => t.text)
                      .join(' / ')
                  : project.scriptText;

              return (
                <article
                  key={project.id}
                  className="rounded-2xl border studio-border studio-canvas p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    {editingId === project.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="auto"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          className="flex-1 min-h-[38px] px-3 rounded-lg border studio-border studio-surface text-sm studio-ink font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingTitle.trim()) {
                              onRenameProject(project.id, editingTitle.trim());
                            }
                            setEditingId(null);
                          }}
                          className="min-h-[38px] min-w-[38px] rounded-lg studio-btn-success inline-flex items-center justify-center cursor-pointer"
                          aria-label={uiLang === 'fa' ? 'ثبت نام' : 'Save name'}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="min-h-[38px] min-w-[38px] rounded-lg border studio-border studio-surface inline-flex items-center justify-center cursor-pointer"
                          aria-label={uiLang === 'fa' ? 'انصراف' : 'Cancel'}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-extrabold studio-ink truncate">
                          {project.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(project.id);
                            setEditingTitle(project.title);
                          }}
                          aria-label={uiLang === 'fa' ? 'تغییر نام پروژه' : 'Rename project'}
                          className="min-h-[32px] min-w-[32px] rounded-lg studio-ink-subtle hover:studio-ink inline-flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="text-xs studio-ink-subtle flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>
                        {project.mode === 'dialogue'
                          ? copy.modeDialogue
                          : project.mode === 'literary'
                            ? copy.modeLiterary
                            : copy.modeSingle}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{voiceName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(project.updatedAt)}</span>
                    </div>

                    <p
                      dir="auto"
                      className="text-xs sm:text-sm studio-ink-muted line-clamp-3 leading-relaxed"
                    >
                      {previewText || (uiLang === 'fa' ? 'بدون متن' : 'Empty script')}
                    </p>
                  </div>

                  <div className="pt-3 border-t studio-border-subtle flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadProject(project)}
                      className="min-h-[42px] px-4 rounded-xl studio-btn-success text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4 shrink-0" />
                      <span>{copy.projectsLoadBtn}</span>
                    </button>

                    {confirmDeleteId === project.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(project.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3 rounded-xl bg-[var(--studio-danger)] text-white text-xs font-bold cursor-pointer"
                        >
                          {copy.playerConfirmDelete}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-2.5 rounded-xl border studio-border studio-surface text-xs studio-ink cursor-pointer"
                        >
                          {uiLang === 'fa' ? 'لغو' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(project.id)}
                        className="min-h-[40px] px-3 rounded-xl border studio-border studio-surface hover:border-[var(--studio-danger)] text-xs font-semibold studio-ink-muted hover:text-[var(--studio-danger)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{copy.projectsDeleteBtn}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
