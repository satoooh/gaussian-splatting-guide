import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('canvas, pixel renderer and page use the same paper in both themes', async t => {
  t.after(() => { delete globalThis.matchMedia; });
  globalThis.matchMedia = () => ({ matches: false });
  const { LIGHT, DARK, ACCENT_RGB, SECOND_RGB } = await import('../docs/labs/ui.mjs');

  const css = readFileSync(new URL('../docs/site.css', import.meta.url), 'utf8');
  assert.equal(LIGHT.paper, '#f4f4f1');
  for (const key of ['paper', 'ink', 'muted', 'line']) {
    assert.ok(css.includes(`--${key}: light-dark(${LIGHT[key]}, ${DARK[key]})`), key);
  }
  for (const palette of [LIGHT, DARK]) {
    const bytes = palette.background.map(value => Math.round(value * 255));
    assert.equal('#' + Buffer.from(bytes).toString('hex'), palette.paper);
  }
  // SH and compositing use these input colors independently of the display theme.
  assert.deepEqual(ACCENT_RGB, [0.96, 0.72, 0.04]);
  assert.deepEqual(SECOND_RGB, [0.18, 0.36, 0.92]);
});
