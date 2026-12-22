import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cases, frames, width, height } from '../docs/lib/diagnosis.mjs';

const teacher = Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => i % 4 === 3 ? 255 : i % 251);
const brush = teacher.map((v, i) => i % 4 === 3 ? v : v / 2);

test('six symptoms: zero strength is the reference, differences are measured from the actual displayed bytes', () => {
  assert.equal(new Set(cases.map(item => item.id)).size, 6);
  for (const { id } of cases) {
    const clean = frames(teacher, brush, id, 0);
    assert.deepEqual(clean.render, teacher);
    const { render, error } = frames(teacher, brush, id, 5);
    assert.notDeepEqual(render, teacher);
    if (id === 'detail') assert.deepEqual(render, brush);
    for (let i = 0; i < teacher.length; i += 4) {
      const sum = [0, 1, 2].reduce((s, c) => s + Math.abs(teacher[i+c] - render[i+c]), 0);
      const value = Math.min(255, Math.round(4 * sum / 3));
      assert.ok(error[i] === value && error[i+1] === value && error[i+2] === value && error[i+3] === 255);
    }
  }
});

test('the six PSNR values match the held-out views in the chapter 5 log', () => {
  const log = readFileSync(new URL('../code/ch05_real/train_real.out.txt', import.meta.url), 'utf8');
  const example = cases.find(item => item.id === 'overfit');
  for (let i = 0; i <= 5; i++) {
    const step = 5000 * (i + 1);
    const line = log.split('\n').find(s => s.startsWith('反復' + String(step).padStart(6) + ' '));
    assert.ok(example.value(i).includes(line.match(/PSNR ([\d.]+)/)[1] + ' dB'));
  }
});
