import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleRow, partition, groupScores } from '../docs/lib/research.mjs';

test('an unresolved Gaussian disappears between pixel centers, while integrated brightness stays constant', () => {
  const sum = row => row.reduce((a, b) => a + b, 0);
  const middle = sampleRow(0, 0.15);
  assert.ok(sum(middle.center) > 0.999);
  assert.ok(sum(sampleRow(0.5, 0.15).center) < 0.008);
  for (const sigma of [0.1, 0.15, 0.4, 0.8]) {
    for (let step = 0; step <= 100; step++) {
      const row = sampleRow(step / 100, sigma);
      assert.ok(Math.abs(sum(row.area) - Math.sqrt(2 * Math.PI) * sigma) < 1e-6);
      assert.ok(row.area.every(value => value >= 0 && value <= 1));
    }
  }
});

test('every camera and frame belongs to exactly one group in the 27 × 50 experiment', () => {
  const counts = [0, 0, 0, 0];
  for (let c = 0; c < 27; c++) for (let t = 0; t < 50; t++) counts[partition(c, t)]++;
  assert.deepEqual(counts, [960, 120, 240, 30]);
  assert.equal(partition(14, 22), 3);
  assert.equal(partition(14, 23), 1);
  assert.equal(partition(15, 22), 2);
  assert.equal(partition(15, 23), 0);
  assert.deepEqual(groupScores, [null, 32.33, 40.03, 31.76]);
});
