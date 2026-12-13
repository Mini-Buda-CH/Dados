import { DIE_TYPES, MAX_PER_TYPE } from '../roll/roll.js';
import { groupItem } from '../result/result.js';

export const MAX_HISTORY = 10;

const KEY = 'dados-historial';

function validGroup(group) {
  return (
    DIE_TYPES.includes(group?.sides) &&
    Array.isArray(group.values) &&
    group.values.length >= 1 &&
    group.values.length <= MAX_PER_TYPE &&
    group.values.every((v) => Number.isInteger(v) && v >= 1 && v <= group.sides)
  );
}

// Errores: descarta lo guardado que no tenga la forma esperada
export function sanitizeHistory(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter((entry) => Array.isArray(entry?.groups) && entry.groups.length > 0 && entry.groups.every(validGroup))
    .map((entry) => ({
      total: entry.groups.reduce((sum, g) => sum + g.values.reduce((a, b) => a + b, 0), 0),
      groups: entry.groups.map((g) => ({
        sides: g.sides,
        values: [...g.values],
      })),
    }))
    .slice(0, MAX_HISTORY);
}

// Pone la tirada nueva primero y conserva las últimas 10
export function addEntry(list, summary) {
  const entry = {
    total: summary.total,
    groups: summary.groups.map((g) => ({
      sides: g.sides,
      values: [...g.values],
    })),
  };

  return [entry, ...list].slice(0, MAX_HISTORY);
}

function load() {
  try {
    return sanitizeHistory(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Sin guardado el historial dura hasta recargar
  }
}

// Panel plegable con las últimas tiradas
export function createHistory() {
  const count = document.getElementById('historyCount');
  const listEl = document.getElementById('historyList');
  const empty = document.getElementById('historyEmpty');
  const clearButton = document.getElementById('clearHistoryBtn');

  let list = load();

  function render() {
    listEl.replaceChildren(
      ...list.map((entry) => {
        const item = document.createElement('li');
        const total = document.createElement('span');
        const detail = document.createElement('ul');

        total.className = 'history-total';
        total.textContent = entry.total;
        detail.className = 'detail';
        detail.append(...entry.groups.map(groupItem));
        item.append(total, detail);

        return item;
      }),
    );

    count.textContent = list.length;
    empty.hidden = list.length > 0;
    listEl.hidden = list.length === 0;
    clearButton.hidden = list.length === 0;
  }

  clearButton.addEventListener('click', () => {
    list = [];
    save(list);
    render();
  });

  render();

  return {
    add(summary) {
      list = addEntry(list, summary);
      save(list);
      render();
    },
  };
}
