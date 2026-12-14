import { encodeFloat32ToWavBlob } from './audio';

export interface PreparedAudioResult {
  blob: Blob;
  base64: string;
  mimeType: string;
  durationSeconds: number;
  previewUrl: string;
  label: string;
  name: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function mixDownAndResampleMono(
  decoded: AudioBuffer,
  targetRate = 16000
): Float32Array {
  const srcLen = decoded.length;
  const mono = new Float32Array(srcLen);
  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    const chData = decoded.getChannelData(ch);
    for (let i = 0; i < srcLen; i++) {
      mono[i] += chData[i] / decoded.numberOfChannels;
    }
  }
  if (decoded.sampleRate === targetRate) return mono;

  const ratio = decoded.sampleRate / targetRate;
  const dstLen = Math.max(1, Math.round(srcLen / ratio));
  const out = new Float32Array(dstLen);
  for (let i = 0; i < dstLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    const i1 = Math.min(srcLen - 1, i0 + 1);
    out[i] = mono[i0] * (1 - frac) + mono[i1] * frac;
  }
  return out;
}

export async function convertAudioBlobToWav(
  blob: Blob,
  targetRate = 16000
): Promise<{
  blob: Blob;
  url: string;
  base64: string;
  mimeType: string;
  durationSeconds: number;
}> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const arr = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    const mono = mixDownAndResampleMono(decoded, targetRate);
    const wavBlob = encodeFloat32ToWavBlob([mono], targetRate);
    const wavArr = await wavBlob.arrayBuffer();
    const url = URL.createObjectURL(wavBlob);
    return {
      blob: wavBlob,
      url,
      base64: arrayBufferToBase64(wavArr),
      mimeType: 'audio/wav',
      durationSeconds: Number((mono.length / targetRate).toFixed(2)),
    };
  } finally {
    await ctx.close();
  }
}

export async function prepareMediaFileForApi(
  file: File,
  targetRate = 16000
): Promise<PreparedAudioResult> {
  try {
    const wav = await convertAudioBlobToWav(file, targetRate);
    return {
      blob: wav.blob,
      base64: wav.base64,
      mimeType: 'audio/wav',
      durationSeconds: wav.durationSeconds,
      previewUrl: wav.url,
      label: file.name,
      name: file.name,
    };
  } catch {
    const arr = await file.arrayBuffer();
    const previewUrl = URL.createObjectURL(file);
    return {
      blob: file,
      base64: arrayBufferToBase64(arr),
      mimeType: file.type || 'audio/mp3',
      durationSeconds: 0,
      previewUrl,
      label: file.name,
      name: file.name,
    };
  }
}

export async function prepareCompactAudioUrlBase64(
  audioUrl: string,
  targetRate = 8000
): Promise<{ base64: string; mimeType: string; byteLength: number }> {
  const res = await fetch(audioUrl);
  const blob = await res.blob();
  const wav = await convertAudioBlobToWav(blob, targetRate);
  return {
    base64: wav.base64,
    mimeType: wav.mimeType,
    byteLength: wav.blob.size,
  };
}
