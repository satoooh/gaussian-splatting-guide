import assert from 'node:assert/strict';
import test from 'node:test';
import { createModel, addGaussian, lossAndGradients } from '../docs/lib/fit.mjs';

const names = ['x', 'y', 'log sx', 'log sy', 'angle', 'logit', 'R', 'G', 'B'];
const stride = names.length;

function build({ width, height, background, particles }) {
  const model = createModel({ width, height, background, capacity: particles.length });
  for (const particle of particles) assert.equal(addGaussian(model, particle), true);
  assert.equal(model.count, particles.length);
  assert.ok(model.params instanceof Float32Array);
  assert.equal(model.params.length, particles.length * stride);
  return model;
}

function snapshot({ width, height, params, background }, target) {
  return { width, height, params: Float64Array.from(params),
    background: Float64Array.from(background), target: Float64Array.from(target) };
}

function ellipse(params, k, { q, alpha, weight }) {
  const x = params[k], y = params[k + 1], angle = params[k + 4];
  const a = Math.exp(-2 * params[k + 2]), b = Math.exp(-2 * params[k + 3]);
  const c = Math.cos(angle), s = Math.sin(angle);
  // Inverse covariance R diag(1/sx², 1/sy²) Rᵀ in screen coordinates.
  return { x, y, angle, q, alpha, weight,
    xx: a * c * c + b * s * s, xy: (a - b) * c * s, yy: a * s * s + b * c * c,
    opacity: 1 / (1 + Math.exp(-params[k + 5])), r: params[k + 6], g: params[k + 7], b: params[k + 8] };
}

function coverage(size) {
  return { q: new Float64Array(size), alpha: new Float64Array(size), weight: new Float64Array(size) };
}

function sample(layer, width, p) {
  const { x, y, xx, xy, yy, opacity, q, alpha, weight } = layer;
  const dx = p % width + 0.5 - x, dy = Math.floor(p / width) + 0.5 - y;
  q[p] = xx * dx ** 2 + 2 * xy * dx * dy + yy * dy ** 2;
  alpha[p] = opacity * Math.exp(-q[p] / 2);
  if (!Number.isFinite(q[p]) || !Number.isFinite(alpha[p])) throw new Error('Non-finite ellipse');
  weight[p] = q[p] <= 9 && alpha[p] >= 1 / 255 ? Math.min(0.99, alpha[p]) : 0;
}

// Start at the background and blend towards the viewer, visiting every layer at every pixel.
function composite({ background }, layers, p, rgb) {
  let r = background[0], g = background[1], b = background[2];
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i], a = layer.weight[p];
    r += a * (layer.r - r);
    g += a * (layer.g - g);
    b += a * (layer.b - b);
  }
  rgb[p * 3] = r;
  rgb[p * 3 + 1] = g;
  rgb[p * 3 + 2] = b;
}

function meanL1(rgb, target) {
  let sum = 0;
  for (let j = 0; j < target.length; j++) sum += Math.abs(rgb[j] - target[j]);
  assert.ok(Number.isFinite(sum));
  return sum / target.length;
}

function forward(scene) {
  const { width, height, params, target } = scene;
  const n = width * height, layers = [], rgb = new Float64Array(n * 3);
  for (let k = 0; k < params.length; k += stride) {
    const layer = ellipse(params, k, coverage(n));
    for (let p = 0; p < n; p++) sample(layer, width, p);
    layers.push(layer);
  }
  for (let p = 0; p < n; p++) composite(scene, layers, p, rgb);
  return { layers, rgb, loss: meanL1(rgb, target) };
}

// When one layer varies, the composite is affine in its alpha or its individual color.
// Between cuts the only interior extrema are the vertex in x/y or an aligned ellipse axis.
function extremum(layer, axis, x, y) {
  const dx = x - layer.x, dy = y - layer.y;
  if (axis === 0) return x + layer.xy * dy / layer.xx;
  if (axis === 1) return y + layer.xy * dx / layer.yy;
  const direction = Math.atan2(dy, dx);
  const period = Math.PI / 2;
  return direction + Math.round((layer.angle - direction) / period) * period;
}

const touches = (a, b, limit) => (a <= limit && limit <= b) || (b <= limit && limit <= a);

function scratch({ width, height }) {
  const n = width * height;
  return { footprint: coverage(n), rgb: new Float64Array(3 * n) };
}

