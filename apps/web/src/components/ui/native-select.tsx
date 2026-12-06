import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

// Un `<select>` de verdad con el aspecto de `Input`. El estilo vive en `.native-select`
// (index.css): la flecha y `::picker(select)` no se pueden escribir cómodamente con clases.
function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return <select data-slot="native-select" className={cn('native-select', className)} {...props} />;
}

export { NativeSelect };
