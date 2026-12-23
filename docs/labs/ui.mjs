export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// note用の静止画は、本文が語る状態を撮る。?回転=60 のように、操作部品の名前で最初の値を渡せる。
const given = new URLSearchParams(globalThis.location?.search ?? '');

export function slider(label, { min, max, step = 1, value, format = v => v }) {
  const output = el('output');
  const input = el('input', { type: 'range', min, max, step, value: given.get(label) ?? value });
  const sync = () => { output.textContent = format(Number(input.value)); };
  input.addEventListener('input', sync);
  sync();
  return {
    root: el('label', {}, el('span', {}, label, ' ', output), input), input,
    get value() { return Number(input.value); },
    set value(next) { input.value = next; sync(); },
  };
}

export function choice(label, options, value = Object.keys(options)[0]) {
  const input = el('select', {}, ...Object.entries(options).map(([value, text]) => el('option', { value }, text)));
  const requested = given.get(label);
  input.value = Object.hasOwn(options, requested) ? requested : value;
  return { root: el('label', {}, label, input), input, get value() { return input.value; } };
}

export function toggle(label, checked = false) {
  const input = el('input', { type: 'checkbox', checked: given.has(label) ? given.get(label) === '1' : checked });
  return { root: el('label', { className: 'lab-toggle' }, input, el('span', {}, label)), input, get value() { return input.checked; } };
}

// 論理サイズで描けるcanvas。高密度ディスプレイでは内部解像度だけ上げる。
export function canvas(width, height, label) {
  const node = el('canvas', { width, height });
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', label);
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  node.width = width * ratio;
  node.height = height * ratio;
  const context = node.getContext('2d');
  context.scale(ratio, ratio);
  return { node, context, width, height };
}

// 画素を直接書くcanvas。拡大しても画素の境界が見える。
export function pixels(width, height, label) {
  const node = el('canvas', { width, height });
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', label);
  const context = node.getContext('2d');
  const image = context.createImageData(width, height);
  image.data.fill(255);
  return { node, context, image, width, height, put(rgb) {
    for (let p = 0; p < width * height; p += 1) {
      for (let c = 0; c < 3; c += 1) image.data[p * 4 + c] = Math.round(Math.min(1, Math.max(0, rgb[p * 3 + c])) * 255);
    }
    context.putImageData(image, 0, 0);
  } };
}

// SH・合成・3Dの入力色は、図の配色から独立させる。
export const ACCENT_RGB = [0.96, 0.72, 0.04];
export const SECOND_RGB = [0.18, 0.36, 0.92];

// site.css と同じ紙色を、直接描画する画素にも使う。
export const LIGHT = {
  paper: '#f4f4f1', ink: '#141413', muted: '#747470', line: '#cecec9',
  background: [244 / 255, 244 / 255, 241 / 255],
  accent: '#ebb024', blue: '#245c93', warm: '#b65732',
};
export const DARK = {
  paper: '#191918', ink: '#f4f4f1', muted: '#bcbcb7', line: '#494946',
  background: [25 / 255, 25 / 255, 24 / 255],
  accent: '#ffd26b', blue: '#93bde5', warm: '#f59c78',
};
const dark = matchMedia('(prefers-color-scheme: dark)');
export const theme = () => dark.matches ? DARK : LIGHT;
export const onTheme = draw => dark.addEventListener('change', draw);

export function arrow(context, x1, y1, x2, y2) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.lineTo(x2 - 9 * Math.cos(angle - 0.4), y2 - 9 * Math.sin(angle - 0.4));
  context.moveTo(x2, y2);
  context.lineTo(x2 - 9 * Math.cos(angle + 0.4), y2 - 9 * Math.sin(angle + 0.4));
  context.stroke();
}
