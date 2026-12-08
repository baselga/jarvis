import type { CreateAuthorRequestSchema } from '@jarvis/schemas';
import type { z } from 'zod';

// El formulario de nombre (crear y renombrar) usa el `Create<X>RequestSchema` de cada tipo tal
// cual (`catalogConfig[kind].formSchema`): `{ name }` con `trim`, `min(1)` y `max(200)`, las
// reglas de la API. Los tres son iguales; estos son sus tipos comunes. La salida ya va recortada.
export type CatalogNameFormSchema = typeof CreateAuthorRequestSchema;
export type CatalogNameFormInput = z.input<CatalogNameFormSchema>;
export type CatalogNameFormOutput = z.output<CatalogNameFormSchema>;