function difference(scene, base, index, work = scratch(scene)) {
  const i = Math.floor(index / stride), axis = index % stride;
  const params = scene.params.slice(), value = params[index];
  const h = 1e-4 * Math.max(1, Math.abs(value));
  const n = scene.width * scene.height, { rgb, footprint } = work;
  const layers = base.layers.slice(), original = layers[i];
  const reasons = {};

  // Only this particle changes. Color perturbations also preserve its footprint.
  function vary(v) {
    params[index] = v;
    layers[i] = ellipse(params, i * stride, axis < 6 ? footprint : original);
  }
  function visit(p) {
    const layer = layers[i];
    if (axis < 6) sample(layer, scene.width, p);
    composite(scene, layers, p, rgb);
    if (touches(original.q[p], layer.q[p], 9)) reasons.q ??= p;
    if (touches(original.alpha[p], layer.alpha[p], 1 / 255)) reasons.floor ??= p;
    if (touches(original.alpha[p], layer.alpha[p], 0.99)) reasons.cap ??= p;
    for (let c = 3 * p; c < 3 * p + 3; c++) {
      if (touches(base.rgb[c], rgb[c], scene.target[c])) reasons.l1 ??= c;
    }
  }
  function probe(offset) {
    vary(value + offset);
    for (let p = 0; p < n; p++) visit(p);
    return meanL1(rgb, scene.target);
  }
  const dH = (probe(h) - probe(-h)) / (2 * h);
  const dHalf = (probe(h / 2) - probe(-h / 2)) / h;
  assert.ok(Number.isFinite(dH) && Number.isFinite(dHalf));

  if (axis === 0 || axis === 1 || axis === 4) {
    // A crossing can occur between two sampled offsets.
    for (let p = 0; p < n; p++) {
      const v = extremum(original, axis, p % scene.width + 0.5, Math.floor(p / scene.width) + 0.5);
      if (Math.abs(v - value) < h) {
        vary(v);
        visit(p);
      }
    }
  }
  // Require the differences to agree within 1/100 of the gradient tolerance.
  if (!Object.keys(reasons).length && Math.abs(dH - dHalf) > 2e-7 + 2e-5 * Math.max(Math.abs(dH), Math.abs(dHalf))) {
    reasons.unstable = true;
  }
  return { dH, dHalf, reasons };
}

function* scenes(seed) {
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
  let id = 0;
  for (const size of [8, 16]) for (const count of [1, 2, 3, 4]) {
    for (const white of [true, false]) for (const edge of [true, false]) {
      for (const cluster of count === 1 ? [false] : [false, true]) {
        for (let variant = 0; variant < 24; variant++) {
          const rotated = variant % 3 !== 0;
          const stratum = [size, count, white ? 'white' : 'color', edge ? 'edge' : 'inner',
            cluster ? 'cluster' : 'spread', rotated ? 'rotated' : 'aligned'].join('/');
          const spec = { size, count, white, edge, cluster, rotated, variant };
          yield { id: id++, stratum, ...makeScene(spec, random) };
        }
      }
    }
  }
}

function makeScene({ size, count, white, edge, cluster, rotated, variant }, random) {
  const jitter = radius => radius * (2 * random() - 1);
  const background = white ? [1, 1, 1] : [0.2 + jitter(0.15), 0.5 + jitter(0.12), 0.8 + jitter(0.15)].map(Math.fround);
  const anchor = cluster || count === 1 ? size / 2 : size / 4;
  const nearEdge = 0.3 + jitter(0.52);
  const particles = [];
  for (let i = 0; i < count; i++) {
    // Nearby centers share pixels. Spread centers use different quadrants.
    let x = !cluster && (i & 1) ? size - anchor : anchor;
    let y = !cluster && (i & 2) ? size - anchor : anchor;
    if (edge && (i === 0 || cluster)) x = nearEdge;
    x += jitter(cluster ? 0.19 : 0.32);
    y += jitter(cluster ? 0.19 : 0.32);
    if (variant & 2) x = size - x;
    if (variant & 4) [x, y] = [y, x];
    const thin = (0.45 + random() * 0.75) * Math.sqrt(size / 8);
    const wide = thin * (1.4 + random() * 1.5);
    const [sx, sy] = (variant + i) % 2 ? [thin, wide] : [wide, thin];
    const angle = rotated ? (0.15 + random() * 1.25) * (random() < 0.5 ? 1 : -1) : 0;
    let opacity = (variant + i) % 4 === 0 ? 0.04 + random() * 0.26 : 0.4 + random() * 0.56;
    if (i === 0 && variant % 5 === 0) {
      // Sample both the cap interior and a stored logit within one step of the cap.
      x = Math.max(0.5, Math.min(size - 0.5, Math.floor(x) + 0.5));
      y = Math.floor(y) + 0.5;
      opacity = 0.995 + 0.004 * random();
      if (variant === 10) opacity = 0.99;
    }
    particles.push({ x, y, sx, sy, angle, opacity, rgb: [random(), random(), random()] });
  }
  const target = Float32Array.from({ length: size * size * 3 }, random);
  return { width: size, height: size, particles, background, target };
}

