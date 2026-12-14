import type {
  UiLanguage,
  VoiceCoachAcousticFlag,
  VoiceCoachAcousticStats,
  VoiceCoachPauseEvent,
  VoiceCoachWordDiffItem,
} from '../types/narration';

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

/**
 * Estimates fundamental frequency (F0) of a mono speech frame using normalized autocorrelation
 * inside the human speaking band (75 Hz - 360 Hz). Returns 0 if unvoiced/quiet.
 */
function estimateFramePitchHz(frame: Float32Array, sampleRate: number): number {
  let energy = 0;
  for (let i = 0; i < frame.length; i++) energy += frame[i] * frame[i];
  const rms = Math.sqrt(energy / Math.max(1, frame.length));
  if (rms < 0.018) return 0;

  const minLag = Math.max(16, Math.floor(sampleRate / 360));
  const maxLag = Math.min(Math.floor(frame.length / 2), Math.floor(sampleRate / 75));
  if (maxLag <= minLag) return 0;

  let bestLag = 0;
  let bestCorr = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let cross = 0;
    let normA = 0;
    let normB = 0;
    const limit = frame.length - lag;
    for (let i = 0; i < limit; i++) {
      const a = frame[i];
      const b = frame[i + lag];
      cross += a * b;
      normA += a * a;
      normB += b * b;
    }
    const denom = Math.sqrt(normA * normB);
    if (denom > 1e-6) {
      const corr = cross / denom;
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }
  }

  if (bestCorr < 0.48 || bestLag <= 0) return 0;
  return sampleRate / bestLag;
}

/**
 * Decodes real PCM samples via Web Audio API and extracts genuine acoustic metrics:
 * - RMS waveform peaks (96 bars)
 * - Pause durations & counts
 * - End-of-phrase energy drop timestamps
 * - Intrusive loud breaths & high-ZCR sibilance bursts
 * - Autocorrelation pitch contour (Hz) & semitone dynamic range
 */
