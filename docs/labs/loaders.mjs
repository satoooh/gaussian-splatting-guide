export const loaders = {
  real3d: () => import('./real3d.mjs'),
  diagnosis: () => import('./diagnosis.mjs'),
  training: () => import('./training.mjs'),
  covariance: () => import('./covariance.mjs'),
  sh: () => import('./sh.mjs'),
  projection: () => import('./projection.mjs'),
  compositing: () => import('./compositing.mjs'),
  splat3d: () => import('./splat3d.mjs'),
  quantize: () => import('./quantize.mjs'),
  interp: () => import('./interp.mjs'),
  spacetime: () => import('./spacetime.mjs'),
  sampling: () => import('./sampling.mjs'),
  holdout: () => import('./holdout.mjs'),
};

export async function mountLab(id, root) {
  const { mount } = await loaders[id]();
  root.classList.add('lab-widget');
  await mount(root);
}
