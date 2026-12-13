const HINT = 'Pulsa Tirar para lanzar';

// Ficha de un tipo de dado con sus valores, también la usa el historial
export function groupItem(group) {
  const item = document.createElement('li');
  const chip = document.createElement('span');
  const values = document.createElement('span');

  item.style.setProperty('--die', `var(--die-${group.sides})`);
  item.style.setProperty('--die-ink', `var(--die-${group.sides}-ink)`);
  chip.className = 'chip';
  chip.textContent = `${group.values.length}d${group.sides}`;
  values.textContent = group.values.join(' + ');

  item.append(chip, values);

  return item;
}

// Muestra el total y el desglose por tipo
export function showResult({ total, groups }) {
  document.getElementById('total').textContent = total;
  document.getElementById('detail').replaceChildren(...groups.map(groupItem));
}

// Vuelve al estado inicial antes de tirar
export function clearResult() {
  const item = document.createElement('li');

  item.className = 'hint';
  item.textContent = HINT;
  document.getElementById('total').textContent = '';
  document.getElementById('detail').replaceChildren(item);
}
