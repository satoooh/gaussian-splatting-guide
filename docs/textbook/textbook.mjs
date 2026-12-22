import { labs } from '../labs/registry.mjs';
import { mountLab } from '../labs/loaders.mjs';

for (const formula of document.querySelectorAll('[data-tex]')) {
  globalThis.katex?.render(formula.dataset.tex, formula, { displayMode: true });
}

for (const host of document.querySelectorAll('[data-lab]')) {
  const lab = labs.find(item => item.id === host.dataset.lab);
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', lab.title);
  host.parentElement.querySelector('.standalone').textContent = `「${lab.title}」を単独で開く ↗`;
  mountLab(lab.id, host);
}