function point(particle, target = [0, 0.25, 0.25]) {
  const model = build({ width: 1, height: 1, background: [0, 0, 0],
    particles: [{ x: 0.5, y: 0.5, sx: 1, sy: 1, opacity: 0.5, rgb: [1, 0, 0], ...particle }] });
  const scene = snapshot(model, target);
  const base = forward(scene);
  const loss = lossAndGradients(model, target);
  assert.ok(model.grads.every(Number.isFinite));
  return { model, scene, base, loss };
}

test('addGaussian packs all nine coordinates into Float32, first particle in front', () => {
  const particles = [
    { x: 0.1, y: 0.3, sx: 2, sy: 0.25, angle: -0.6, opacity: 0.75, rgb: [0.4, 0.1, 0.6] },
    { x: 0.5, y: 0.5, sx: 1, sy: 1, opacity: 0.5, rgb: [0, 1, 0] },
  ];
  const spec = { width: 1, height: 1, background: [0, 0, 1], particles };
  const model = build(spec);
  assert.deepEqual(model.params, Float32Array.of(0.1, 0.3, Math.log(2), Math.log(0.25), -0.6,
    Math.log(3), 0.4, 0.1, 0.6, 0.5, 0.5, 0, 0, 0, 0, 0, 1, 0));
  const pair = build({ ...spec, particles: [{ ...particles[1], rgb: [1, 0, 0] }, particles[1]] });
  const target = [0, 0, 0];
  assert.deepEqual([...forward(snapshot(pair, target)).rgb], [0.5, 0.25, 0.25]);
  assert.equal(lossAndGradients(pair, target), 1 / 3);
  assert.deepEqual([...pair.color], [0.5, 0.25, 0.25]);
});

test('q = 9, alpha = 1/255 and 0.99: below, equal, above in stored Float32 models', () => {
  for (const boundary of [9, 1 / 255, 0.99]) {
    const isQ = boundary === 9;
    // Pick the nearest stored logit, then solve for x near zero (fine Float32 spacing).
    const sx = Math.exp(Math.fround(boundary === 0.99 ? 1.4 : 0));
    const opacity = isQ ? 0.75 : boundary * Math.exp(0.125 / (sx * sx));
    const logit = Math.fround(Math.log(opacity / (1 - opacity)));
    const o = 1 / (1 + Math.exp(-logit));
    const center = isQ ? -2.5 : 0.5 - sx * Math.sqrt(-2 * Math.log(boundary / o));
    for (const side of [-1, 0, 1]) {
      const x = center + (isQ ? -1 : 1) * side * 0.001;
      const { model, scene, base } = point({ x, sx, opacity });
      const q = ((0.5 - model.params[0]) / Math.exp(model.params[2])) ** 2;
      const raw = o * Math.exp(-q / 2);
      assert.equal(model.params[5], logit);
      assert.equal(Math.sign((isQ ? q : raw) - boundary), side);
      assert.equal(Math.sign((isQ ? base.layers[0].q[0] : base.layers[0].alpha[0]) - boundary), side);
      const discarded = isQ ? side > 0 : boundary === 1 / 255 && side < 0;
      const capped = boundary === 0.99 && side > 0;
      const expected = discarded ? 0 : capped ? 0.99 : raw;
      assert.equal(model.color[0], Math.fround(expected));
      assert.ok(Math.abs(base.rgb[0] - expected) < 1e-15);
      if (discarded || capped) assert.equal(model.grads[5], 0);
      else assert.ok(model.grads[5] > 0);
      if (side === 0) {
        const reason = isQ ? 'q' : boundary === 0.99 ? 'cap' : 'floor';
        assert.ok(reason in difference(scene, base, 0).reasons);
      }
    }
  }
});

test('L1 residuals below, at and above zero: exclude all three crossing intervals', () => {
  for (const side of [-1, 0, 1]) {
    const delta = side * 2 ** -16;
    const { model, scene, base, loss } = point({}, [0.5 - delta, 0.25, 0.25]);
    assert.equal(model.color[0], 0.5);
    assert.equal(loss, (Math.abs(delta) + 0.5) / 3);
    assert.equal(base.loss, loss);
    assert.equal(Math.sign(model.grads[6]), side);
    assert.ok('l1' in difference(scene, base, 6).reasons);
  }
});

