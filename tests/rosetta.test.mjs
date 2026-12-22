import assert from 'node:assert/strict';
import test from 'node:test';
import { fields, quantize } from '../docs/rosetta/fields.mjs';

test('59 distinct PLY properties occupy 236 bytes in the example without normals', () => {
  const names = fields.map(field => field.name);
  assert.equal(new Set(names).size, 59);
  assert.equal(names.length * Float32Array.BYTES_PER_ELEMENT, 236);
  assert.deepEqual(names.slice(0, 6), ['x', 'y', 'z', 'f_dc_0', 'f_dc_1', 'f_dc_2']);
  for (let i = 0; i < 45; i++) assert.equal(names[i + 6], 'f_rest_' + i);
  assert.deepEqual(names.slice(51), ['opacity', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3']);
  assert.match(fields[21].meaning, /G の 1次/);
  assert.match(fields[50].meaning, /B の 3次/);
});

test('the quantization error stays within half a step at every available precision', () => {
  for (let bits = 4; bits <= 16; bits++) {
    for (const { value } of fields) {
      assert.ok(Math.abs(quantize(value, bits) - value) <= 4 / (2 ** bits - 1) + 1e-15);
    }
  }
});
