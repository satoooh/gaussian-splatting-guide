import { el, slider, canvas, theme, onTheme } from './ui.mjs';
import { partition, groupScores } from '../lib/research.mjs';

const groups = ['学習に使用', '新しい視点', '時刻の補間', '新しい視点と時刻'];
const counts = [960, 120, 240, 30];

export function mount(root) {
  const view = canvas(640, 350, '27台のカメラと50時刻の表。選択した条件に当てはまる全画像が黄色になる。');
  const camera = slider('カメラ番号', { min: 0, max: 26, value: 14 });
  const frame = slider('フレーム番号', { min: 0, max: 49, value: 22 });
  const readout = el('pre', { className: 'lab-readout' });
  const buttons = [[14, 23], [15, 22], [14, 22]].map(([c, t], i) => {
    const button = el('button', { type: 'button' }, groups[i + 1]);
    button.onclick = () => { camera.value = c; frame.value = t; draw(); };
    return button;
  });

  function draw() {
    const c = theme(), g = view.context, selected = partition(camera.value, frame.value);
    g.fillStyle = c.paper;
    g.fillRect(0, 0, 640, 350);
    g.fillStyle = c.ink;
    g.font = '16px sans-serif';
    g.fillText('カメラ', 10, 24);
    g.fillText('フレーム →', 502, 24);
    for (const i of [0, 3, 14, 22, 26]) g.fillText(i, 27, 57 + i * 10);
    for (const i of [0, 10, 20, 30, 40, 49]) g.fillText(i, 58 + i * 11, 338);
    for (let y = 0; y < 27; y++) {
      for (let x = 0; x < 50; x++) {
        const group = partition(y, x);
        g.fillStyle = group === selected ? c.accent : group === 0 ? c.line : c.muted;
        g.fillRect(60 + x * 11, 46 + y * 10, 9, 8);
      }
    }
    g.strokeStyle = c.ink;
    g.lineWidth = 2;
    g.strokeRect(57 + frame.value * 11, 43 + camera.value * 10, 15, 14);
    const score = groupScores[selected];
    readout.textContent = `${groups[selected]}　${counts[selected]}枚\n` +
      (score === null ? '学習に使ったため、保持視点・時刻の評価には含めない。' :
        `黄色の全画像の平均PSNR　${score.toFixed(2)} dB`);
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', selected === i + 1));
  }

  view.node.addEventListener('click', event => {
    const box = view.node.getBoundingClientRect();
    const x = Math.floor(((event.clientX - box.left) * 640 / box.width - 60) / 11);
    const y = Math.floor(((event.clientY - box.top) * 350 / box.height - 46) / 10);
    if (x < 0 || x >= 50 || y < 0 || y >= 27) return;
    frame.value = x;
    camera.value = y;
    draw();
  });
  for (const s of [camera, frame]) s.input.addEventListener('input', draw);
  root.append(el('div', { className: 'lab-frame' }, view.node), readout,
    el('div', { className: 'lab-actions' }, ...buttons),
    el('div', { className: 'controls' }, camera.root, frame.root),
    el('p', { className: 'fine' }, '枠は選んだ一枚、黄色は同じ条件の全画像。第9章の4Dモデルの記録を使い、評価対象だけを切り替える。'));
  onTheme(draw);
  draw();
}
