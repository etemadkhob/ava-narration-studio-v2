export interface SyncedTextToken {
  id: number;
  raw: string;
  cleanWord: string;
  isWord: boolean;
  isCueTag: boolean;
  startSec: number;
  endSec: number;
}

interface SpeechWindow {
  startSec: number;
  endSec: number;
  speechSpanSec: number;
}

async function detectAudioSpeechEnvelope(
  audioUrl: string,
  fallbackDurationSec: number
): Promise<{ totalDuration: number; activeWindows: SpeechWindow[] }> {
  let totalDuration = Math.max(0.5, fallbackDurationSec || 1);
  try {
    const arr = await (await fetch(audioUrl)).arrayBuffer();
    if (arr.byteLength <= 44) {
      return {
        totalDuration,
        activeWindows: [{ startSec: 0, endSec: totalDuration, speechSpanSec: totalDuration }],
      };
    }

    const view = new DataView(arr);
    const isRiff =
      view.getUint8(0) === 82 &&
      view.getUint8(1) === 73 &&
      view.getUint8(2) === 70 &&
      view.getUint8(3) === 70;

    let samples: Float32Array;
    let sampleRate = 24000;

    if (isRiff) {
      const channels = Math.max(1, view.getUint16(22, true) || 1);
      sampleRate = Math.max(8000, view.getUint32(24, true) || 24000);
      const totalFrames = Math.floor((arr.byteLength - 44) / (2 * channels));
      samples = new Float32Array(totalFrames);
      for (let i = 0; i < totalFrames; i++) {
        let sum = 0;
        for (let ch = 0; ch < channels; ch++) {
          sum += view.getInt16(44 + (i * channels + ch) * 2, true) / 32768;
        }
        samples[i] = sum / channels;
      }
      totalDuration = Math.max(0.5, totalFrames / sampleRate);
    } else {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        sampleRate = decoded.sampleRate;
        samples = decoded.getChannelData(0);
        totalDuration = Math.max(0.5, decoded.duration);
      } finally {
        await ctx.close();
      }
    }

    const frameSec = 0.025;
    const frameSamples = Math.max(64, Math.round(sampleRate * frameSec));
    const numFrames = Math.floor(samples.length / frameSamples);
    if (numFrames < 4) {
      return {
        totalDuration,
        activeWindows: [{ startSec: 0, endSec: totalDuration, speechSpanSec: totalDuration }],
      };
    }

    const rms = new Float32Array(numFrames);
    let maxRms = 0;
    for (let f = 0; f < numFrames; f++) {
      let acc = 0;
      const start = f * frameSamples;
      for (let k = 0; k < frameSamples; k++) {
        const v = samples[start + k];
        acc += v * v;
      }
      const val = Math.sqrt(acc / frameSamples);
      rms[f] = val;
      if (val > maxRms) maxRms = val;
    }

    const threshold = Math.max(0.008, maxRms * 0.06);
    const minPauseFrames = 7;
    const activeWindows: SpeechWindow[] = [];
    let inSpeech = false;
    let segStartFrame = 0;
    let silentCount = 0;
    let lastActiveFrame = 0;

    for (let f = 0; f < numFrames; f++) {
      if (rms[f] >= threshold) {
        if (!inSpeech) {
          inSpeech = true;
          segStartFrame = Math.max(0, f - 1);
        }
        silentCount = 0;
        lastActiveFrame = f;
      } else if (inSpeech) {
        silentCount++;
        if (silentCount >= minPauseFrames) {
          const s = segStartFrame * frameSec;
          const e = Math.min(totalDuration, (lastActiveFrame + 2) * frameSec);
          if (e - s >= 0.08) {
            activeWindows.push({ startSec: s, endSec: e, speechSpanSec: e - s });
          }
          inSpeech = false;
          silentCount = 0;
        }
      }
    }

    if (inSpeech) {
      const s = segStartFrame * frameSec;
      const e = Math.min(totalDuration, (lastActiveFrame + 2) * frameSec);
      if (e - s >= 0.08) {
        activeWindows.push({ startSec: s, endSec: e, speechSpanSec: e - s });
      }
    }

    if (activeWindows.length === 0) {
      return {
        totalDuration,
        activeWindows: [{ startSec: 0, endSec: totalDuration, speechSpanSec: totalDuration }],
      };
    }
    return { totalDuration, activeWindows };
  } catch {
    return {
      totalDuration,
      activeWindows: [{ startSec: 0, endSec: totalDuration, speechSpanSec: totalDuration }],
    };
  }
}

