import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// Lavi, copiada píxel a píxel del canvas (artboard «Login»): una letra por píxel, `.` vacío.
// Sus colores no son tokens del tema: son de la mascota y solo viven aquí.
const pixels = [
  '........w.........',
  '.......www........',
  '........w.........',
  '..oo....a....oo...',
  '.obbo...a...obbo..',
  '.obrbooooooobrbo..',
  '.obbbbbbbbbbbbbo..',
  'obbwwbbbbbbbbbbbo.',
  'obwbbbbbbbbbbbbbo.',
  'obbbebbbbbbbebbbo.',
  'obbbebbbbbbbebbbo.',
  'obrrbbbobobbbrrbo.',
  'obbbbbbbobbbbbbbo.',
  'osbbbbbbbbbbbbbso.',
  '.ossssssssssssso..',
  '..ooooooooooooo...',
];

const palette: Record<string, string> = {
  w: '#efe9ff', // brillo y antena
  a: '#8f7bdc', // tallo de la antena
  o: '#4a3a8c', // contorno
  b: '#bfaef7', // cuerpo
  r: '#dcc6fb', // orejas y mejillas
  e: '#2a1f55', // ojos
  s: '#9f8be6', // sombra
};

// Un `rect` por tramo seguido del mismo color en cada fila, como el SVG del canvas.
const rects = pixels.flatMap((row, y) => {
  const runs: { x: number; y: number; width: number; fill: string }[] = [];
  for (let x = 0; x < row.length;) {
    const char = row.charAt(x);
    let end = x + 1;
    while (row.charAt(end) === char) end++;
    const fill = palette[char];
    if (fill) runs.push({ x, y, width: end - x, fill });
    x = end;
  }
  return runs;
});

export function LaviSprite({ bubble, className }: { bubble?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-end gap-5', className)}>
      <svg
        role="img"
        aria-label="Lavi, la mascota"
        viewBox="0 0 18 16"
        width="126"
        height="112"
        shapeRendering="crispEdges"
        className="block shrink-0 animate-lavi motion-reduce:animate-none"
      >
        {rects.map(({ x, y, width, fill }) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={width} height={1} fill={fill} />
        ))}
      </svg>
      {bubble && <div className="mb-6 border bg-surface px-3.5 py-2.5">{bubble}</div>}
    </div>
  );
}
