/**
 * A memorable, stable codename for every problem (e.g. "VEGA-7Q4"), derived from its id.
 * Shown on cards, problem pages and in Space, so a problem is recognisable at a glance.
 */
const STARS = [
  "ALTAIR", "ANDROMEDA", "ANTARES", "AQUILA", "ARCTURUS", "ATLAS", "BELLATRIX", "CANOPUS", "CAPELLA", "CARINA",
  "CASTOR", "CEPHEUS", "CETUS", "CORVUS", "CYGNUS", "DENEB", "DRACO", "ELARA", "ELNATH", "ERIDANUS",
  "GEMMA", "HADAR", "HYDRA", "IZAR", "KAUS", "LACERTA", "LYRA", "MAIA", "MENSA", "MIRA",
  "MIZAR", "NASH", "NORMA", "NOVA", "ORION", "PAVO", "PERSEUS", "PHOENIX", "POLARIS", "POLLUX",
  "PROCYON", "PYXIS", "RIGEL", "SADR", "SAIPH", "SIRIUS", "SPICA", "TAURUS", "THUBAN", "VEGA",
  "VELA", "ZANIAH",
] as const;

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford-style: no I, L, O, U

/** FNV-1a 32-bit hash — small, fast and stable across runtimes. */
export function hash32(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function codename(id: string): string {
  const h = hash32(id);
  const star = STARS[h % STARS.length];
  let tail = "";
  let n = Math.floor(h / STARS.length);
  for (let i = 0; i < 3; i++) {
    tail += ALPHABET[n % ALPHABET.length];
    n = Math.floor(n / ALPHABET.length);
  }
  return `${star}-${tail}`;
}
