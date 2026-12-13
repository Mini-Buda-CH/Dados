const THRESHOLD = 15;
const COOLDOWN = 1000;

// Compara dos lecturas de aceleración con gravedad, en m/s²
export function isShake(prev, next) {
  const dx = next.x - prev.x;
  const dy = next.y - prev.y;
  const dz = next.z - prev.z;

  return Math.hypot(dx, dy, dz) > THRESHOLD;
}

function start(onShake) {
  let prev = null;
  let last = 0;

  window.addEventListener('devicemotion', (event) => {
    const a = event.accelerationIncludingGravity;

    if (!a || a.x === null) {
      return;
    }

    const next = { x: a.x, y: a.y, z: a.z };
    const now = Date.now();

    if (prev && isShake(prev, next) && now - last > COOLDOWN) {
      last = now;
      onShake();
    }

    prev = next;
  });
}

async function askPermission() {
  try {
    return await DeviceMotionEvent.requestPermission() === 'granted';
  } catch {
    // Errores: iOS lo rechaza si no viene de un toque
    return false;
  }
}

// Pide permiso al cargar y, si se rechaza, en el primer toque de Tirar
export async function listenShake(onShake, gestureTarget) {
  if (typeof DeviceMotionEvent === 'undefined') {
    return;
  }

  if (typeof DeviceMotionEvent.requestPermission !== 'function' || await askPermission()) {
    start(onShake);
    return;
  }

  gestureTarget.addEventListener('click', async () => {
    if (await askPermission()) {
      start(onShake);
    }
  }, { once: true });
}