export async function analyzeRecordingAcoustics(
  audioSource: string | Blob,
  uiLang: UiLanguage
): Promise<VoiceCoachAcousticStats> {
  const arrayBuffer =
    typeof audioSource === 'string'
      ? await (await fetch(audioSource)).arrayBuffer()
      : await audioSource.arrayBuffer();

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();

  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const sampleRate = decoded.sampleRate || 44100;
    const numChannels = decoded.numberOfChannels;
    const length = decoded.length;

    // Mix down to mono Float32Array
    const mono = new Float32Array(length);
    for (let ch = 0; ch < numChannels; ch++) {
      const chData = decoded.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        mono[i] += chData[i] / numChannels;
      }
    }

    const durationSeconds = Math.max(0.1, length / sampleRate);

    // 1. 96 normalized waveform peaks
    const peakBars = 96;
    const samplesPerBar = Math.max(1, Math.floor(length / peakBars));
    const waveformPeaks: number[] = [];
    for (let b = 0; b < peakBars; b++) {
      const start = b * samplesPerBar;
      const end = Math.min(length, start + samplesPerBar);
      let maxAbs = 0;
      const stride = Math.max(1, Math.floor((end - start) / 48));
      for (let i = start; i < end; i += stride) {
        const a = Math.abs(mono[i]);
        if (a > maxAbs) maxAbs = a;
      }
      waveformPeaks.push(Number(Math.max(0.06, Math.min(1, maxAbs)).toFixed(3)));
    }

    // 2. Frame-level RMS & Zero-Crossing Rate (50ms window, 25ms hop)
    const winLen = Math.max(256, Math.round(sampleRate * 0.05));
    const hopLen = Math.max(128, Math.round(sampleRate * 0.025));
    const frameRms: number[] = [];
    const frameZcr: number[] = [];
    const frameTime: number[] = [];

    for (let pos = 0; pos + winLen <= length; pos += hopLen) {
      let sumSq = 0;
      let zc = 0;
      let prev = mono[pos];
      for (let k = 0; k < winLen; k++) {
        const s = mono[pos + k];
        sumSq += s * s;
        if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) zc++;
        prev = s;
      }
      frameRms.push(Math.sqrt(sumSq / winLen));
      frameZcr.push(zc / winLen);
      frameTime.push((pos + winLen / 2) / sampleRate);
    }

    // Adaptive speech/silence threshold from 75th percentile active level
    const sortedRms = [...frameRms].sort((a, b) => a - b);
    const activeRefRms = Math.max(0.035, percentile(sortedRms, 0.78));
    const silenceThresh = Math.max(0.008, Math.min(0.024, activeRefRms * 0.14));

    let activeFrames = 0;
    for (const r of frameRms) {
      if (r >= silenceThresh) activeFrames++;
    }
    const activeSpeechSeconds = Math.max(
      0.2,
      Number(((activeFrames * hopLen) / sampleRate).toFixed(2))
    );

    // 3. Detect Pause Events (>= 0.26s below silenceThresh inside speech boundaries)
    const pauseEvents: VoiceCoachPauseEvent[] = [];
    let firstSpeechIdx = frameRms.findIndex((r) => r >= silenceThresh);
    if (firstSpeechIdx < 0) firstSpeechIdx = 0;
    let lastSpeechIdx = frameRms.length - 1;
    while (lastSpeechIdx > firstSpeechIdx && frameRms[lastSpeechIdx] < silenceThresh) {
      lastSpeechIdx--;
    }

    let pauseStartIdx: number | null = null;
    for (let i = firstSpeechIdx; i <= lastSpeechIdx; i++) {
      if (frameRms[i] < silenceThresh) {
        if (pauseStartIdx === null) pauseStartIdx = i;
      } else if (pauseStartIdx !== null) {
        const startSec = frameTime[pauseStartIdx] ?? 0;
        const endSec = frameTime[i] ?? startSec;
        const dur = endSec - startSec;
        if (dur >= 0.26) {
          pauseEvents.push({
            startSec: Number(startSec.toFixed(2)),
            endSec: Number(endSec.toFixed(2)),
            durationSec: Number(dur.toFixed(2)),
          });
        }
        pauseStartIdx = null;
      }
    }

    const avgPauseMs =
      pauseEvents.length > 0
        ? Math.round(
            (pauseEvents.reduce((acc, p) => acc + p.durationSec, 0) / pauseEvents.length) * 1000
          )
        : 0;

    // 4. Segment into spoken phrases and detect end-of-phrase energy drops
    const flags: VoiceCoachAcousticFlag[] = [];
    let endPhraseDropCount = 0;

    const speechSpans: Array<{ startIdx: number; endIdx: number }> = [];
    let spanStart: number | null = null;
    let gapRun = 0;
    const minBreakFrames = Math.round(0.28 / (hopLen / sampleRate));

    for (let i = firstSpeechIdx; i <= lastSpeechIdx; i++) {
      if (frameRms[i] >= silenceThresh) {
        if (spanStart === null) spanStart = i;
        gapRun = 0;
      } else if (spanStart !== null) {
        gapRun++;
        if (gapRun >= minBreakFrames) {
          const endIdx = i - gapRun;
          if (endIdx - spanStart >= 24) {
            speechSpans.push({ startIdx: spanStart, endIdx });
          }
          spanStart = null;
          gapRun = 0;
        }
      }
    }
    if (spanStart !== null && lastSpeechIdx - spanStart >= 24) {
      speechSpans.push({ startIdx: spanStart, endIdx: lastSpeechIdx });
    }

    for (const span of speechSpans) {
      const len = span.endIdx - span.startIdx + 1;
      if (len < 28) continue; // need >= ~0.7s phrase to evaluate phrase drop
      const headEnd = span.startIdx + Math.floor(len * 0.6);
      const tailStart = span.startIdx + Math.floor(len * 0.72);

      let headSum = 0;
      for (let i = span.startIdx; i < headEnd; i++) headSum += frameRms[i];
      const headMean = headSum / Math.max(1, headEnd - span.startIdx);

      let tailSum = 0;
      for (let i = tailStart; i <= span.endIdx; i++) tailSum += frameRms[i];
      const tailMean = tailSum / Math.max(1, span.endIdx - tailStart + 1);

      const dropDb = 20 * Math.log10(Math.max(1e-5, tailMean) / Math.max(1e-5, headMean));
      if (dropDb < -5.5) {
        endPhraseDropCount++;
        const startSec = Number((frameTime[tailStart] ?? 0).toFixed(2));
        const endSec = Number((frameTime[span.endIdx] ?? startSec).toFixed(2));
        flags.push({
          startSec,
          endSec,
          type: 'energy_drop',
          severity: dropDb < -9 ? 'high' : 'moderate',
          note:
            uiLang === 'fa'
              ? `افت انرژی ${Math.abs(dropDb).toFixed(1)} دسی‌بل در پایان عبارت (جریان هوا و کنترل نفس را تا آخرین کلمه حفظ کنید).`
              : `Phrase ending dropped by ${Math.abs(dropDb).toFixed(1)} dB — sustain steady airflow through the final syllable.`,
        });
      }
    }

    // 5. Intrusive loud breaths in pauses & harsh sibilance/hiss bursts
    let intrusiveBreathCount = 0;
    for (const pause of pauseEvents) {
      const sIdx = frameTime.findIndex((t) => t >= pause.startSec);
      const eIdx = frameTime.findIndex((t) => t >= pause.endSec);
      if (sIdx < 0 || eIdx <= sIdx) continue;
      let maxBreathRms = 0;
      let maxBreathZcr = 0;
      for (let i = sIdx; i < eIdx; i++) {
        if (frameRms[i] > maxBreathRms) maxBreathRms = frameRms[i];
        if (frameZcr[i] > maxBreathZcr) maxBreathZcr = frameZcr[i];
      }
      if (maxBreathRms > silenceThresh * 0.68 && maxBreathZcr > 0.14) {
        intrusiveBreathCount++;
        flags.push({
          startSec: pause.startSec,
          endSec: pause.endSec,
          type: 'intrusive_breath',
          severity: maxBreathRms > silenceThresh * 0.9 ? 'moderate' : 'mild',
          note:
            uiLang === 'fa'
              ? 'صدای نفسِ شنیدنی بین مکث؛ با دهان نیمه‌باز و بی‌صدا نفس عمیق و آرام بکشید.'
              : 'Audible breath intake detected during pause — inhale quietly and smoothly.',
        });
      }
    }

    let sibilanceBurstCount = 0;
    let lastSibTime = -2;
    for (let i = firstSpeechIdx; i <= lastSpeechIdx; i++) {
      if (
        frameRms[i] > activeRefRms * 0.45 &&
        frameZcr[i] > 0.31 &&
        (frameTime[i] ?? 0) - lastSibTime > 0.9
      ) {
        sibilanceBurstCount++;
        const t = Number((frameTime[i] ?? 0).toFixed(2));
        lastSibTime = t;
        flags.push({
          startSec: t,
          endSec: Number(Math.min(durationSeconds, t + 0.18).toFixed(2)),
          type: 'sibilance',
          severity: frameZcr[i] > 0.4 ? 'high' : 'moderate',
          note:
            uiLang === 'fa'
              ? 'تیزی حروف س/ش (هیس) در این لحظه بالاست؛ زاویه میکروفون را کمی کج‌تر (Off-Axis) تنظیم کنید.'
              : 'Sharp high-frequency sibilance ("s/sh" hiss) burst — angle slightly off-axis from the mic.',
        });
      }
    }

    // 6. Real Autocorrelation Pitch Contour (sampled across ~36 slices)
    const contourPoints = 36;
    const pitchWin = Math.min(length, Math.max(1024, Math.round(sampleRate * 0.045)));
    const pitchContourHz: number[] = [];
    const voicedPitches: number[] = [];

    for (let p = 0; p < contourPoints; p++) {
      const center = Math.floor(((p + 0.5) / contourPoints) * length);
      const start = Math.max(0, Math.min(length - pitchWin, center - Math.floor(pitchWin / 2)));
      const hz = estimateFramePitchHz(mono.subarray(start, start + pitchWin), sampleRate);
      if (hz > 0) {
        const rounded = Math.round(hz);
        pitchContourHz.push(rounded);
        voicedPitches.push(rounded);
      } else {
        pitchContourHz.push(0);
      }
    }

    const sortedPitch = [...voicedPitches].sort((a, b) => a - b);
    const pitchLow = percentile(sortedPitch, 0.1);
    const pitchHigh = percentile(sortedPitch, 0.9);
    const pitchMinHz = sortedPitch.length > 0 ? Math.round(sortedPitch[0]) : 0;
    const pitchMaxHz = sortedPitch.length > 0 ? Math.round(sortedPitch[sortedPitch.length - 1]) : 0;
    const pitchMeanHz =
      voicedPitches.length > 0
        ? Math.round(voicedPitches.reduce((a, b) => a + b, 0) / voicedPitches.length)
        : 0;
    const pitchRangeSemitones =
      pitchLow > 0 && pitchHigh > pitchLow
        ? Number((12 * Math.log2(pitchHigh / pitchLow)).toFixed(1))
        : 0;

    flags.sort((a, b) => a.startSec - b.startSec);

    return {
      durationSeconds: Number(durationSeconds.toFixed(2)),
      activeSpeechSeconds,
      waveformPeaks,
      pitchContourHz,
      pitchMinHz,
      pitchMaxHz,
      pitchMeanHz,
      pitchRangeSemitones,
      pauseEvents: pauseEvents.slice(0, 24),
      pauseCount: pauseEvents.length,
      avgPauseMs,
      endPhraseDropCount,
      intrusiveBreathCount,
      sibilanceBurstCount,
      flags: flags.slice(0, 14),
    };
  } finally {
    await ctx.close();
  }
}

