// 法線を含まない、3次SHのPLYの例。値はバイト列を読む練習用。
export const groups = [
  { title: '位置', names: ['x', 'y', 'z'], values: [0.12, -0.24, 2] },
  { title: 'SH', names: ['f_dc_0', 'f_dc_1', 'f_dc_2',
    ...Array.from({ length: 45 }, (_, i) => 'f_rest_' + i)],
    values: [1.1, 0.48, -0.8, ...Array.from({ length: 45 }, (_, i) => 0.15 * Math.cos(i))] },
  { title: '不透明度', names: ['opacity'], values: [0.85] },
  { title: 'スケール', names: ['scale_0', 'scale_1', 'scale_2'], values: [-2.3, -3.91, -3.17] },
  { title: '回転', names: ['rot_0', 'rot_1', 'rot_2', 'rot_3'], values: [0.96, 0, 0.28, 0] },
];

function meaning(group, i) {
  const axis = 'xyz'[i];
  switch (group) {
    case '位置': return '世界座標での中心 μ の ' + axis + ' 成分';
    case 'SH': {
      if (i < 3) return 'RGB'[i] + ' の基本色を決める0次の係数';
      const color = 'RGB'[Math.floor((i - 3) / 15)];
      const k = (i - 3) % 15 + 1;
      return color + ' の ' + Math.floor(Math.sqrt(k)) + '次の係数（基底番号 ' + k + '）';
    }
    case '不透明度': return '中心の不透明度 o を決めるロジット';
    case 'スケール': return '回転前の ' + axis + ' 軸に沿った標準偏差の自然対数';
    case '回転': return 'クォータニオン q の ' + 'wxyz'[i] + ' 成分';
  }
}

export const fields = groups.flatMap(({ title, names, values }, group) =>
  names.map((name, i) => ({ group, name, meaning: meaning(title, i), value: Math.fround(values[i]) })));

export function quantize(value, bits) {
  const step = 8 / (2 ** bits - 1);
  return Math.round((value + 4) / step) * step - 4;
}
