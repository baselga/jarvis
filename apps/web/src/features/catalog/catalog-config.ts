import {
  CreateAuthorRequestSchema,
  CreateGenreRequestSchema,
  CreateSagaRequestSchema,
} from '@jarvis/schemas';

import type { BookSearch } from '@/features/books/search';

import type { CatalogNameFormSchema } from './catalog-name-form';

// Autores, géneros y sagas solo tienen `id` y `name`: una pantalla genérica que cambia textos,
// recurso de la API y filtro de libros. `kind` es también el recurso (y el prefijo de la clave).
export type CatalogKind = 'authors' | 'genres' | 'sagas';

export const catalogKinds: readonly CatalogKind[] = ['authors', 'genres', 'sagas'];

type CatalogConfig = {
  to: '/gestion/catalogo/autores' | '/gestion/catalogo/generos' | '/gestion/catalogo/sagas';
  title: string;
  navLabel: string;
  formSchema: CatalogNameFormSchema;
  createPlaceholder: string;
  created: (name: string) => string;
  renamed: (name: string) => string;
  deleted: (name: string) => string;
  empty: string;
  noMatch: (q: string) => string;
  bookSearch: (id: string) => Pick<BookSearch, 'authorId' | 'genreId' | 'sagaId'>;
};

// Frases enteras por tipo en vez de plantillas con género gramatical: se leen mejor.
export const catalogConfig: Record<CatalogKind, CatalogConfig> = {
  authors: {
    to: '/gestion/catalogo/autores',
    title: '~/catálogo/autores',
    navLabel: 'autores',
    formSchema: CreateAuthorRequestSchema,
    createPlaceholder: '+ nuevo autor…',
    created: (name) => `Autor «${name}» creado`,
    renamed: (name) => `Autor «${name}» renombrado`,
    deleted: (name) => `Autor «${name}» borrado`,
    empty: 'Aún no hay autores.',
    noMatch: (q) => `Ningún autor contiene «${q}».`,
    bookSearch: (id) => ({ authorId: id }),
  },
  genres: {
    to: '/gestion/catalogo/generos',
    title: '~/catálogo/géneros',
    navLabel: 'géneros',
    formSchema: CreateGenreRequestSchema,
    createPlaceholder: '+ nuevo género…',
    created: (name) => `Género «${name}» creado`,
    renamed: (name) => `Género «${name}» renombrado`,
    deleted: (name) => `Género «${name}» borrado`,
    empty: 'Aún no hay géneros.',
    noMatch: (q) => `Ningún género contiene «${q}».`,
    bookSearch: (id) => ({ genreId: id }),
  },
  sagas: {
    to: '/gestion/catalogo/sagas',
    title: '~/catálogo/sagas',
    navLabel: 'sagas',
    formSchema: CreateSagaRequestSchema,
    createPlaceholder: '+ nueva saga…',
    created: (name) => `Saga «${name}» creada`,
    renamed: (name) => `Saga «${name}» renombrada`,
    deleted: (name) => `Saga «${name}» borrada`,
    empty: 'Aún no hay sagas.',
    noMatch: (q) => `Ninguna saga contiene «${q}».`,
    bookSearch: (id) => ({ sagaId: id }),
  },
};
