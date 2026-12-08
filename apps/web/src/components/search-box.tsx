import { useEffect, useId, useState } from 'react';

import { cn } from '@/lib/utils';

const DEBOUNCE_MS = 300;

// El texto vacío o solo de espacios no es una búsqueda.
function toQuery(text: string) {
  return text.trim() === '' ? undefined : text;
}

// «SearchBox» de docs/diseno.md. `value` es el `q` de la URL; el texto vive aquí y llama a
// `onSearch` 300 ms después de la última tecla, para no navegar (ni pedir) con cada letra.
// Si `value` cambia desde fuera («quitar búsqueda»), el texto se pone al día.
export function SearchBox({
  value,
  onSearch,
  placeholder,
  className,
}: {
  value: string | undefined;
  onSearch: (q: string | undefined) => void;
  placeholder?: string;
  className?: string;
}) {
  const id = useId();
  const [text, setText] = useState(value ?? '');
  const [syncedValue, setSyncedValue] = useState(value);
  // Lo mandado que la URL aún no ha traído (`null`: nada pendiente). La URL tarda en traerlo
  // (espera al loader) y entretanto se puede seguir escribiendo: cuando llega, es el eco de lo
  // nuestro y no debe pisar el texto. El eco solo cuenta una vez: si luego vuelve ese mismo
  // `q` («atrás» en el historial), ya es un cambio de fuera.
  const [sent, setSent] = useState<string | undefined | null>(null);

  // Ajuste durante el render (no en un efecto): el texto nuevo sale ya en este render.
  // Si la URL trae lo que hemos mandado o escrito, se deja el texto como está.
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value === sent) setSent(null);
    else if (value !== toQuery(text)) setText(value ?? '');
  }

  // Cada tecla (o un cambio desde fuera) cancela la espera anterior; si el texto ya es lo que
  // dice la URL, no hay nada que mandar.
  useEffect(() => {
    const q = toQuery(text);
    if (q === value) return;
    const timer = setTimeout(() => {
      setSent(q);
      onSearch(q);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);

  return (
    <div className={cn('flex min-h-11 items-center border bg-surface', className)}>
      <label htmlFor={id} className="shrink-0 pl-3 font-bold text-primary">
        <span className="max-md:hidden">buscar </span>›
      </label>
      <input
        id={id}
        type="search"
        aria-label="Buscar"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        className="h-11 min-w-0 flex-1 bg-transparent px-2.5 text-strong placeholder:text-muted-foreground focus-visible:-outline-offset-2"
      />
    </div>
  );
}
