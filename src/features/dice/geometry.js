import * as THREE from 'three';

// Altura del anillo del d10 para que sus caras queden planas
const D10_RING = 1 / (2 / (1 - Math.cos(Math.PI / 5)) - 1);

// Lado del cubo con las esquinas a distancia 1 del centro
const CUBE_SIDE = 2 / Math.sqrt(3);

// Ancho del borde biselado, con el dado de radio 1
const BEVEL = 0.05;

const cache = new Map();

function d10Source() {
  const top = [0, 1, 0];
  const bottom = [0, -1, 0];
  const upper = [];
  const lower = [];

  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * Math.PI) / 5;
    const b = a + Math.PI / 5;

    upper.push([Math.cos(a), D10_RING, Math.sin(a)]);
    lower.push([Math.cos(b), -D10_RING, Math.sin(b)]);
  }

  const points = [];

  for (let k = 0; k < 5; k++) {
    const next = (k + 1) % 5;

    points.push(top, upper[k], lower[k]);
    points.push(top, lower[k], upper[next]);
    points.push(bottom, lower[k], upper[next]);
    points.push(bottom, upper[next], lower[next]);
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));

  return geometry;
}

function sourceFor(sides) {
  switch (sides) {
    case 4:
      return new THREE.TetrahedronGeometry(1);
    case 6:
      return new THREE.BoxGeometry(CUBE_SIDE, CUBE_SIDE, CUBE_SIDE);
    case 8:
      return new THREE.OctahedronGeometry(1);
    case 10:
      return d10Source();
    case 12:
      return new THREE.DodecahedronGeometry(1);
    case 20:
      return new THREE.IcosahedronGeometry(1);
  }
}

// Junta los triángulos que comparten plano en una sola cara
function groupFaces(source) {
  const flat = source.index ? source.toNonIndexed() : source;
  const position = flat.getAttribute('position');
  const faces = [];

  for (let i = 0; i < position.count; i += 3) {
    let a = new THREE.Vector3().fromBufferAttribute(position, i);
    let b = new THREE.Vector3().fromBufferAttribute(position, i + 1);
    let c = new THREE.Vector3().fromBufferAttribute(position, i + 2);

    const normal = new THREE.Vector3()
      .subVectors(b, a)
      .cross(new THREE.Vector3().subVectors(c, a))
      .normalize();

    const center = a.clone().add(b).add(c);

    if (normal.dot(center) < 0) {
      [b, c] = [c, b];
      normal.negate();
    }

    let face = faces.find((f) => f.normal.dot(normal) > 0.999);

    if (!face) {
      face = {
        normal,
        triangles: [],
      };
      faces.push(face);
    }

    face.triangles.push([a, b, c]);
  }

  return faces;
}

// Centro, dirección de arriba y escala de cada cara para el texto
function frameFace(face) {
  const points = [];

  for (const point of face.triangles.flat()) {
    if (!points.some((p) => p.distanceTo(point) < 1e-5)) {
      points.push(point);
    }
  }

  const center = new THREE.Vector3();

  points.forEach((p) => center.add(p));
  center.divideScalar(points.length);

  const distances = points.map((p) => p.distanceTo(center));
  const longest = Math.max(...distances);
  const regular = longest - Math.min(...distances) < 1e-4;

  let target;

  if (regular && points.length % 2 === 0) {
    // Cara cuadrada: arriba apunta al centro de un borde
    const first = points[0];
    const neighbor = points
      .slice(1)
      .sort((p, q) => p.distanceTo(first) - q.distanceTo(first))[0];

    target = first.clone().add(neighbor).multiplyScalar(0.5);
  } else {
    target = points[distances.indexOf(longest)];
  }

  const up = target
    .clone()
    .sub(center)
    .projectOnPlane(face.normal)
    .normalize();

  const right = up.clone().cross(face.normal);

  return {
    center,
    up,
    right,
    scale: longest,
  };
}

// Caras opuestas suman sides + 1, como en un dado real
function assignValues(faces, sides) {
  let next = 1;

  for (const face of faces) {
    if (face.value) {
      continue;
    }

    face.value = next;
    next += 1;

    const opposite = faces.find((f) => !f.value && f.normal.dot(face.normal) < -0.999);

    if (opposite) {
      opposite.value = sides + 1 - face.value;
    }
  }

  // d4 sin caras opuestas: numeración seguida
  if (new Set(faces.map((f) => f.value)).size !== sides) {
    faces.forEach((face, i) => {
      face.value = i + 1;
    });
  }
}

// Índice del vértice en la lista compartida, para encontrar aristas y esquinas
function vertexId(vertices, point) {
  let id = vertices.findIndex((v) => v.distanceTo(point) < 1e-5);

  if (id === -1) {
    id = vertices.push(point.clone()) - 1;
  }

  return id;
}

