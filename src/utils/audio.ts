import { Mp3Encoder } from '@breezystack/lamejs';
import type { PaceId } from '../types/narration';

export function detectScriptLanguage(text: string): 'fa' | 'en' | 'bilingual' {
  const clean = text.trim();
  if (!clean) return 'fa';
  const faMatches = clean.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const enMatches = clean.match(/[A-Za-z]/g)?.length ?? 0;
  if (faMatches > 0 && enMatches > 0) {
    const ratio = Math.min(faMatches, enMatches) / Math.max(faMatches, enMatches);
    if (ratio >= 0.16) return 'bilingual';
  }
  return faMatches >= enMatches ? 'fa' : 'en';
}

export function detectTextDirection(text: string): 'rtl' | 'ltr' {
  const firstStrong = text.match(/[\u0600-\u06FFA-Za-z]/);
  if (!firstStrong) return 'rtl';
  return /[\u0600-\u06FF]/.test(firstStrong[0]) ? 'rtl' : 'ltr';
}

export function estimateNarrationSeconds(text: string, pace: PaceId): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  const wpm = pace === 'slow' ? 118 : pace === 'brisk' ? 165 : 142;
  return Math.max(2, Math.round((words / wpm) * 60));
}

export function base64WavToObjectUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadAudioUrl(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function encodeFloat32ToWavBlob(
  channels: Float32Array[],
  sampleRate: number
): Blob {
  const numChannels = Math.max(1, channels.length);
  const length = channels[0]?.length ?? 0;
  const dataBytes = length * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] || 0));
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true
      );
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function encodeAudioBufferToWavBlob(audioBuffer: AudioBuffer): Blob {
  const channels: Float32Array[] = [];
  for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch));
  }
  return encodeFloat32ToWavBlob(channels, audioBuffer.sampleRate);
}

export function encodeAudioBufferToMp3Blob(audioBuffer: AudioBuffer): Blob {
  const channels = Math.min(2, Math.max(1, audioBuffer.numberOfChannels));
  const sampleRate = audioBuffer.sampleRate;
  const encoder = new Mp3Encoder(channels, sampleRate, 192);
  const leftF = audioBuffer.getChannelData(0);
  const rightF = channels > 1 ? audioBuffer.getChannelData(1) : leftF;

  const toInt16 = (src: Float32Array) => {
    const out = new Int16Array(src.length);
    for (let i = 0; i < src.length; i++) {
      const s = Math.max(-1, Math.min(1, src[i] || 0));
      out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
    }
    return out;
  };

  const left16 = toInt16(leftF);
  const right16 = channels > 1 ? toInt16(rightF) : left16;
  const blockSize = 1152;
  const chunks: Uint8Array[] = [];

  for (let i = 0; i < left16.length; i += blockSize) {
    const lSlice = left16.subarray(i, i + blockSize);
    const mp3buf =
      channels > 1
        ? encoder.encodeBuffer(lSlice, right16.subarray(i, i + blockSize))
        : encoder.encodeBuffer(lSlice);
    if (mp3buf.length > 0) {
      chunks.push(new Uint8Array(mp3buf.buffer, mp3buf.byteOffset, mp3buf.byteLength));
    }
  }
  const end = encoder.flush();
  if (end.length > 0) {
    chunks.push(new Uint8Array(end.buffer, end.byteOffset, end.byteLength));
  }

  return new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
}

export async function downloadFormattedAudio(
  audioUrl: string,
  filenameBase: string,
  format: 'wav' | 'mp3'
): Promise<void> {
  if (format === 'wav') {
    const res = await fetch(audioUrl);
    const blob = await res.blob();
    if (blob.type.includes('wav')) {
      const u = URL.createObjectURL(blob);
      downloadAudioUrl(u, `${filenameBase}.wav`);
      window.setTimeout(() => URL.revokeObjectURL(u), 5000);
      return;
    }
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const arr = await (await fetch(audioUrl)).arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    const blob =
      format === 'mp3'
        ? encodeAudioBufferToMp3Blob(decoded)
        : encodeAudioBufferToWavBlob(decoded);
    const outUrl = URL.createObjectURL(blob);
    downloadAudioUrl(outUrl, `${filenameBase}.${format}`);
    window.setTimeout(() => URL.revokeObjectURL(outUrl), 5000);
  } finally {
    await ctx.close();
  }
}

