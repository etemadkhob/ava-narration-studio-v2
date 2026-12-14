export interface HarakatButtonSpec {
  id: string;
  char: string;
  preview: string;
  labelFa: string;
  labelEn: string;
}

export const HARAKAT_QUICK_BUTTONS: HarakatButtonSpec[] = [
  { id: 'fatha', char: 'َ', preview: 'ـَ', labelFa: 'فتحه', labelEn: 'Fatha' },
  { id: 'kasra', char: 'ِ', preview: 'ـِ', labelFa: 'کسره', labelEn: 'Kasra' },
  { id: 'damma', char: 'ُ', preview: 'ـُ', labelFa: 'ضمه', labelEn: 'Damma' },
  { id: 'shadda', char: 'ّ', preview: 'ـّ', labelFa: 'تشدید', labelEn: 'Shadda' },
  { id: 'hamza', char: 'ٔ', preview: 'ـٔ', labelFa: 'همزه اضافه', labelEn: 'Ezafe Hamza' },
  { id: 'tanvin', char: 'ً', preview: 'ـً', labelFa: 'تنوین', labelEn: 'Tanvin' },
  { id: 'sokoon', char: 'ْ', preview: 'ـْ', labelFa: 'سکون', labelEn: 'Sokoon' },
  { id: 'zwnj', char: '\u200C', preview: '‌', labelFa: 'نیم‌فاصله', labelEn: 'ZWNJ' },
  { id: 'syllable', char: '·', preview: '·', labelFa: 'هجا', labelEn: 'Syllable' },
];

export function insertDiacriticAtCursor(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  markChar: string
): { nextText: string; nextCursor: number } {
  if (markChar === '·' && selectionStart !== selectionEnd) {
    return {
      nextText: `${text.slice(0, selectionStart)}${markChar}${text.slice(selectionEnd)}`,
      nextCursor: selectionStart + markChar.length,
    };
  }
  const insertAt = selectionEnd;
  return {
    nextText: `${text.slice(0, insertAt)}${markChar}${text.slice(insertAt)}`,
    nextCursor: insertAt + markChar.length,
  };
}

export function stripSyllableDotsForTts(text: string): string {
  return text.replace(/([\u0600-\u06FF\u200C])·+(?=[\u0600-\u06FF])/g, '$1');
}

export function stripDiacriticsAndSyllables(text: string): string {
  return stripSyllableDotsForTts(text).replace(/[\u064B-\u065F\u0670]/g, '');
}

export function countDiacriticsAndSyllables(text: string): {
  diacriticCount: number;
  syllableMarkerCount: number;
} {
  if (!text) return { diacriticCount: 0, syllableMarkerCount: 0 };
  const diacriticMatches = text.match(/[\u064B-\u065F\u0670]/g);
  const syllableMatches = text.match(/[\u0600-\u06FF\u200C]·(?=[\u0600-\u06FF])/g);
  return {
    diacriticCount: diacriticMatches ? diacriticMatches.length : 0,
    syllableMarkerCount: syllableMatches ? syllableMatches.length : 0,
  };
}
