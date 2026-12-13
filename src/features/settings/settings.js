import {
  DIE_TYPES,
  DEFAULT_CONFIG,
  MAX_PER_TYPE,
  clampConfig,
} from '../roll/roll.js';

const MAX_TOTAL = DIE_TYPES.length * MAX_PER_TYPE;

function total(config) {
  return DIE_TYPES.reduce((sum, sides) => sum + config[sides], 0);
}

function stepButton(text, label) {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'step';
  button.textContent = text;
  button.setAttribute('aria-label', label);

  return button;
}

// Panel lateral para elegir cuántos dados de cada tipo
export function createSettings({ initial, onChange, onReset }) {
  const dialog = document.getElementById('settings');
  const list = document.getElementById('dieList');
  const count = document.getElementById('dieCount');
  const openButton = document.getElementById('logoBtn');
  const resetButton = document.getElementById('resetBtn');
  const rows = new Map();

  let config = { ...initial };

  function update() {
    const sum = total(config);

    for (const [sides, row] of rows) {
      row.value.textContent = config[sides];
      row.minus.disabled = config[sides] === 0 || sum === 1;
      row.plus.disabled = config[sides] === MAX_PER_TYPE;
    }

    count.textContent = `${sum} de ${MAX_TOTAL} dados en la mesa`;
  }

  function change(sides, delta) {
    config = clampConfig({
      ...config,
      [sides]: config[sides] + delta,
    });

    update();
    onChange(config);
  }

  for (const sides of DIE_TYPES) {
    const item = document.createElement('li');
    const chip = document.createElement('span');
    const name = document.createElement('span');
    const stepper = document.createElement('div');
    const minus = stepButton('−', `Quitar un d${sides}`);
    const value = document.createElement('output');
    const plus = stepButton('+', `Agregar un d${sides}`);

    item.style.setProperty('--die', `var(--die-${sides})`);
    item.style.setProperty('--die-ink', `var(--die-${sides}-ink)`);
    chip.className = 'chip';
    chip.textContent = `d${sides}`;
    name.className = 'die-name';
    name.textContent = `${sides} caras`;
    stepper.className = 'stepper';
    value.setAttribute('aria-live', 'polite');
    value.setAttribute('aria-label', `Cantidad de d${sides}`);

    minus.addEventListener('click', () => change(sides, -1));
    plus.addEventListener('click', () => change(sides, 1));

    stepper.append(minus, value, plus);
    item.append(chip, name, stepper);
    list.appendChild(item);

    rows.set(sides, {
      minus,
      value,
      plus,
    });
  }

  resetButton.addEventListener('click', () => {
    config = { ...DEFAULT_CONFIG };
    update();
    onReset(config);
  });

  openButton.addEventListener('click', () => dialog.showModal());

  // Cierra al tocar fuera del panel
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    const outside =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom;

    if (outside) {
      dialog.close();
    }
  });

  update();

  return {
    setEnabled(enabled) {
      openButton.disabled = !enabled;
    },
  };
}
