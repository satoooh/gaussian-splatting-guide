import { el, pixels, slider, choice, toggle } from './ui.mjs';
import { drawScene, orbit, SCENES, setCovariance, sceneBuffers } from './real3d.mjs';
import { basis } from './sh.mjs';
import { STRIDE, prepare, compress, psnr } from '../lib/quantize.mjs';

const width = 320, height = 256;
const camera = orbit(SCENES.bowl.view, 23 * Math.PI / 180, 52 * Math.PI / 180, 2.2);

function render(rows) {
  const count = rows.length / STRIDE;
  const pos = new Float32Array(count * 3), cov = new Float32Array(count * 6), rgba = new Float32Array(count * 4);
  const sh = new Float64Array(16);
  for (let i = 0; i < count; i++) {
    const j = i * STRIDE;
    const x = rows[j] - camera.eye[0], y = rows[j + 1] - camera.eye[1], z = rows[j + 2] - camera.eye[2];
    const norm = Math.hypot(x, y, z) || 1;
    basis(x / norm, y / norm, z / norm, sh);
    for (let c = 0; c < 3; c++) {
      pos[3 * i + c] = rows[j + c];
      let color = 0.5 + rows[j + 11 + c] * sh[0];
      for (let k = 1; k < 16; k++) color += rows[j + 13 + 15 * c + k] * sh[k];
      rgba[4 * i + c] = Math.max(0, color);
    }
    rgba[4 * i + 3] = 1 / (1 + Math.exp(-rows[j + 3]));
    setCovariance(cov, i, rows[j + 7], rows[j + 8], rows[j + 9], rows[j + 10],
      Math.exp(rows[j + 4]), Math.exp(rows[j + 5]), Math.exp(rows[j + 6]));
  }
  const rgb = new Float32Array(width * height * 3);
  drawScene({ count, pos, cov, rgba, work: sceneBuffers(count) }, camera, rgb,
    new Float32Array(width * height), width, height, width * 0.9, [0.95, 0.95, 0.94]);
  return rgb;
}

export async function mount(root) {
  const status = el('p', { className: 'fine' }, '料理のモデルを読み込み中…（4.915 MB）');
  root.append(status);
  let model;
  try {
    const response = await fetch(new URL('../lab/quantize/bowl-2000.f32', import.meta.url));
    if (!response.ok) throw new Error(response.statusText);
    model = prepare(new Float32Array(await response.arrayBuffer()));
  } catch {
    status.textContent = '料理のモデルを取得できませんでした。';
    const retry = el('button', { type: 'button' }, 'もう一度読み込む');
    retry.onclick = () => { root.replaceChildren(); mount(root); };
    root.append(retry);
    return;
  }

  const degree = slider('SHの次数', { min: 0, max: 3, value: 3 });
  const bits = choice('一つの値に使うビット数', { 4: '4 bit', 8: '8 bit', 16: '16 bit', 32: '32 bit（元の精度）' }, '8');
  const prune = slider('粒を削る割合', { min: 0, max: 95, step: 5, value: 0, format: n => n + '%' });
  const difference = toggle('差を8倍にして見る');
  const reset = el('button', { type: 'button' }, '元に戻す');
  const original = pixels(width, height, '圧縮前の料理');
  const preview = pixels(width, height, '圧縮後の料理または元の画像との差');
  const baseline = render(model.data);
  original.put(baseline);
  const caption = el('figcaption');
  const figure = (image, label) => el('figure', {}, image.node, label);
  const readout = el('div', { className: 'q-results' });
  readout.setAttribute('aria-live', 'polite');
  const bar = el('div', { className: 'q-bar' });
  const metric = (label, value) => el('div', {}, el('small', {}, label), el('strong', {}, value));
  let current, frame;

  function paint() {
    const clip = v => Math.max(0, Math.min(1, v));
    preview.put(difference.value ? current.map((v, i) => 8 * Math.abs(clip(v) - clip(baseline[i]))) : current);
    caption.textContent = difference.value ? '差の絶対値 × 8' : '圧縮後';
  }

  function update() {
    const { rows, bytes } = compress(model, degree.value, Number(bits.value), prune.value);
    current = render(rows);
    const quality = psnr(baseline, current);
    const ratio = 100 * bytes / model.data.byteLength;
    bar.style.width = ratio + '%';
    readout.replaceChildren(metric('データ量', (bytes / 1e6).toFixed(3) + ' MB'),
      metric('元の容量比', ratio.toFixed(1) + '%'), metric('残った粒', (rows.length / STRIDE).toLocaleString('ja-JP')),
      metric('元の描画とのPSNR', Number.isFinite(quality) ? quality.toFixed(2) + ' dB' : '差なし'));
    paint();
  }

  for (const control of [degree, bits, prune]) control.input.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  });
  difference.input.addEventListener('change', paint);
  reset.onclick = () => {
    degree.value = 3;
    bits.input.value = '32';
    prune.value = 0;
    difference.input.checked = false;
    update();
  };
  root.replaceChildren(
    el('div', { className: 'lab-pair' }, figure(original, el('figcaption', {}, '元の描画　4.915 MB')), figure(preview, caption)),
    readout, el('div', { className: 'q-track' }, bar),
    el('div', { className: 'controls' }, bits.root, degree.root, prune.root, difference.root),
    reset,
    el('p', { className: 'fine' }, '料理の2,000反復時点、20,825粒。32 bitは元の値を保ち、ほかは各列の最小値から最大値まで等間隔に丸める。粒は体積と不透明度の積が小さい順に削る。'),
    el('p', { className: 'fine' }, '容量は残した値と各列の上下限の合計。32 bitでは上下限を持たない。PSNRは同じ視点の320×256画素で比較する。'),
  );
  update();
}
