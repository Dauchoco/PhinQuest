import { encodeWav } from './wav';
import { hasSpeech, MAX_RECORD_MS } from './voice';
import { resampleTo16kMono } from './decode';
import { micErrorMessage } from './micErrors';

export type RecordOutcome =
  | { kind: 'ok'; wav: Blob; opus: Blob; durationSec: number }
  | { kind: 'no-speech' }
  | { kind: 'mic-error'; message: string };

const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('tap', Tap);`;

/**
 * Ghi âm ngay. Dừng khi signal.abort() (nút "Xong") hoặc tới MAX_RECORD_MS.
 * Không tự dừng khi im lặng. Không có tiếng nói → { kind: 'no-speech' }.
 */
export async function recordUtterance(opts: { signal: AbortSignal; onLevel?: (rms: number) => void }): Promise<RecordOutcome> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
  } catch (e) {
    return { kind: 'mic-error', message: micErrorMessage(e) };
  }
  const ctx = new AudioContext();
  const chunks: Float32Array<ArrayBuffer>[] = [];
  const frameRms: number[] = [];
  const frameLen = Math.round(ctx.sampleRate * 0.02);
  let acc = 0;
  let accN = 0;
  let trackEnded = false;
  const started = performance.now();
  try {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const src = ctx.createMediaStreamSource(stream);
    const tap = new AudioWorkletNode(ctx, 'tap');
    tap.port.onmessage = (ev: MessageEvent<Float32Array<ArrayBuffer>>) => {
      const d = ev.data;
      chunks.push(d);
      for (let i = 0; i < d.length; i++) {
        acc += d[i] * d[i];
        if (++accN === frameLen) {
          const rms = Math.sqrt(acc / accN);
          frameRms.push(rms);
          opts.onLevel?.(rms);
          acc = 0;
          accN = 0;
        }
      }
    };
    src.connect(tap);
    const mr = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '' });
    const opusParts: Blob[] = [];
    mr.ondataavailable = (e) => { if (e.data.size) opusParts.push(e.data); };
    const mrStopped = new Promise<void>((r) => { mr.onstop = () => r(); });
    mr.start();

    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, MAX_RECORD_MS);
      const finish = () => { clearTimeout(timer); resolve(); };
      if (opts.signal.aborted) finish();
      opts.signal.addEventListener('abort', finish, { once: true });
      stream.getAudioTracks().forEach((t) => t.addEventListener('ended', () => { trackEnded = true; finish(); }, { once: true }));
    });

    if (mr.state !== 'inactive') mr.stop();
    await mrStopped;
    src.disconnect();
    tap.disconnect();

    if (!hasSpeech(frameRms)) {
      return trackEnded
        ? { kind: 'mic-error', message: 'Micro vừa bị ngắt. Hãy cắm lại micro rồi thử lại.' }
        : { kind: 'no-speech' };
    }
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const buf = new AudioBuffer({ length: Math.max(1, total), numberOfChannels: 1, sampleRate: ctx.sampleRate });
    let off = 0;
    for (const c of chunks) { buf.copyToChannel(c, 0, off); off += c.length; }
    const pcm16k = await resampleTo16kMono(buf);
    return {
      kind: 'ok',
      wav: encodeWav(pcm16k, 16000),
      opus: new Blob(opusParts, { type: mr.mimeType || 'audio/webm' }),
      durationSec: (performance.now() - started) / 1000,
    };
  } catch (e) {
    return { kind: 'mic-error', message: micErrorMessage(e) };
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  }
}
