/**
 * Lightweight Web Audio poetic rhythm / aruz cadence pulse engine.
 * Lets poets and narrators hear a soft organic tombak/woodblock beat
 * aligned to classic Persian meters (6/8, 4/4, 3/4) or English poetic feet.
 */

export type MeterSignature = '6/8' | '4/4' | '3/4' | '2/4';

export interface LiteraryBeatHandle {
  stop: () => void;
}

export function resolveSignatureFromMeter(meterId?: string, category?: string): MeterSignature {
  const id = (meterId || '').toLowerCase();
  if (
    id.includes('hazaj') ||
    id.includes('mujtathth') ||
    id.includes('mudari') ||
    id.includes('rubai') ||
    id.includes('do_bayti') ||
    id.includes('ghazal')
  ) {
    return '6/8';
  }
  if (id.includes('mutaqarib') || id.includes('anapestic') || id.includes('dactylic')) {
    return '3/4';
  }
  if (id.includes('ramal') || id.includes('khafif') || id.includes('iambic')) {
    return '4/4';
  }
  if (category === 'poetry') return '6/8';
  return '4/4';
}

export function startLiteraryBeatPulse(opts: {
  bpm: number;
  signature: MeterSignature;
  onBeatTick?: (step: number, totalSteps: number) => void;
}): LiteraryBeatHandle {
  const safeBpm = Math.max(48, Math.min(140, Math.round(opts.bpm || 76)));
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  void ctx.resume().catch(() => {});

  const totalSteps =
    opts.signature === '6/8' ? 6 : opts.signature === '3/4' ? 3 : opts.signature === '2/4' ? 2 : 4;
  const stepMs =
    opts.signature === '6/8'
      ? Math.round(((60 / safeBpm) * 1000) / 2)
      : Math.round((60 / safeBpm) * 1000);

  let step = 0;
  let stopped = false;

  const triggerStep = () => {
    if (stopped) return;
    const now = ctx.currentTime;
    const isStrong = step === 0;
    const isSecondary =
      (opts.signature === '6/8' && step === 3) ||
      (opts.signature === '4/4' && step === 2);

    // Warm organic tombak-like membrane downbeat + gentle woodblock subdivision
    if (isStrong || isSecondary) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isStrong ? 128 : 162, now);
      osc.frequency.exponentialRampToValueAtTime(isStrong ? 56 : 82, now + 0.14);
      gain.gain.setValueAtTime(isStrong ? 0.24 : 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    opts.onBeatTick?.(step, totalSteps);
    step = (step + 1) % totalSteps;
  };

  triggerStep();
  const timer = window.setInterval(triggerStep, stepMs);

  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timer);
      void ctx.close().catch(() => {});
    },
  };
}
