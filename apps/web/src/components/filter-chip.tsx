import type { ReactNode } from 'react';

// «FilterChip» de docs/diseno.md: un valor elegido con su × para quitarlo. La × mide 32 px
// (excepción a los 44 px) y lleva `aria-label`, porque su texto es solo un glifo.
export function FilterChip({
  children,
  removeLabel,
  onRemove,
}: {
  children: ReactNode;
  removeLabel: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 border border-primary pr-1 pl-2.5 text-xs text-strong">
      {children}
      <button
        type="button"
        aria-label={removeLabel}
        onClick={onRemove}
        className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center text-primary hover:text-strong"
      >
        ×
      </button>
    </span>
  );
}
