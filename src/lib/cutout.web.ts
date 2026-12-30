import type { Cutout } from './cutout';

// Same model and same steps as modules/cutout (Kotlin): keep both in step.
// U²-Net p, Apache-2.0, https://github.com/xuebinqin/U-2-Net
const N = 320;
const MAX = 900;
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';

type Ort = {
  env: { wasm: { wasmPaths: string; numThreads: number } };
  Tensor: new (type: string, data: Float32Array, dims: number[]) => unknown;
  InferenceSession: { create(model: string): Promise<{ inputNames: string[]; outputNames: string[]; run(feeds: object): Promise<Record<string, { data: Float32Array }>> }> };
};

let session: ReturnType<Ort['InferenceSession']['create']> | undefined;
let ort: Ort;

/** Loaded on the first photo only: the runtime is ~12 MB. */
async function load() {
  if (!(globalThis as any).ort)
    await new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = `${ORT}ort.wasm.min.js`;
      s.crossOrigin = 'anonymous';
      s.onload = ok;
      s.onerror = () => ko(new Error('ort'));
      document.head.append(s);
    });
  ort = (globalThis as any).ort;
  ort.env.wasm.wasmPaths = ORT;
  ort.env.wasm.numThreads = 1; // threads need headers GitHub Pages can't send
  return ort.InferenceSession.create(`${process.env.EXPO_BASE_URL ?? ''}/model/u2netp.onnx`);
}

const pixels = (img: CanvasImageSource, w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(img, 0, 0, w, h);
  return { c, x, d: x.getImageData(0, 0, w, h) };
};

export async function cutout(uri: string): Promise<Cutout | null> {
  try {
    session ??= load();
    const s = await session;
    const img = new Image();
    img.src = uri;
    await img.decode();
    const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k);
    const h = Math.round(img.naturalHeight * k);

    const small = pixels(img, N, N).d.data;
    let top = 1;
    for (let i = 0; i < small.length; i++) if (i % 4 < 3 && small[i] > top) top = small[i];
    const input = new Float32Array(3 * N * N);
    for (let i = 0; i < N * N; i++)
      for (let c = 0; c < 3; c++) input[c * N * N + i] = (small[i * 4 + c] / top - [0.485, 0.456, 0.406][c]) / [0.229, 0.224, 0.225][c];
    const mask = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, N, N]) }))[s.outputNames[0]].data;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < N * N; i++) {
      lo = Math.min(lo, mask[i]);
      hi = Math.max(hi, mask[i]);
    }

    const full = pixels(img, w, h);
    const px = full.d.data;
    const bins = new Map<number, number[]>();
    let [x0, y0, x1, y1, solid] = [w, h, 0, 0, 0];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        // bilinear read of the 320×320 mask, then a firmer edge
        const u = Math.min(N - 1.001, (x / w) * N);
        const v = Math.min(N - 1.001, (y / h) * N);
        const [iu, iv] = [u | 0, v | 0];
        const [fu, fv] = [u - iu, v - iv];
        const m = iv * N + iu;
        const raw = (mask[m] * (1 - fu) + mask[m + 1] * fu) * (1 - fv) + (mask[m + N] * (1 - fu) + mask[m + N + 1] * fu) * fv;
        const e = Math.max(0, Math.min(1, ((raw - lo) / (hi - lo) - 0.3) / 0.45));
        const a = e * e * (3 - 2 * e);
        const o = (y * w + x) * 4;
        px[o + 3] = a * 255;
        if (a > 0.5) {
          solid++;
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
        if (a > 0.95) {
          const b = ((px[o] >> 5) << 6) | ((px[o + 1] >> 5) << 3) | (px[o + 2] >> 5);
          const n = bins.get(b) ?? [0, 0, 0, 0];
          n[0]++;
          for (let c = 0; c < 3; c++) n[c + 1] += px[o + c];
          bins.set(b, n);
        }
      }
    if (solid < w * h * 0.02 || !bins.size) return null;
    full.x.putImageData(full.d, 0, 0);
    const [cw, ch] = [x1 - x0 + 1, y1 - y0 + 1];
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    out.getContext('2d')!.drawImage(full.c, -x0, -y0);
    const best = [...bins.values()].reduce((p, n) => (n[0] > p[0] ? n : p));
    const hex = `#${[1, 2, 3].map((c) => Math.round(best[c] / best[0]).toString(16).padStart(2, '0')).join('')}`;

    const solidAt = (x: number, y: number) => px[((y0 + Math.floor(y * (ch - 1))) * w + x0 + Math.floor(x * (cw - 1))) * 4 + 3] > 127;
    const spread = (y: number) => {
      let a = 1;
      let b = 0;
      for (let x = 0; x <= 1; x += 0.01)
        if (solidAt(x, y)) {
          a = Math.min(a, x);
          b = Math.max(b, x);
        }
      return Math.max(0, b - a);
    };
    let empty = 0;
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (!solidAt(0.4 + x * 0.02, 0.8 + y * 0.018)) empty++;
    const taper = spread(0.85) / Math.max(0.01, ...[0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45].map(spread));
    return { uri: out.toDataURL('image/png'), width: cw, height: ch, hex, gap: empty / 100, taper };
  } catch {
    session = undefined; // offline on the first try: load again next time
    return null;
  }
}
