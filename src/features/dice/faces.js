import * as THREE from 'three';

const SIZE = 256;

// Colores de cada dado
export const DIE_COLORS = {
  4: {
    body: '#57f287',
    ink: '#0e0f2d',
  },
  6: {
    body: '#f6f6f6',
    ink: '#23272a',
  },
  8: {
    body: '#00b0f4',
    ink: '#0e0f2d',
  },
  10: {
    body: '#fda220',
    ink: '#0e0f2d',
  },
  12: {
    body: '#eb459e',
    ink: '#ffffff',
  },
  20: {
    body: '#de2761',
    ink: '#ffffff',
  },
};

// Tamaño del número según el espacio de cada cara
const TEXT_SCALE = {
  4: 0.3,
  8: 0.3,
  10: 0.26,
  12: 0.36,
  20: 0.26,
};

// Puntos del d6 en una cuadrícula de 3 por 3
const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

const cache = new Map();

function drawPips(ctx, value) {
  const step = SIZE * 0.2;
  const radius = SIZE * 0.065;

  for (const [x, y] of PIPS[value]) {
    ctx.beginPath();
    ctx.arc(SIZE / 2 + x * step, SIZE / 2 + y * step, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNumber(ctx, value, sides) {
  const height = SIZE * TEXT_SCALE[sides];
  const text = String(value);

  ctx.font = `900 ${height}px Nunito, ui-rounded, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, SIZE / 2, SIZE / 2 + height * 0.04);

  // Subraya 6 y 9 para no confundirlos
  if (sides > 8 && (value === 6 || value === 9)) {
    const width = ctx.measureText(text).width;

    ctx.fillRect(SIZE / 2 - width / 2, SIZE / 2 + height * 0.52, width, height * 0.09);
  }
}

function faceTexture(value, sides) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const colors = DIE_COLORS[sides];

  canvas.width = SIZE;
  canvas.height = SIZE;

  ctx.fillStyle = colors.body;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = colors.ink;

  if (sides === 6) {
    drawPips(ctx, value);
  } else {
    drawNumber(ctx, value, sides);
  }

  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  return texture;
}

// Un material por cara, en el mismo orden que la geometría, y al final el del bisel
export function dieMaterials(sides, faces) {
  if (!cache.has(sides)) {
    const materials = faces.map(
      (face) =>
        new THREE.MeshStandardMaterial({
          map: faceTexture(face.value, sides),
          roughness: 0.42,
          metalness: 0,
        }),
    );

    materials.push(
      new THREE.MeshStandardMaterial({
        color: DIE_COLORS[sides].body,
        roughness: 0.42,
        metalness: 0,
      }),
    );

    cache.set(sides, materials);
  }

  return cache.get(sides);
}
