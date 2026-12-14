import type { SavedProjectItem } from '../types/narration';

const PROJECTS_STORAGE_KEY = 'ava_narration_saved_projects_v1';

export function loadSavedProjects(): SavedProjectItem[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is SavedProjectItem => Boolean(item && typeof item.id === 'string'))
      .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  } catch {
    return [];
  }
}

export function persistSavedProjects(items: SavedProjectItem[]): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function upsertSavedProject(
  current: SavedProjectItem[],
  item: SavedProjectItem
): SavedProjectItem[] {
  const existingIdx = current.findIndex((p) => p.id === item.id);
  const next =
    existingIdx >= 0
      ? current.map((p, idx) => (idx === existingIdx ? item : p))
      : [item, ...current];
  const sorted = [...next].sort(
    (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
  );
  persistSavedProjects(sorted);
  return sorted;
}

export function deleteSavedProjectById(
  current: SavedProjectItem[],
  projectId: string
): SavedProjectItem[] {
  const next = current.filter((p) => p.id !== projectId);
  persistSavedProjects(next);
  return next;
}
