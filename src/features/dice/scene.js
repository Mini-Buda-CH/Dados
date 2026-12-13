import * as THREE from 'three';

import { dieShape } from './geometry.js';
import { dieMaterials } from './faces.js';

// Tamaño visual de cada tipo para que se vean parejos
const DIE_SCALE = {
  4: 1.3,
  6: 0.95,
  8: 1.1,
  10: 1.05,
  12: 1.05,
  20: 1.05,
};

const SPACING = 2.7;
const FOV = 30;
const DURATION = 1100;
const STAGGER = 40;

// Inclinación final para que se note el volumen, menor a la mitad del ángulo entre caras del d20
const LEAN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.24, 0.18, 0));

const reduced =matchMedia('(prefers-reduced-motion: reduce)');

const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Pose de reposo en tres cuartos para que se note el volumen
function restPose() {
  return new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.55 + Math.random() * 0.3, -0.6 - Math.random() * 0.3, 0.1),
  );
}

export function createScene(container) {
  let renderer;

  // Errores: sin WebGL no hay escena
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  const dice = [];

  keyLight.position.set(-4, 6, 9);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1c4a, 1.5));
  scene.add(keyLight);

  let frame = 0;

  function render() {
    renderer.render(scene, camera);
  }

  // Coloca los dados en una grilla y ajusta la cámara para verlos todos
  function layout() {
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    const aspect = width / height;
    const count = dice.length;
    const cols = Math.max(1, Math.min(count, Math.ceil(Math.sqrt(count * aspect))));
    const rows = Math.ceil(count / cols);

    dice.forEach((die, i) => {
      const row = Math.floor(i / cols);
      const inRow = row === rows - 1 ? count - row * cols : cols;
      const col = i % cols;

      die.home.set(
        (col - (inRow - 1) / 2) * SPACING,
        ((rows - 1) / 2 - row) * SPACING,
        0,
      );

      die.mesh.position.copy(die.home);
    });

    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const halfH = (rows * SPACING) / 2;
    const halfW = (cols * SPACING) / 2;
    const distance = Math.max(halfH / tan, halfW / (tan * aspect), 6.5);

    camera.aspect = aspect;
    camera.position.set(0, 0, distance + 1.2);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  // Giro final que deja la cara elegida mirando a la cámara y derecha
  function targetPose(die, value) {
    const face = die.faces.find((f) => f.value === value);
    const toCamera = camera.position.clone().sub(die.home).normalize();
    const facing = new THREE.Quaternion().setFromUnitVectors(face.normal, toCamera);
    const up = face.up.clone().applyQuaternion(facing);
    const screenUp = new THREE.Vector3(0, 1, 0).projectOnPlane(toCamera).normalize();
    const sign = Math.sign(up.clone().cross(screenUp).dot(toCamera)) || 1;
    const tilt = (Math.random() - 0.5) * 0.3;
    const upright = new THREE.Quaternion().setFromAxisAngle(toCamera, sign * up.angleTo(screenUp) + tilt);

    return LEAN.clone().multiply(upright.multiply(facing));
  }

  // Revisa que la cara de frente sea la del resultado
  function faceShown(die) {
    const toCamera = camera.position.clone().sub(die.home).normalize();
    let best = die.faces[0];
    let bestDot = -Infinity;

    for (const face of die.faces) {
      const dot = face.normal.clone().applyQuaternion(die.mesh.quaternion).dot(toCamera);

      if (dot > bestDot) {
        bestDot = dot;
        best = face;
      }
    }

    return best.value;
  }

  function setDice(config) {
    cancelAnimationFrame(frame);

    for (const die of dice) {
      scene.remove(die.mesh);
    }

    dice.length = 0;

    for (const sides of Object.keys(config).map(Number).sort((a, b) => a - b)) {
      const shape = dieShape(sides);

      for (let i = 0; i < config[sides]; i++) {
        const mesh = new THREE.Mesh(shape.geometry, dieMaterials(sides, shape.faces));

        mesh.scale.setScalar(DIE_SCALE[sides]);
        mesh.quaternion.copy(restPose());
        scene.add(mesh);

        dice.push({
          mesh,
          sides,
          faces: shape.faces,
          home: new THREE.Vector3(),
        });
      }
    }

    layout();
  }

  // Anima la tirada y termina en los valores dados
  function roll(values) {
    cancelAnimationFrame(frame);

    const plans = dice.map((die, i) => ({
      die,
      start: die.mesh.quaternion.clone(),
      target: targetPose(die, values[i]),
      axis: new THREE.Vector3().randomDirection(),
      turns: 2 + Math.random() * 1.5,
      delay: Math.min(i * STAGGER, 600),
    }));

    const finish = () => {
      for (const plan of plans) {
        plan.die.mesh.quaternion.copy(plan.target);
        plan.die.mesh.position.copy(plan.die.home);
      }

      render();

      dice.forEach((die, i) => {
        console.assert(faceShown(die) === values[i], 'cara incorrecta', die.sides, values[i]);
      });
    };

    if (reduced.matches) {
      finish();

      return Promise.resolve();
    }

    const t0 = performance.now();
    const total = DURATION + plans[plans.length - 1].delay;
    const spin = new THREE.Quaternion();

    return new Promise((resolve) => {
      const step = (now) => {
        const elapsed = now - t0;

        for (const plan of plans) {
          const t = Math.min(1, Math.max(0, (elapsed - plan.delay) / DURATION));
          const e = easeOut(t);
          const hop = Math.abs(Math.sin(t * Math.PI * 2.5)) * Math.pow(1 - t, 2) * 2.2;

          spin.setFromAxisAngle(plan.axis, (1 - e) * plan.turns * Math.PI * 2);
          spin.multiply(plan.target);
          plan.die.mesh.quaternion.slerpQuaternions(plan.start, spin, e);
          plan.die.mesh.position.set(plan.die.home.x, plan.die.home.y, plan.die.home.z + hop);
        }

        render();

        if (elapsed < total) {
          frame = requestAnimationFrame(step);
        } else {
          finish();
          resolve();
        }
      };

      frame = requestAnimationFrame(step);
    });
  }

  new ResizeObserver(layout).observe(container);

  return {
    setDice,
    roll,
  };
}