export async function replaceAudioSliceWithCrossfade(
  originalUrl: string,
  replacementUrl: string,
  startSec: number,
  endSec: number
): Promise<{ url: string; durationSeconds: number; fileSizeBytes: number }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const [origArr, repArr] = await Promise.all([
      (await fetch(originalUrl)).arrayBuffer(),
      (await fetch(replacementUrl)).arrayBuffer(),
    ]);
    const origBuf = await ctx.decodeAudioData(origArr.slice(0));
    const repBuf = await ctx.decodeAudioData(repArr.slice(0));
    const sr = origBuf.sampleRate;

    const origData = origBuf.getChannelData(0);
    const repRaw = repBuf.getChannelData(0);
    let repData: Float32Array;
    if (repBuf.sampleRate !== sr) {
      const ratio = repBuf.sampleRate / sr;
      const targetLen = Math.max(1, Math.round(repRaw.length / ratio));
      repData = new Float32Array(targetLen);
      for (let i = 0; i < targetLen; i++) {
        const srcPos = i * ratio;
        const idx0 = Math.floor(srcPos);
        const frac = srcPos - idx0;
        const idx1 = Math.min(repRaw.length - 1, idx0 + 1);
        repData[i] = (repRaw[idx0] || 0) * (1 - frac) + (repRaw[idx1] || 0) * frac;
      }
    } else {
      repData = repRaw;
    }

    const startIdx = Math.max(0, Math.min(origData.length, Math.round(startSec * sr)));
    const endIdx = Math.max(startIdx, Math.min(origData.length, Math.round(endSec * sr)));
    const fadeSamples = Math.min(Math.round(sr * 0.02), Math.floor(repData.length / 4));

    const outLen = startIdx + repData.length + (origData.length - endIdx);
    const out = new Float32Array(outLen);
    out.set(origData.subarray(0, startIdx), 0);
    out.set(repData, startIdx);
    out.set(origData.subarray(endIdx), startIdx + repData.length);

    for (let i = 0; i < fadeSamples; i++) {
      const t = i / Math.max(1, fadeSamples);
      const idx = startIdx + i;
      if (idx < out.length) {
        out[idx] = out[idx] * t + (origData[startIdx + i] || 0) * (1 - t);
      }
      const tailIdx = startIdx + repData.length - fadeSamples + i;
      if (tailIdx >= 0 && tailIdx < out.length) {
        out[tailIdx] = out[tailIdx] * (1 - t) + (origData[endIdx - fadeSamples + i] || 0) * t;
      }
    }

    const blob = encodeFloat32ToWavBlob([out], sr);
    const url = URL.createObjectURL(blob);
    return {
      url,
      durationSeconds: Number((out.length / sr).toFixed(2)),
      fileSizeBytes: blob.size,
    };
  } finally {
    await ctx.close();
  }
}

export async function getWavDurationSeconds(audioUrl: string): Promise<number> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const arr = await (await fetch(audioUrl)).arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    return Number(decoded.duration.toFixed(2));
  } catch {
    return 0;
  } finally {
    await ctx.close();
  }
}

export async function downloadCombinedFormattedAudio(
  audioUrls: string[],
  filenameBase: string,
  format: 'wav' | 'mp3'
): Promise<void> {
  if (audioUrls.length === 0) return;
  if (audioUrls.length === 1) {
    await downloadFormattedAudio(audioUrls[0], filenameBase, format);
    return;
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decodedBuffers: AudioBuffer[] = [];
    for (const url of audioUrls) {
      const arr = await (await fetch(url)).arrayBuffer();
      decodedBuffers.push(await ctx.decodeAudioData(arr.slice(0)));
    }
    const sampleRate = decodedBuffers[0]?.sampleRate || 24000;
    const totalLength = decodedBuffers.reduce((sum, b) => sum + b.length, 0);
    const merged = new Float32Array(totalLength);
    let offset = 0;
    for (const buf of decodedBuffers) {
      const ch = buf.getChannelData(0);
      merged.set(ch, offset);
      offset += ch.length;
    }

    const combinedBuf = ctx.createBuffer(1, totalLength, sampleRate);
    combinedBuf.copyToChannel(merged, 0);
    const blob =
      format === 'mp3'
        ? encodeAudioBufferToMp3Blob(combinedBuf)
        : encodeAudioBufferToWavBlob(combinedBuf);
    const outUrl = URL.createObjectURL(blob);
    downloadAudioUrl(outUrl, `${filenameBase}.${format}`);
    window.setTimeout(() => URL.revokeObjectURL(outUrl), 5000);
  } finally {
    await ctx.close();
  }
}

