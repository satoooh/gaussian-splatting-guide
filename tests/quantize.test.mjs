import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepare, compress, psnr } from '../docs/lib/quantize.mjs';

const file = readFileSync(new URL('../docs/lab/quantize/bowl-2000.f32', import.meta.url));
const input = new Float32Array(file.buffer, file.byteOffset, file.length / 4);
const model = prepare(input);

test('SH degree removes the right coefficients per channel and 32 bits preserve every retained float', () => {
  assert.equal(model.count, 20825);
  assert.deepEqual(compress(model, 3, 32, 0).rows, input);
  for (const [degree, fields] of [14, 23, 38, 59].entries()) {
    const { bytes, rows } = compress(model, degree, 32, 0);
    assert.equal(bytes, model.count * fields * 4);
    for (let c = 0; c < 3; c++) {
      for (let k = 0; k < 15; k++) {
        const index = 14 + c * 15 + k;
        assert.equal(rows[index], k < (degree + 1) ** 2 - 1 ? input[index] : 0);
      }
    }
  }
});

test('pruning, both nibbles, constant columns and the partial final byte', () => {
  const data = new Float32Array(3 * 59);
  data[3] = -8; data[59 + 3] = 1; data[118 + 3] = 4;
  data[59] = 6; data[118] = 9;
  const m = prepare(data);
  for (const bits of [4, 8, 16]) {
    const { rows, bytes } = compress(m, 3, bits, 0);
    assert.equal(bytes, 8 * 59 + Math.ceil(3 * 59 * bits / 8));
    assert.equal(rows[0], 0);
    assert.equal(rows[118], 9);
    assert.equal(rows[59 + 2], 0);
    assert.equal(rows[3], -8);
    assert.ok(Math.abs(rows[59] - 6) <= 4.51 / (2 ** bits - 1));
  }
  assert.deepEqual(compress(m, 0, 32, 33).rows.map((v, i) => i % 59 < 14 ? v : 0), data.slice(59));
});

test('identical images and known RGB error', () => {
  assert.equal(psnr([0, 0, 0], [0, 0, 0]), Infinity);
  assert.equal(psnr([0, 0, 0], [0.1, 0.1, 0.1]), 20);
});
