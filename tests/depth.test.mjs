import test from 'node:test';
import assert from 'node:assert/strict';
import { depthBucket, sortDepth } from '../docs/lib/depth.mjs';

test('100,000 intervals: rounded endpoints never index outside the 65,536 buckets', t => {
  let seed = 59;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
  let oldErrors = 0, errors = 0;
  for (let i = 0; i < 100_000; i++) {
    const near = 0.05 + 100 * random();
    const far = near + 10 ** (random() * 8 - 6);
    const scale = 65535 / Math.max(far - near, 1e-6);
    let oldBad = false, bad = false;
    for (const z of [Math.fround(near), Math.fround(far)]) {
      const previous = 65535 - ((z - near) * scale | 0);
      oldBad ||= previous < 0 || previous > 65535;
      const bucket = depthBucket(z, near, scale);
      bad ||= !Number.isInteger(bucket) || bucket < 0 || bucket > 65535;
    }
    oldErrors += Number(oldBad);
    errors += Number(bad);
  }
  t.diagnostic(`out of range: before ${oldErrors}, after ${errors}`);
  assert.ok(oldErrors > 0);
  assert.equal(errors, 0);
});

test('visible indices occur once, in stable CPU or GPU order, even in a thin depth range', () => {
  const z = Float32Array.of(10, -1e6, 10.00001, 10, 0.049, 10.00002);
  const order = new Uint32Array(z.length);
  assert.deepEqual([...sortDepth(z, order, false)], [0, 3, 2, 5]);
  assert.deepEqual([...sortDepth(z, order, true)], [5, 2, 0, 3]);
  assert.deepEqual([...sortDepth(Float32Array.of(-1, 0.05, 0.05), order, true)], [1, 2]);
  assert.equal(sortDepth(Float32Array.of(0, -2), order, true).length, 0);
});
