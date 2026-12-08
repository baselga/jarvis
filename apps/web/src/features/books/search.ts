import { z } from 'zod';

// Search params del listado de libros (docs/rutas.md). Cada campo con `.catch()`: una URL mal
// escrita cae en el valor por defecto en vez de romper la página.
export const bookSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  authorId: z.uuid().optional().catch(undefined),
  genreId: z.uuid().optional().catch(undefined),
  sagaId: z.uuid().optional().catch(undefined),
  loaned: z.boolean().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

export type BookSearch = z.input<typeof bookSearchSchema>;

// Lo que no se escribe en la URL (`stripSearchParams`).
export const bookSearchDefaults = { page: 1 };
