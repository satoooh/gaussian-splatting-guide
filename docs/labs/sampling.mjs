import { el, slider, canvas, theme, onTheme } from './ui.mjs';
import { sampleRow } from '../lib/research.mjs';

export function mount(root) {
  const view = canvas(640, 300, '同じ粒を画素の中心だけで測った列と、画素の幅全体で平均した列');
  const position = slider('粒の中心', { min: 0, max: 1, step: 0.01, value: 0.5, format: v => v.toFixed(2) + ' px' });
  const sigma = slider('標準偏差 σ', { min: 0.1, max: 0.8, step: 0.01, value: 0.15, format: v => v.toFixed(2) + ' px' });
  const readout = el('pre', { className: 'lab-readout' });
  const move = el('button', { type: 'button' }, '半画素ずらす');

  function draw() {
    const g = view.context, c = theme();
    const values = sampleRow(position.value, sigma.value);
    const x = v => 290 + 60 * v;
    g.fillStyle = c.paper;
    g.fillRect(0, 0, 640, 300);
    g.strokeStyle = c.line;
    g.beginPath();
    for (let i = -4; i <= 5; i++) {
      g.moveTo(x(i), 14);
      g.lineTo(x(i), 104);
    }
    g.stroke();
    g.strokeStyle = c.ink;
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 20; i <= 620; i++) {
      const d = (i - x(position.value)) / (60 * sigma.value);
      g.lineTo(i, 102 - 82 * Math.exp(-0.5 * d * d));
    }
    g.stroke();
    g.lineWidth = 1;
    values.center.forEach((v, i) => {
      g.fillStyle = c.accent;
      g.beginPath();
      g.arc(x(i - 4), 102 - 82 * v, 4, 0, Math.PI * 2);
      g.fill();
    });
    function strip(label, row, top) {
      g.font = '20px sans-serif';
      g.fillStyle = c.ink;
      g.fillText(label, 20, top - 10);
      const sum = row.reduce((a, b) => a + b, 0).toFixed(4);
      g.fillText('合計 ' + sum, 488, top - 10);
      row.forEach((value, i) => {
        g.fillStyle = '#141413';
        g.fillRect(20 + 60 * i, top, 58, 48);
        g.fillStyle = '#ebb024';
        g.globalAlpha = value;
        g.fillRect(20 + 60 * i, top, 58, 48);
        g.globalAlpha = 1;
      });
      return sum;
    }
    const a = strip('中心で測る', values.center, 146);
    const b = strip('幅全体で平均する', values.area, 232);
    readout.textContent = `10画素の明るさの合計\n中心 ${a} ／ 平均 ${b}`;
  }

  move.onclick = () => {
    position.value += position.value < 0.5 ? 0.5 : -0.5;
    draw();
  };
  for (const s of [position, sigma]) s.input.addEventListener('input', draw);
  root.append(el('div', { className: 'lab-frame' }, view.node), readout,
    el('div', { className: 'controls' }, position.root, sigma.root), move,
    el('p', { className: 'fine' }, '黄色の点は画素中心での値。下段は各画素を64等分して平均した。粒のピークは1。'));
  onTheme(draw);
  draw();
}
