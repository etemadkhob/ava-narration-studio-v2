export interface ScriptHighlightSummary {
  wordCount: number;
  longSentences: number;
  breathCuesCount: number;
  foreignTerms: string[];
  estimatedMinutes: number;
}

export function analyzeScriptHighlights(text: string): ScriptHighlightSummary {
  const clean = text.trim();
  if (!clean) {
    return {
      wordCount: 0,
      longSentences: 0,
      breathCuesCount: 0,
      foreignTerms: [],
      estimatedMinutes: 0,
    };
  }

  const words = clean.split(/\s+/).filter(Boolean);
  const sentences = clean.split(/[.!?؟۔\n]+/).filter((s) => s.trim().length > 0);
  const longSentences = sentences.filter((s) => s.trim().split(/\s+/).length > 26).length;
  const breathCuesCount = (clean.match(/<(?:breath|laugh|gasp)>|\|(?:mhm|yeah)\|/gi) ?? []).length;

  const hasPersian = /[\u0600-\u06FF]/.test(clean);
  const foreignTerms = hasPersian
    ? Array.from(new Set(clean.match(/\b[A-Za-z][A-Za-z0-9\-]{2,}\b/g) ?? [])).slice(0, 8)
    : [];

  return {
    wordCount: words.length,
    longSentences,
    breathCuesCount,
    foreignTerms,
    estimatedMinutes: Number((words.length / 140).toFixed(1)),
  };
}
