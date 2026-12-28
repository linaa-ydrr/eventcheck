import { useMemo } from 'react';

const COLUMNS = 20;
const ROWS = 7;

const PALETTES = {
  CONFERENCE: { background: '#2447f0', modules: '#ffffff', accent: '#ffc22e' },
  HACKATHON: { background: '#10204a', modules: '#bfe0ff', accent: '#ffc22e' },
  ATELIER: { background: '#ffc22e', modules: '#10204a', accent: '#2447f0' },
  SORTIE: { background: '#bfe0ff', modules: '#2447f0', accent: '#10204a' },
};

/** Générateur pseudo-aléatoire : un même événement garde toujours le même motif. */
function createRandom(seed) {
  let state = (seed * 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function buildModules(seed) {
  const random = createRandom(seed);
  const modules = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLUMNS; x += 1) {
      // Les modules se densifient vers la droite, comme un code qui se dessine.
      if (random() < 0.08 + (x / COLUMNS) * 0.55) modules.push({ x, y, accent: random() < 0.16 });
    }
  }
  return modules;
}

/** Bandeau inspiré des modules d'un QR code, unique pour chaque événement. */
export default function EventPattern({ seed, type, className = '' }) {
  const palette = PALETTES[type];
  const modules = useMemo(() => buildModules(seed), [seed]);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${COLUMNS} ${ROWS}`}
      preserveAspectRatio="xMaxYMid slice"
      shapeRendering="crispEdges"
      className={`block w-full ${className}`}
      style={{ backgroundColor: palette.background }}
    >
      {modules.map(({ x, y, accent }) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="1"
          height="1"
          fill={accent ? palette.accent : palette.modules}
        />
      ))}
    </svg>
  );
}
