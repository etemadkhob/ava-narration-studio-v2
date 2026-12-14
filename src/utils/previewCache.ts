const previewCache = new Map<string, string>();

export function getCachedPreviewBase64(key: string): string | undefined {
  return previewCache.get(key);
}

export function setCachedPreviewBase64(key: string, base64: string): void {
  if (previewCache.size >= 40) {
    const first = previewCache.keys().next().value;
    if (first !== undefined) previewCache.delete(first);
  }
  previewCache.set(key, base64);
}
