import { groups, fields, quantize } from './fields.mjs';

const get = id => document.getElementById(id);
const cells = get('cells');
const bits = get('bits');
let selected = 51;

function showPrecision() {
  const { value } = fields[selected];
  const rounded = quantize(value, Number(bits.value));
  get('bit-count').textContent = bits.value + ' bit';
  get('rounded').textContent = rounded.toFixed(6);
  get('error').textContent = Math.abs(rounded - value).toFixed(6);
}

function select(index) {
  cells.children[selected].setAttribute('aria-pressed', 'false');
  selected = index;
  cells.children[index].setAttribute('aria-pressed', 'true');
  const { name, meaning, value } = fields[index];
  get('name').textContent = name;
  get('offset').textContent = `#${index}　${index * 4}–${index * 4 + 3} バイト`;
  get('meaning').textContent = meaning;
  const bytes = new DataView(new ArrayBuffer(4));
  bytes.setFloat32(0, value, true);
  get('hex').textContent = Array.from(new Uint8Array(bytes.buffer), n => n.toString(16).padStart(2, '0')).join(' ');
  get('sample').textContent = '例　' + value.toFixed(6);
  showPrecision();
}

for (const [i, field] of fields.entries()) {
  const button = document.createElement('button');
  button.dataset.group = field.group;
  button.textContent = i;
  button.setAttribute('aria-label', `${i}　${field.name}`);
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => select(i));
  cells.append(button);
}

for (const [i, group] of groups.entries()) {
  const label = document.createElement('span');
  label.dataset.group = i;
  label.textContent = group.title + ' ' + group.names.length;
  get('legend').append(label);
}
bits.addEventListener('input', showPrecision);
select(selected);

for (const radio of document.querySelectorAll('[name=camera]')) {
  radio.addEventListener('change', () => {
    const colmap = radio.value === '1';
    get('front').textContent = colmap ? '+z' : '−z';
    get('down').textContent = colmap ? '+y' : '−y';
    get('point').textContent = colmap ? 'P = (1, 2, 5)' : 'P = (1, −2, −5)';
  });
}
