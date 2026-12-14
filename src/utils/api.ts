import type { DialogueSpeakerId, DialogueTurn, UiLanguage } from '../types/narration';

export interface PostApiOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

export async function postApiJson<T>(
  url: string,
  payload: unknown,
  uiLang: UiLanguage = 'fa',
  options?: PostApiOptions
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? 90_000;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(new Error('timeout')), timeoutMs);

  const externalSignal = options?.signal;
  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason ?? new Error('aborted'));
  };
  if (externalSignal) {
    if (externalSignal.aborted) {
      window.clearTimeout(timer);
      throw new DOMException(
        uiLang === 'fa' ? 'عملیات توسط کاربر متوقف شد.' : 'Operation cancelled by user.',
        'AbortError'
      );
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : null;

    if (!res.ok) {
      const msg =
        (data && (data.errorFa || data.error || data.message)) ||
        (uiLang === 'fa'
          ? `خطا در ارتباط با سرور (${res.status})`
          : `Server request failed (${res.status})`);
      throw new Error(String(msg));
    }

    return data as T;
  } catch (err) {
    if (externalSignal?.aborted) {
      throw new DOMException(
        uiLang === 'fa' ? 'عملیات توسط کاربر متوقف شد.' : 'Operation cancelled by user.',
        'AbortError'
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        uiLang === 'fa'
          ? 'زمان پاسخگویی سرور به پایان رسید. لطفاً دوباره امتحان کنید.'
          : 'The server request timed out. Please try again.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function splitScriptIntoMaxTwoMinuteParts(
  text: string,
  paceWpm = 142,
  maxSecondsPerPart = 110
): string[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];

  const maxWords = Math.max(85, Math.round((paceWpm / 60) * maxSecondsPerPart));
  const paragraphs = clean
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sentences: string[] = [];
  for (const para of paragraphs) {
    const rawSents = para
      .split(/(?<=[.!?؟۔\n])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawSents.length === 0) continue;
    rawSents.forEach((s, idx) => {
      sentences.push(idx === rawSents.length - 1 ? `${s}\n` : s);
    });
  }

  const parts: string[] = [];
  let current = '';
  let currentWords = 0;

  for (const sent of sentences) {
    const words = sent.trim().split(/\s+/).filter(Boolean).length;
    if (current && currentWords + words > maxWords) {
      parts.push(current.trim());
      current = sent;
      currentWords = words;
    } else {
      current = current ? `${current} ${sent}` : sent;
      currentWords += words;
    }
  }

  if (current.trim()) {
    parts.push(current.trim());
  }

  return parts.length > 0 ? parts : [clean];
}

export function splitScriptIntoParagraphBatches(
  text: string,
  maxCharsPerBatch = 1600
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\n{2,}/).filter(Boolean);
  const batches: string[] = [];
  let current = '';
  for (const p of paragraphs) {
    if (current && current.length + p.length + 2 > maxCharsPerBatch) {
      batches.push(current.trim());
      current = p;
    } else {
      current = current ? `${current}\n\n${p}` : p;
    }
  }
  if (current.trim()) batches.push(current.trim());
  return batches.length > 0 ? batches : [clean];
}

export function splitDialogueTurnsIntoMaxTwoMinuteBatches<
  T extends { speaker: DialogueSpeakerId; text: string },
>(turns: T[], paceWpm = 142, maxSecondsPerPart = 100): T[][] {
  const valid = turns.filter((t) => t.text.trim().length > 0);
  if (valid.length === 0) return [];

  const maxWords = Math.max(70, Math.round((paceWpm / 60) * maxSecondsPerPart));
  const batches: T[][] = [];
  let currentBatch: T[] = [];
  let wordsCount = 0;

  for (const turn of valid) {
    const w = turn.text.trim().split(/\s+/).filter(Boolean).length;
    if (currentBatch.length > 0 && wordsCount + w > maxWords) {
      batches.push(currentBatch);
      currentBatch = [turn];
      wordsCount = w;
    } else {
      currentBatch.push(turn);
      wordsCount += w;
    }
  }

  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }
  return batches;
}

export function splitTextIntoDialogueTurns(
  rawText: string,
  speakerCount: 2 | 3 = 2
): DialogueTurn[] {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const speakers: DialogueSpeakerId[] =
    speakerCount === 3 ? ['A', 'B', 'C'] : ['A', 'B'];
  const turns: DialogueTurn[] = [];

  lines.forEach((line, idx) => {
    const match = line.match(/^(?:Speaker\s*)?(A|B|C|اول|دوم|سوم)\s*[:：\-–]\s*(.+)$/i);
    if (match) {
      const token = match[1].toUpperCase();
      let speaker: DialogueSpeakerId = 'A';
      if (token === 'B' || token === 'دوم') speaker = 'B';
      else if (token === 'C' || token === 'سوم') speaker = speakerCount === 3 ? 'C' : 'A';
      turns.push({
        id: `turn-${Date.now()}-${idx}`,
        speaker,
        text: match[2].trim(),
      });
    } else {
      const clauses =
        lines.length === 1
          ? line.split(/(?<=[.!؟?])\s+/).filter(Boolean)
          : [line];
      clauses.forEach((cl, cIdx) => {
        const sp = speakers[(turns.length + cIdx) % speakers.length];
        turns.push({
          id: `turn-${Date.now()}-${idx}-${cIdx}`,
          speaker: sp,
          text: cl.trim(),
        });
      });
    }
  });

  return turns;
}