function normalizeToken(word: string): string {
  return word
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip Arabic/Persian harakat & tatweel
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[.,!?;:"'«»()[\]{}…،؛؟\-–—]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Clean LCS-inspired word alignment between reference script (stripping [breath] tags)
 * and actual verbatim spoken transcript.
 */
export function buildWordDictionDiff(
  referenceText: string,
  spokenTranscript: string,
  uiLang: UiLanguage
): VoiceCoachWordDiffItem[] {
  const cleanRef = referenceText
    .replace(/\[(?:نفس کوتاه|نفس عمیق|short breath|deep breath|breath|مکث)\]/gi, ' ')
    .trim();
  const refWords = cleanRef.split(/\s+/).filter(Boolean);
  const spokenWords = spokenTranscript.trim().split(/\s+/).filter(Boolean);

  if (refWords.length === 0) return [];
  if (spokenWords.length === 0) {
    return refWords.slice(0, 60).map((w) => ({
      expected: w,
      status: 'skipped',
      tip: uiLang === 'fa' ? 'این واژه در فایل صوتی شنیده نشد.' : 'Word not detected in recording.',
    }));
  }

  const normRef = refWords.map(normalizeToken);
  const normSpoken = spokenWords.map(normalizeToken);

  const out: VoiceCoachWordDiffItem[] = [];
  let sIdx = 0;

  for (let rIdx = 0; rIdx < refWords.length; rIdx++) {
    const target = normRef[rIdx];
    if (!target) continue;

    // Look ahead up to 4 words in spoken transcript for an exact match
    let matchedAt = -1;
    for (let k = sIdx; k < Math.min(normSpoken.length, sIdx + 4); k++) {
      if (normSpoken[k] === target) {
        matchedAt = k;
        break;
      }
    }

    if (matchedAt >= 0) {
      out.push({
        expected: refWords[rIdx],
        heard: spokenWords[matchedAt],
        status: 'match',
      });
      sIdx = matchedAt + 1;
    } else if (sIdx < spokenWords.length) {
      // Check similarity (prefix/stem overlap >= 50%) -> mumbled/substituted vs skipped
      const heardToken = normSpoken[sIdx] || '';
      const sharedPrefix =
        heardToken.length >= 2 &&
        target.length >= 2 &&
        (heardToken.slice(0, 2) === target.slice(0, 2) ||
          heardToken.includes(target.slice(0, 3)) ||
          target.includes(heardToken.slice(0, 3)));

      if (sharedPrefix) {
        out.push({
          expected: refWords[rIdx],
          heard: spokenWords[sIdx],
          status: 'mumbled',
          tip:
            uiLang === 'fa'
              ? `به‌جای «${refWords[rIdx]}»، «${spokenWords[sIdx]}» شنیده شد؛ صامت‌های پایانی را واضح‌تر ادا کنید.`
              : `Heard "${spokenWords[sIdx]}" instead of "${refWords[rIdx]}" — articulate the consonants crisply.`,
        });
        sIdx++;
      } else {
        out.push({
          expected: refWords[rIdx],
          status: 'skipped',
          tip:
            uiLang === 'fa'
              ? `کلمه «${refWords[rIdx]}» جا افتاده یا بیش‌ازحد تند و محو خوانده شده است.`
              : `"${refWords[rIdx]}" was skipped or slurred too quickly.`,
        });
      }
    } else {
      out.push({
        expected: refWords[rIdx],
        status: 'skipped',
        tip:
          uiLang === 'fa'
            ? 'ضبط پیش از این کلمه پایان یافته یا واژه خوانده نشده است.'
            : 'Recording ended before this word or it was omitted.',
      });
    }
  }

  return out;
}
