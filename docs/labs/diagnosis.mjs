import { el } from './ui.mjs';
import { cases, frames, width, height, heldOut } from '../lib/diagnosis.mjs';

async function readImage(name) {
  const image = new Image();
  image.src = new URL('../lab/diagnosis/' + name, import.meta.url).href;
  await image.decode();
  const context = el('canvas', { width, height }).getContext('2d');
  // どちらも同じ保持視点。長辺300pxにそろえ、皿を含む縦方向の区間だけを使う。
  context.drawImage(image, 0, -90, width, 300);
  return context.getImageData(0, 0, width, height).data;
}

function choices(labels, title, onChange) {
  const group = el('div');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', title);
  labels.forEach((label, index) => {
    const button = el('button', { type: 'button' }, label);
    button.addEventListener('click', () => onChange(index));
    group.append(button);
  });
  return { group, mark(active) {
    Array.from(group.children).forEach((button, index) => button.setAttribute('aria-pressed', index === active));
  } };
}

export async function mount(root) {
  const status = el('p', { className: 'fine' }, '写真を読み込んでいます…');
  root.append(status);
  let teacher, brush;
  try {
    [teacher, brush] = await Promise.all([readImage('reference.png'), readImage('brush-500.png')]);
  } catch {
    status.setAttribute('role', 'alert');
    status.textContent = '写真を読み込めませんでした。接続を確認してページを再読み込みしてください。';
    return;
  }

  let selected = 0, view = 1;
  const symptoms = choices(cases.map((item, i) => `0${i + 1}　${item.title}`), '症状', choose);
  symptoms.group.className = 'symptoms';
  const labels = ['教師画像', '再現画像', '誤差マップ'];
  const views = choices(labels, '大きく表示する画像', index => { view = index; draw(); });
  views.group.className = 'views';
  const previews = Array.from(views.group.children, button => {
    const thumb = el('canvas', { width, height });
    thumb.setAttribute('aria-hidden', 'true');
    button.prepend(thumb);
    return thumb.getContext('2d');
  });
  const main = el('canvas', { width, height });
  main.setAttribute('role', 'img');
  const slider = el('input', { type: 'range', min: 0, max: 5, step: 1 });
  const parameter = el('span'), value = el('output');
  const trend = el('div', { className: 'trend' }, ...heldOut.map((psnr, i) => {
    const mark = el('span');
    // 縦軸は23.5〜24.5 dB。選んだ時点の点と、実測値を一緒に強調する。
    mark.style.bottom = (psnr - 23.5) * 100 + '%';
    return el('div', {}, psnr.toFixed(2), el('div', {}, mark), ((i + 1) * 5) + '千回');
  }));
  trend.setAttribute('aria-label', '保持視点の平均PSNR（dB）');
  const description = el('p', { className: 'clue' });
  const source = el('p', { className: 'fine' });
  const cause = el('p'), tasks = el('div');
  const done = cases.map(() => [false, false]);
  const checks = el('details', { className: 'checks', open: true },
    el('summary', {}, '原因と対処を確認する'), cause, tasks);

  function draw() {
    const item = cases[selected], level = Number(slider.value);
    const { render, error } = frames(teacher, brush, item.id, level);
    const data = [teacher, render, error];
    views.mark(view);
    previews.forEach((ctx, i) => ctx.putImageData(new ImageData(data[i], width, height), 0, 0));
    main.getContext('2d').putImageData(new ImageData(data[view], width, height), 0, 0);
    main.setAttribute('aria-label', item.title + '　' + labels[view]);
    value.textContent = item.value ? item.value(level) : level + ' / 5';
    slider.setAttribute('aria-valuetext', value.textContent);
    trend.hidden = item.id !== 'overfit';
    if (!trend.hidden) Array.from(trend.children).forEach((point, i) => point.classList.toggle('current', i === level));
    source.textContent = item.id === 'detail'
      ? '保持視点の写真とBrushの描画を同じ大きさにそろえて比較する。'
      : '再現画像は写真に症状を加えた模式図。';
    if (view === 0) source.textContent = '教師画像は学習から外した一枚。全症状で共通の比較基準だ。';
    if (view === 2) source.textContent += ' 誤差はRGBの絶対差の平均を4倍したもの。白いほど差が大きい。';
  }

  function choose(index) {
    selected = index;
    const item = cases[index];
    checks.open = true;
    symptoms.mark(index);
    view = 1;
    slider.value = 5;
    parameter.textContent = item.label;
    slider.setAttribute('aria-label', item.label);
    description.textContent = item.clue;
    cause.textContent = item.cause;
    tasks.replaceChildren(...[item.check, item.fix].map((text, i) => {
      const box = el('input', { type: 'checkbox', checked: done[index][i] });
      box.addEventListener('change', () => { done[index][i] = box.checked; });
      return el('label', {}, box, text);
    }));
    draw();
  }

  slider.addEventListener('input', draw);
  root.replaceChildren(symptoms.group, el('div', { className: 'comparison' }, main, views.group),
    el('label', { className: 'parameter' }, parameter, value, slider), trend, description, source, checks);
  choose(0);
}
