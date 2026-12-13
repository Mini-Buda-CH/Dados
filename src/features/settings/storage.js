import { DEFAULT_CONFIG, clampConfig } from '../roll/roll.js';

const KEY = 'dados-config';

// Errores: si el navegador bloquea el guardado se usa la configuración base
export function loadConfig() {
  try {
    return clampConfig(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config) {
  try {
    localStorage.setItem(KEY, JSON.stringify(config));
  } catch {
    // Sin guardado la app sigue funcionando
  }
}

export function clearConfig() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Sin guardado no hay nada que borrar
  }
}
