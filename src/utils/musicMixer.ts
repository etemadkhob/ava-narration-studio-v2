import { PRESET_BGM_TRACKS } from '../data/bgmTracks';
import { encodeFloat32ToWavBlob } from './audio';
import type { BgmMixSettings } from '../types/narration';

const bgmUrlCache = new Map<string, string>();

function synthesizePresetBgmSamples(
  trackId: string,
  durationSec: number,
  sampleRate = 24000
): Float32Array {
  const track =
    PRESET_BGM_TRACKS.find((t) => t.id === trackId) ?? PRESET_BGM_TRACKS[0];
  const totalSamples = Math.max(sampleRate * 4, Math.round(durationSec * sampleRate));
  const out = new Float32Array(totalSamples);
  const beatSec = 60 / Math.max(48, Math.min(130, track.bpm));
  const scale = track.scaleIntervals.length > 0 ? track.scaleIntervals : [0, 2, 4, 7, 9];

  // Warm ambient stereo-blended modal synthesis (drone + delicate melodic plucks)
  const chordRoots = [0, 0, 5, 7, 3, 2, 5, 0];
  const fadeInSamples = Math.round(sampleRate * 1.2);
  const fadeOutSamples = Math.round(sampleRate * 1.5);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const beatIndex = Math.floor(t / beatSec);
    const beatPhase = (t % beatSec) / beatSec;

    // 1. Warm root + fifth harmonic drone pad
    const barIdx = Math.floor(beatIndex / 4) % chordRoots.length;
    const rootSemi = chordRoots[barIdx];
    const rootFreq = track.rootHz * Math.pow(2, rootSemi / 12);
    const fifthFreq = rootFreq * 1.498;
    const drone =
      Math.sin(2 * Math.PI * (rootFreq * 0.5) * t) * 0.14 +
      Math.sin(2 * Math.PI * (fifthFreq * 0.5) * t) * 0.09 +
      Math.sin(2 * Math.PI * rootFreq * t) * 0.07;

    // 2. Gentle modal note pluck on rhythmic subdivisions
    const noteSemitone = scale[(beatIndex * 3 + (beatIndex % 5)) % scale.length];
    const melodyFreq = track.rootHz * Math.pow(2, (noteSemitone + 12) / 12);
    const pluckEnv = Math.exp(-beatPhase * (track.waveform === 'triangle' ? 4.2 : 2.8));
    const attackEnv = Math.min(1, beatPhase / 0.045);

    let wave = Math.sin(2 * Math.PI * melodyFreq * t);
    if (track.waveform === 'triangle') {
      wave =
        wave * 0.7 +
        Math.sin(2 * Math.PI * melodyFreq * 2 * t) * 0.18 +
        Math.sin(2 * Math.PI * melodyFreq * 3 * t) * 0.06;
    } else if (track.waveform === 'warm-pad') {
      wave =
        wave * 0.78 + Math.sin(2 * Math.PI * melodyFreq * 1.003 * t) * 0.22;
    }

    const noteGain = beatIndex % 2 === 0 ? 0.12 : 0.075;
    let sample = drone + wave * pluckEnv * attackEnv * noteGain;

    if (i < fadeInSamples) {
      sample *= i / fadeInSamples;
    }
    const rem = totalSamples - 1 - i;
    if (rem < fadeOutSamples) {
      sample *= rem / fadeOutSamples;
    }

    out[i] = Math.max(-0.85, Math.min(0.85, sample));
  }

  return out;
}

export async function getPresetBgmWavUrl(
  trackId: string,
  durationSec = 24
): Promise<string> {
  const key = `${trackId}:${Math.round(durationSec)}`;
  const cached = bgmUrlCache.get(key);
  if (cached) return cached;

  const sampleRate = 24000;
  const mono = synthesizePresetBgmSamples(trackId, durationSec, sampleRate);
  const blob = encodeFloat32ToWavBlob([mono], sampleRate);
  const url = URL.createObjectURL(blob);
  bgmUrlCache.set(key, url);
  return url;
}

export async function mixNarrationWithBackground(
  narrationUrls: string[],
  settings: BgmMixSettings
): Promise<{ url: string; durationSeconds: number; fileSizeBytes: number }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decodedParts: AudioBuffer[] = [];
    for (const u of narrationUrls) {
      const arr = await (await fetch(u)).arrayBuffer();
      decodedParts.push(await ctx.decodeAudioData(arr.slice(0)));
    }
    if (decodedParts.length === 0) {
      throw new Error('No narration tracks available to mix.');
    }

    const sampleRate = decodedParts[0].sampleRate || 24000;
    const totalVoiceSamples = decodedParts.reduce((s, b) => s + b.length, 0);
    const voice = new Float32Array(totalVoiceSamples);
    let offset = 0;
    for (const buf of decodedParts) {
      const ch0 = buf.getChannelData(0);
      voice.set(ch0, offset);
      offset += ch0.length;
    }

    const durationSeconds = totalVoiceSamples / sampleRate;
    const bgm = synthesizePresetBgmSamples(
      settings.trackId,
      durationSeconds + 0.5,
      sampleRate
    );

    const out = new Float32Array(totalVoiceSamples);
    const baseBgmGain = Math.max(0, Math.min(0.7, settings.musicVolume));
    const duckDepth = Math.max(0.1, Math.min(0.95, settings.duckAmount));
    const fadeInSamples = Math.max(1, Math.round(settings.fadeInSec * sampleRate));
    const fadeOutSamples = Math.max(1, Math.round(settings.fadeOutSec * sampleRate));

    let env = 0;
    const attack = 1 - Math.exp(-1 / (sampleRate * 0.04));
    const release = 1 - Math.exp(-1 / (sampleRate * 0.35));

    for (let i = 0; i < totalVoiceSamples; i++) {
      const v = voice[i];
      const absV = Math.abs(v);
      env += (absV > env ? attack : release) * (absV - env);

      const speechPresence = Math.min(1, env / 0.035);
      let bgmGain = baseBgmGain * (1 - speechPresence * duckDepth);
      if (i < fadeInSamples) bgmGain *= i / fadeInSamples;
      const tail = totalVoiceSamples - 1 - i;
      if (tail < fadeOutSamples) bgmGain *= tail / fadeOutSamples;

      const mixed = v + (bgm[i] ?? 0) * bgmGain;
      out[i] = Math.max(-0.98, Math.min(0.98, mixed));
    }

    const blob = encodeFloat32ToWavBlob([out], sampleRate);
    const url = URL.createObjectURL(blob);
    return {
      url,
      durationSeconds: Number(durationSeconds.toFixed(2)),
      fileSizeBytes: blob.size,
    };
  } finally {
    await ctx.close();
  }
}
