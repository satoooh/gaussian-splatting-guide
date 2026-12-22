// 1行 = 位置3、ロジット1、対数スケール3、回転4、DC3、RGBごとに高次SH15。
export const STRIDE = 59;

export function prepare(data) {
  if (!data.length || data.length % STRIDE || !data.every(Number.isFinite)) throw new Error('粒のデータが不正です。');
  const count = data.length / STRIDE;
  const scores = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const j = i * STRIDE;
    // 体積に比例する量と不透明度の積。画面での重要度そのものではない。
    scores[i] = Math.exp(data[j + 4] + data[j + 5] + data[j + 6]) / (1 + Math.exp(-data[j + 3]));
  }
  const order = Uint32Array.from(scores, (_, i) => i).sort((i, j) => scores[j] - scores[i]);
  const rank = new Uint32Array(count);
  order.forEach((index, position) => { rank[index] = position; });
  return { data, count, rank };
}

export function compress(model, degree, bits, prune) {
  const { count, data, rank } = model;
  const keep = count - Math.round(count * prune / 100);
  const columns = Array.from({ length: 14 }, (_, i) => i);
  for (let c = 0; c < 3; c++) {
    for (let k = 1; k < (degree + 1) ** 2; k++) columns.push(14 + 15 * c + k - 1);
  }
  // 描画側では削った係数を0に戻す。深度が同じ粒の順序を変えない。
  const rows = new Float32Array(keep * STRIDE);
  for (let i = 0, out = 0; i < count; i++) {
    if (rank[i] >= keep) continue;
    for (const col of columns) rows[out + col] = data[i * STRIDE + col];
    out += STRIDE;
  }
  const length = keep * columns.length;
  if (bits === 32) return { rows, bytes: length * 4 };

  // 列ごとに最小値と最大値を各4バイトで保存。4ビットなら2個を1バイトに詰める。
  const ranges = new Float32Array(columns.length * 2);
  const packed = bits === 16 ? new Uint16Array(length) : new Uint8Array(Math.ceil(length * bits / 8));
  let at = 0;
  for (const [i, col] of columns.entries()) {
    let lo = Infinity, hi = -Infinity;
    for (let j = col; j < rows.length; j += STRIDE) {
      lo = Math.min(lo, rows[j]);
      hi = Math.max(hi, rows[j]);
    }
    ranges[2 * i] = lo;
    ranges[2 * i + 1] = hi;
    const step = (hi - lo) / (2 ** bits - 1);
    for (let j = col; j < rows.length; j += STRIDE) {
      const n = step ? Math.round((rows[j] - lo) / step) : 0;
      if (bits === 4) packed[at >> 1] |= n << ((at & 1) * 4);
      else packed[at] = n;
      at++;
    }
  }
  at = 0;
  for (const [i, col] of columns.entries()) {
    const lo = ranges[2 * i], step = (ranges[2 * i + 1] - lo) / (2 ** bits - 1);
    for (let j = col; j < rows.length; j += STRIDE) {
      const n = bits === 4 ? (packed[at >> 1] >> ((at & 1) * 4)) & 15 : packed[at];
      rows[j] = lo + n * step;
      at++;
    }
  }
  return { rows, bytes: packed.byteLength + ranges.byteLength };
}

// 表示時と同じく各色を0〜1に収める。8ビットへの丸めは含めない。
export function psnr(a, b) {
  const clip = v => Math.max(0, Math.min(1, v));
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (clip(a[i]) - clip(b[i])) ** 2;
  return -10 * Math.log10(sum / a.length);
}
