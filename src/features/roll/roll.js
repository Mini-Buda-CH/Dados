// Tipos de dado por número de caras
export const DIE_TYPES = [4, 6, 8, 10, 12, 20];

export const MAX_PER_TYPE = 9;

export const DEFAULT_CONFIG = {
  4: 0,
  6: 1,
  8: 0,
  10: 0,
  12: 0,
  20: 0,
};

// Entero aleatorio de 1 a sides sin sesgo
export function cryptoRandom(sides) {
  const limit = Math.floor(0x100000000 / sides) * sides;
  const buffer = new Uint32Array(1);

  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);

  return (buffer[0] % sides) + 1;
}

// Deja cada cantidad entre 0 y 9 y exige al menos un dado
export function clampConfig(config) {
  const clean = {};
  let total = 0;

  for (const sides of DIE_TYPES) {
    const raw = Number(config?.[sides]);
    const count = Number.isFinite(raw) ? Math.trunc(raw) : 0;

    clean[sides] = Math.min(MAX_PER_TYPE, Math.max(0, count));
    total += clean[sides];
  }

  return total > 0 ? clean : { ...DEFAULT_CONFIG };
}

export function rollDie(sides, random = cryptoRandom) {
  return random(sides);
}

// Lista de dados en orden de tipo, cada uno con su valor
export function rollSet(config, random = cryptoRandom) {
  const rolls = [];

  for (const sides of DIE_TYPES) {
    for (let i = 0; i < config[sides]; i++) {
      rolls.push({
        sides,
        value: rollDie(sides, random),
      });
    }
  }

  return rolls;
}

// Total y desglose por tipo
export function summarize(rolls) {
  const groups = [];

  for (const sides of DIE_TYPES) {
    const values = rolls
      .filter((roll) => roll.sides === sides)
      .map((roll) => roll.value);

    if (values.length > 0) {
      groups.push({
        sides,
        values,
        sum: values.reduce((a, b) => a + b, 0),
      });
    }
  }

  return {
    total: groups.reduce((a, group) => a + group.sum, 0),
    groups,
  };
}