function computeTokenAcousticWeight(rawToken: string): {
  isWord: boolean;
  isCueTag: boolean;
  cleanWord: string;
  speakWeight: number;
  pauseWeight: number;
} {
  if (/^<\s*(breath|laugh|gasp)\s*>$/i.test(rawToken.trim())) {
    return { isWord: false, isCueTag: true, cleanWord: '', speakWeight: 0, pauseWeight: 2.2 };
  }

  const cleanWord = rawToken
    .replace(
      /^[\s"'«»()[\]{}.,،؛:!؟?\-—–…·]+|[\s"'«»()[\]{}.,،؛:!؟?\-—–…·]+$/g,
      ''
    )
    .trim();

  if (!cleanWord) {
    const hasMajorPunct = /[.!؟?\n]|\.{2,}/.test(rawToken);
    const hasMinorPunct = /[،,;؛:—–-]/.test(rawToken);
    return {
      isWord: false,
      isCueTag: false,
      cleanWord: '',
      speakWeight: 0,
      pauseWeight: hasMajorPunct ? 2.1 : hasMinorPunct ? 0.95 : 0,
    };
  }

  const strippedBase = cleanWord.replace(/[\u064B-\u065F\u0670·\u200C]/g, '');
  const longVowels = (strippedBase.match(/[اویآ]/g) ?? []).length;
  const speakWeight = /[A-Za-z]/.test(strippedBase)
    ? Math.max(1.2, strippedBase.length * 0.42 + 0.6)
    : Math.max(1.1, strippedBase.length * 0.52 + longVowels * 0.25 + 0.55);

  const hasTrailingSentenceStop = /[.!؟?]$|\.{2,}$/.test(rawToken);
  const hasTrailingComma = /[،,;؛:]$/.test(rawToken);

  return {
    isWord: true,
    isCueTag: false,
    cleanWord,
    speakWeight,
    pauseWeight: hasTrailingSentenceStop ? 1.85 : hasTrailingComma ? 0.85 : 0.14,
  };
}

export async function buildSyncedTextTokens(
  text: string,
  audioUrl: string,
  fallbackDurationSec: number
): Promise<SyncedTextToken[]> {
  if (!text.trim()) return [];
  const { totalDuration, activeWindows } = await detectAudioSpeechEnvelope(
    audioUrl,
    fallbackDurationSec
  );

  const analyzed = (text.match(/<\s*(?:breath|laugh|gasp)\s*>|\S+|\s+/gi) ?? []).map(
    (raw, id) => ({
      id,
      raw,
      ...computeTokenAcousticWeight(raw),
    })
  );

  const firstSpeechStart = activeWindows[0]?.startSec ?? 0;
  const lastSpeechEnd = activeWindows[activeWindows.length - 1]?.endSec ?? totalDuration;
  const activeSpan = Math.max(0.4, lastSpeechEnd - firstSpeechStart);
  const totalSpeakWeight = analyzed.reduce((s, t) => s + t.speakWeight, 0);
  const totalPauseWeight = analyzed.reduce((s, t) => s + t.pauseWeight, 0);
  const totalPauseAudio = Math.max(
    0,
    activeSpan - activeWindows.reduce((s, w) => s + w.speechSpanSec, 0)
  );
  const totalSpeechAudio = Math.max(0.3, activeSpan - totalPauseAudio);

  const mapSpeechRatioToTime = (speechRatio: number) => {
    const targetSpeechAccum = Math.max(0, Math.min(1, speechRatio)) * totalSpeechAudio;
    let accum = 0;
    for (const w of activeWindows) {
      if (targetSpeechAccum <= accum + w.speechSpanSec + 1e-6) {
        const localFrac =
          w.speechSpanSec > 0 ? (targetSpeechAccum - accum) / w.speechSpanSec : 0;
        return w.startSec + Math.max(0, Math.min(1, localFrac)) * w.speechSpanSec;
      }
      accum += w.speechSpanSec;
    }
    return lastSpeechEnd;
  };

  let speakCursor = 0;
  let pauseCursor = 0;
  const safeSpeakTotal = Math.max(1, totalSpeakWeight);
  const safePauseTotal = Math.max(1, totalPauseWeight);

  return analyzed.map((item) => {
    if (item.isWord) {
      const ratioStart = speakCursor / safeSpeakTotal;
      speakCursor += item.speakWeight;
      const ratioEnd = speakCursor / safeSpeakTotal;
      pauseCursor += item.pauseWeight;

      const startSec = mapSpeechRatioToTime(ratioStart);
      const endSec = Math.max(startSec + 0.08, mapSpeechRatioToTime(ratioEnd));

      return {
        id: item.id,
        raw: item.raw,
        cleanWord: item.cleanWord,
        isWord: true,
        isCueTag: false,
        startSec,
        endSec,
      };
    }

    const curT = mapSpeechRatioToTime(speakCursor / safeSpeakTotal);
    const pauseShare = totalPauseAudio > 0 ? (pauseCursor / safePauseTotal) * 0.01 : 0;
    pauseCursor += item.pauseWeight;

    return {
      id: item.id,
      raw: item.raw,
      cleanWord: '',
      isWord: false,
      isCueTag: item.isCueTag,
      startSec: Math.min(totalDuration, curT + pauseShare),
      endSec: Math.min(totalDuration, curT + pauseShare),
    };
  });
}

export function extractClauseReplacementAroundToken(
  tokens: SyncedTextToken[],
  targetTokenId: number,
  correctedPhonetic: string,
  customClauseText?: string
): {
  clauseStartSec: number;
  clauseEndSec: number;
  clauseTextOriginal: string;
  clauseTextFixed: string;
  updatedFullText: string;
} {
  const idx = tokens.findIndex((t) => t.id === targetTokenId);
  if (idx < 0) {
    return {
      clauseStartSec: 0,
      clauseEndSec: 1,
      clauseTextOriginal: correctedPhonetic,
      clauseTextFixed: customClauseText?.trim() || correctedPhonetic,
      updatedFullText: correctedPhonetic,
    };
  }

  const isHardBoundary = (t: SyncedTextToken) => /[.!؟?\n؛]|\.{2,}/.test(t.raw);
  const isSoftBoundary = (t: SyncedTextToken) => /[،,:—–]/.test(t.raw) || t.isCueTag;

  // First try expanding to complete sentence boundaries (natural full-breath silences)
  let sentStartIdx = idx;
  let sentWordsBack = 0;
  while (sentStartIdx > 0 && sentWordsBack < 24) {
    const prev = tokens[sentStartIdx - 1];
    if (isHardBoundary(prev)) break;
    sentStartIdx--;
    if (prev.isWord) sentWordsBack++;
  }
  while (sentStartIdx < idx && !tokens[sentStartIdx].isWord) sentStartIdx++;

  let sentEndIdx = idx;
  let sentWordsForward = 0;
  while (sentEndIdx < tokens.length - 1 && sentWordsForward < 24) {
    const curr = tokens[sentEndIdx];
    if (isHardBoundary(curr)) break;
    sentEndIdx++;
    if (tokens[sentEndIdx].isWord) sentWordsForward++;
  }
  while (sentEndIdx > idx && !tokens[sentEndIdx].isWord && !/[.!؟?،,:؛]/.test(tokens[sentEndIdx].raw)) {
    sentEndIdx--;
  }

  let startIdx = sentStartIdx;
  let endIdx = sentEndIdx;

  // If the sentence is long (> 18 words total), narrow gently to clean comma/pause bounds >= 3 words away
  const sentSliceWords = tokens.slice(sentStartIdx, sentEndIdx + 1).filter((t) => t.isWord).length;
  if (sentSliceWords > 18) {
    startIdx = idx;
    let wordsBack = 0;
    while (startIdx > sentStartIdx) {
      const prev = tokens[startIdx - 1];
      if (isHardBoundary(prev)) break;
      if (isSoftBoundary(prev) && wordsBack >= 3) break;
      if (wordsBack >= 9) break;
      startIdx--;
      if (prev.isWord) wordsBack++;
    }
    while (startIdx < idx && !tokens[startIdx].isWord) startIdx++;

    endIdx = idx;
    let wordsForward = 0;
    while (endIdx < sentEndIdx) {
      const curr = tokens[endIdx];
      if (isHardBoundary(curr)) break;
      if (isSoftBoundary(curr) && wordsForward >= 3) break;
      if (wordsForward >= 9) break;
      endIdx++;
      if (tokens[endIdx].isWord) wordsForward++;
    }
    while (endIdx > idx && !tokens[endIdx].isWord && !/[.!؟?،,:؛]/.test(tokens[endIdx].raw)) {
      endIdx--;
    }
  }

  const targetTok = tokens[idx];
  const leadingPunct =
    targetTok.raw.match(/^[\s"'«»()[\]{}.,،؛:!؟?\-—–…·]+/)?.[0] ?? '';
  const trailingPunct =
    targetTok.raw.match(/[\s"'«»()[\]{}.,،؛:!؟?\-—–…·]+$/)?.[0] ?? '';
  const replacementRaw = `${leadingPunct}${correctedPhonetic.trim()}${trailingPunct}`;

  const sliceTokens = tokens.slice(startIdx, endIdx + 1);
  const clauseTextOriginal = sliceTokens.map((t) => t.raw).join('').trim();
  const autoFixedClause = sliceTokens
    .map((t) => (t.id === targetTokenId ? replacementRaw : t.raw))
    .join('')
    .trim();
  const clauseTextFixed = customClauseText?.trim() ? customClauseText.trim() : autoFixedClause;

  const updatedFullText = tokens
    .map((t) => (t.id === targetTokenId ? replacementRaw : t.raw))
    .join('');
  const wordTokensInSlice = sliceTokens.filter((t) => t.isWord);

  return {
    clauseStartSec: Math.max(0, (wordTokensInSlice[0]?.startSec ?? targetTok.startSec) - 0.02),
    clauseEndSec:
      (wordTokensInSlice[wordTokensInSlice.length - 1]?.endSec ?? targetTok.endSec) + 0.02,
    clauseTextOriginal,
    clauseTextFixed,
    updatedFullText,
  };
}
