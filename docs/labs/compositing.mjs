import { gaussianWeight, composite } from '../lib/gaussian.mjs';
import { el, slider, choice, pixels, theme, onTheme, ACCENT_RGB, SECOND_RGB } from './ui.mjs';

const colors = { a: ACCENT_RGB, b: SECOND_RGB };

export function mount(root) {
  const view = pixels(640, 320, '色の違う二つのGaussian AとBの合成。中央の十字は値を読み取る画素。');
  const sx = slider('Aの横の標準偏差', { min: 15, max: 85, value: 55 });
  const sy = slider('Aの縦の標準偏差', { min: 15, max: 75, value: 28 });
  const angle = slider('Aの回転', { min: -90, max: 90, value: 20, format: v => `${v}°` });
  const alpha = slider('Aのピーク不透明度', { min: 0, max: 1, step: 0.05, value: 0.5, format: v => v.toFixed(2) });
  const beta = slider('Bのピーク不透明度', { min: 0, max: 1, step: 0.05, value: 0.5, format: v => v.toFixed(2) });
  const front = choice('前後関係', { a: 'Aが手前', b: 'Bが手前' });
  // 十字の一画素を拡大して、手前・奥・背景の取り分を同じ順に並べる。
  const shares = [el('span'), el('span'), el('span')];
  const bar = el('div', { className: 'shares' }, ...shares);
  bar.setAttribute('aria-hidden', 'true');
  const readout = el('pre', { className: 'lab-readout' });
  readout.setAttribute('aria-live', 'polite');
  const rgb = new Float32Array(640 * 320 * 3);

  function draw() {
    const c = theme();
    const a = { cx: 275, cy: 160, sx: sx.value, sy: sy.value, angle: angle.value * Math.PI / 180 };
    const b = { cx: 360, cy: 160, sx: 52, sy: 42, angle: -20 * Math.PI / 180 };
    const samples = (x, y) => {
      const list = [
        { name: 'A', rgb: colors.a, alpha: alpha.value * gaussianWeight(x, y, a) },
        { name: 'B', rgb: colors.b, alpha: beta.value * gaussianWeight(x, y, b) },
      ];
      return front.value === 'b' ? list.reverse() : list;
    };
    for (let y = 0; y < 320; y += 1) {
      for (let x = 0; x < 640; x += 1) rgb.set(composite(samples(x + 0.5, y + 0.5), c.background).rgb, (y * 640 + x) * 3);
    }
    view.put(rgb);
    const g = view.context;
    g.strokeStyle = c.ink;
    g.lineWidth = 1.5;
    g.beginPath();
    const x = 320.5, y = 160.5;
    g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6);
    g.stroke();
    const [first, second] = samples(x, y);
    const center = composite([first, second], c.background);
    const w1 = first.alpha, w2 = (1 - first.alpha) * second.alpha, w3 = 1 - center.alpha;
    const labels = [first.name, second.name, '背景'];
    const fills = [first.rgb, second.rgb, c.background];
    [w1, w2, w3].forEach((weight, i) => {
      const part = shares[i];
      part.style.flexGrow = weight;
      part.style.background = `rgb(${fills[i].map(v => Math.round(v * 255)).join(' ')})`;
      part.style.color = i === 2 ? c.ink : labels[i] === 'A' ? '#141413' : '#fff';
      part.textContent = weight < (i === 2 ? 0.12 : 0.06) ? '' : labels[i];
    });
    readout.textContent = `十字の画素の配分  手前${first.name} ${w1.toFixed(3)} ＋ 奥${second.name} ${w2.toFixed(3)} ＋ 背景 ${w3.toFixed(3)} ≈ 1\n合成不透明度 ${center.alpha.toFixed(3)} ／ RGB ${center.rgb.map(v => v.toFixed(3)).join(', ')}`;
  }

  root.append(el('div', { className: 'lab-frame' }, view.node), bar, readout,
    el('div', { className: 'controls' }, front.root, angle.root, sx.root, sy.root, alpha.root, beta.root));
  [sx, sy, angle, alpha, beta, front].forEach(control => control.input.addEventListener('input', draw));
  onTheme(draw);
  draw();
}
