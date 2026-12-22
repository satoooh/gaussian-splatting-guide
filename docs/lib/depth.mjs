// CPUは手前から、WebGLは奥から合成する。どちらも同じ16ビットの奥行きを使う。
const LAST = 65535;
export function depthBucket(z, near, scale) {
  return Math.min(LAST, Math.max(0, Math.floor((z - near) * scale)));
}

export function sortDepth(depth, order, backToFront) {
  // 範囲も添字も、Float32Arrayに格納した後の値から求める。
  let near = Infinity, far = -Infinity, visible = 0;
  for (let i = 0; i < depth.length; i++) {
    const z = depth[i];
    if (!(z >= 0.05)) continue;
    near = Math.min(near, z);
    far = Math.max(far, z);
    visible++;
  }
  if (!visible) return order.subarray(0, 0);

  const scale = LAST / Math.max(far - near, 1e-6);
  const bucket = z => {
    const index = depthBucket(z, near, scale);
    return backToFront ? LAST - index : index;
  };
  const offsets = new Uint32Array(LAST + 2);
  for (let i = 0; i < depth.length; i++) {
    if (depth[i] >= 0.05) offsets[bucket(depth[i]) + 1]++;
  }
  for (let i = 1; i < offsets.length; i++) offsets[i] += offsets[i - 1];
  for (let i = 0; i < depth.length; i++) {
    if (depth[i] >= 0.05) order[offsets[bucket(depth[i])]++] = i;
  }
  return order.subarray(0, visible);
}