test('a tangency strictly between sampled offsets is excluded', () => {
  const { scene, base } = point({ x: 0.500025 }, [0.5, 0.25, 0.25]);
  for (const step of [-1, -0.5, 0, 0.5, 1]) {
    const params = scene.params.slice();
    params[0] += step * 1e-4;
    assert.ok(forward({ ...scene, params }).rgb[0] < 0.5);
  }
  assert.ok('l1' in difference(scene, base, 0).reasons);
});

test('a smooth but under-resolved reference is excluded before gradient comparison', () => {
  const { scene, base } = point({ x: 0.4995, sx: 0.001 });
  const { reasons } = difference(scene, base, 0);
  assert.deepEqual(Object.keys(reasons), ['unstable']);
});

function matches(analytic, reference) {
  const error = Math.abs(analytic - reference);
  const limit = 2e-5 + 2e-3 * Math.max(Math.abs(analytic), Math.abs(reference));
  return Number.isFinite(error) && error <= limit;
}

test('inclusive gradient tolerance and rejection of non-finite values', () => {
  const at = 2e-5 / (1 - 2e-3);
  assert.ok(matches(at, 0));
  assert.ok(!matches(at + 1e-12, 0));
  for (const number of [NaN, Infinity, -Infinity]) {
    assert.ok(!matches(number, 0));
    assert.ok(!matches(0, number));
  }
});

for (const seed of [7602, 8602, 9602]) {
  test(`nine training gradients agree with Float64 central differences (seed ${seed})`, t => {
    const stats = names.map(name => ({ name, valid: 0, nonzero: 0, strata: new Set(), flipped: false }));
    const excluded = { q: 0, floor: 0, cap: 0, l1: 0 };
    let skipped = 0, maxError = 0;
    for (const example of scenes(seed)) {
      const { id, stratum, target } = example;
      const model = build(example);
      const scene = snapshot(model, target);
      const base = forward(scene), work = scratch(scene);
      // Classify all probes before looking at the analytic gradients.
      const probes = Array.from(scene.params.keys(), k => difference(scene, base, k, work));
      const loss = lossAndGradients(model, target);
      const label = `scene ${id} (${stratum})`;
      assert.ok(Math.abs(loss - base.loss) <= 1e-6, label);
      assert.ok(model.color.every((v, j) => Math.abs(v - base.rgb[j]) <= 1e-6), label);
      assert.ok(model.grads.every(Number.isFinite), label);

      for (const [k, { reasons, dH, dHalf }] of probes.entries()) {
        const row = stats[k % stride];
        const where = `${label}, particle ${Math.floor(k / stride)}, ${row.name}`;
        assert.ok(!reasons.unstable, `${where}: D(h)=${dH}, D(h/2)=${dHalf}`);
        const cuts = Object.keys(reasons);
        if (cuts.length) {
          skipped++;
          for (const reason of cuts) excluded[reason]++;
          continue;
        }
        const analytic = model.grads[k];
        assert.ok(matches(analytic, dHalf), `${where}: analytic=${analytic}, D(h)=${dH}, D(h/2)=${dHalf}`);
        maxError = Math.max(maxError, Math.abs(analytic - dHalf));
        row.valid++;
        row.strata.add(stratum);
        if (analytic !== 0 && dHalf !== 0) row.nonzero++;
        // Flip only the comparator input for the first sufficiently large reference.
        if (!row.flipped && Math.abs(dHalf) >= 1e-3) {
          assert.ok(!matches(-analytic, dHalf), `${where}: missed sign flip`);
          row.flipped = true;
        }
      }
    }
    for (const row of stats) {
      // Two sizes, two backgrounds, two edge conditions, two orientations
      // and seven layouts (single, plus spread/cluster for 2, 3 and 4 particles).
      assert.equal(row.strata.size, 112, row.name);
      assert.ok(row.nonzero >= 1000, row.name);
      assert.ok(row.flipped, row.name);
    }
    for (const [reason, count] of Object.entries(excluded)) assert.ok(count > 0, reason);
    const valid = stats.reduce((sum, row) => sum + row.valid, 0);
    const minimum = Math.min(...stats.map(row => row.nonzero));
    t.diagnostic(`${valid} valid (min ${minimum} nonzero per component), ${skipped} excluded ` +
      `${JSON.stringify(excluded)}, max error ${maxError}, 9/9 sign flips detected`);
  });
}