// Vértices de la cara en orden alrededor de su centro
function outline(face, frame, vertices) {
  const ids = [...new Set(face.triangles.flat().map((p) => vertexId(vertices, p)))];

  const angle = (id) => {
    const offset = vertices[id].clone().sub(frame.center);

    return Math.atan2(offset.dot(frame.up), offset.dot(frame.right));
  };

  return ids.sort((a, b) => angle(a) - angle(b));
}

// Mueve cada vértice hacia adentro para dejar un borde del mismo ancho en cada arista
function inset(ids, vertices) {
  return ids.map((id, i) => {
    const point = vertices[id];
    const prev = vertices[ids.at(i - 1)];
    const next = vertices[ids[(i + 1) % ids.length]];
    const u = prev.clone().sub(point).normalize();
    const v = next.clone().sub(point).normalize();
    const sin = u.clone().cross(v).length();

    return point.clone().add(u.add(v).multiplyScalar(BEVEL / sin));
  });
}

function build(sides) {
  const faces = groupFaces(sourceFor(sides));

  console.assert(faces.length === sides, 'caras incorrectas', sides, faces.length);

  assignValues(faces, sides);

  const positions = [];
  const normals = [];
  const uvs = [];
  const geometry = new THREE.BufferGeometry();
  const vertices = [];
  const edges = new Map();
  const corners = new Map();

  // Triángulo con las caras hacia afuera; la normal de cada vértice suaviza el bisel
  const triangle = (points, pointNormals, uv) => {
    const [a, b, c] = points;
    const facing = b.clone().sub(a).cross(c.clone().sub(a)).dot(a);
    const order = facing < 0 ? [0, 2, 1] : [0, 1, 2];

    for (const i of order) {
      positions.push(points[i].x, points[i].y, points[i].z);
      normals.push(pointNormals[i].x, pointNormals[i].y, pointNormals[i].z);
      uvs.push(...(uv ? uv(points[i]) : [0, 0]));
    }
  };

  faces.forEach((face, index) => {
    const frame = frameFace(face);
    const start = positions.length / 3;
    const ids = outline(face, frame, vertices);
    const inner = inset(ids, vertices);
    const n = face.normal;

    const faceUv = (point) => {
      const offset = point.clone().sub(frame.center);

      return [
        0.5 + offset.dot(frame.right) / (2 * frame.scale),
        0.5 + offset.dot(frame.up) / (2 * frame.scale),
      ];
    };

    face.up = frame.up;

    for (let i = 1; i < inner.length - 1; i++) {
      triangle([inner[0], inner[i], inner[i + 1]], [n, n, n], faceUv);
    }

    geometry.addGroup(start, positions.length / 3 - start, index);

    ids.forEach((id, i) => {
      const nextId = ids[(i + 1) % ids.length];
      const key = Math.min(id, nextId) + '-' + Math.max(id, nextId);
      const side = {
        normal: n,
        [id]: inner[i],
        [nextId]: inner[(i + 1) % ids.length],
      };

      edges.set(key, [...(edges.get(key) ?? []), side]);
      corners.set(id, [...(corners.get(id) ?? []), { normal: n, point: inner[i] }]);
    });
  });

  const start = positions.length / 3;

  // Bisel de las aristas: un cuadro entre las dos caras vecinas
  for (const [key, [a, b]] of edges) {
    const [p, q] = key.split('-');

    triangle([a[p], a[q], b[q]], [a.normal, a.normal, b.normal]);
    triangle([a[p], b[q], b[p]], [a.normal, b.normal, b.normal]);
  }

  // Bisel de las esquinas: un polígono con las copias del vértice de cada cara
  corners.forEach((list, id) => {
    const axis = vertices[id].clone().normalize();
    const base = list[0].point.clone().sub(vertices[id]).projectOnPlane(axis).normalize();
    const side = axis.clone().cross(base);

    const angle = ({ point }) => {
      const offset = point.clone().sub(vertices[id]);

      return Math.atan2(offset.dot(side), offset.dot(base));
    };

    list.sort((x, y) => angle(x) - angle(y));

    for (let i = 1; i < list.length - 1; i++) {
      triangle(
        [list[0].point, list[i].point, list[i + 1].point],
        [list[0].normal, list[i].normal, list[i + 1].normal],
      );
    }
  });

  geometry.addGroup(start, positions.length / 3 - start, faces.length);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

  return {
    geometry,
    faces: faces.map((face) => ({
      value: face.value,
      normal: face.normal,
      up: face.up,
    })),
  };
}

// Una geometría por tipo, compartida por todos sus dados
export function dieShape(sides) {
  if (!cache.has(sides)) {
    cache.set(sides, build(sides));
  }

  return cache.get(sides);
}
