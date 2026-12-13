import { rollSet, summarize } from './features/roll/roll.js';
import { listenShake } from './features/roll/shake.js';
import { createScene } from './features/dice/scene.js';
import { createSettings } from './features/settings/settings.js';
import { loadConfig, saveConfig, clearConfig } from './features/settings/storage.js';
import { showResult, clearResult } from './features/result/result.js';
import { createHistory } from './features/history/history.js';

const stage = document.getElementById('stage');
const rollButton = document.getElementById('rollBtn');
const settingsDialog = document.getElementById('settings');

let config = loadConfig();
let rolling = false;

// Espera la fuente para que los números de las caras salgan con Nunito
try {
  await document.fonts.load('900 64px Nunito');
} catch {
  // Sin la fuente se usa la del sistema
}

const scene = createScene(stage);

// Errores: aviso si el navegador no muestra 3D
if (!scene) {
  stage.classList.add('no-3d');
  stage.textContent = 'Tu navegador no puede mostrar los dados en 3D. Los resultados siguen funcionando.';
}

function applyConfig(next) {
  config = next;
  scene?.setDice(config);
  clearResult();
}

const history = createHistory();

const settings = createSettings({
  initial: config,
  onChange(next) {
    applyConfig(next);
    saveConfig(next);
  },
  onReset(next) {
    applyConfig(next);
    clearConfig();
  },
});

async function roll() {
  if (rolling) {
    return;
  }

  rolling = true;
  rollButton.disabled = true;
  settings.setEnabled(false);

  const rolls = rollSet(config);

  await scene?.roll(rolls.map((r) => r.value));

  const summary = summarize(rolls);

  showResult(summary);
  history.add(summary);

  rolling = false;
  rollButton.disabled = false;
  settings.setEnabled(true);
}

// Tira con la barra espaciadora fuera del panel y de otros controles
function onKey(event) {
  if (event.code !== 'Space' || event.repeat) {
    return;
  }

  if (settingsDialog.open || event.target.closest('button, summary, a, input')) {
    return;
  }

  event.preventDefault();
  roll();
}

rollButton.addEventListener('click', roll);
document.addEventListener('keydown', onKey);
listenShake(roll, rollButton);
applyConfig(config);
