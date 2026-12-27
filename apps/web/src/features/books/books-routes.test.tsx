import type { AuthUser, BookDetail } from '@jarvis/schemas';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { guestUser } from '@/test/fixtures';
import { renderRoute } from '@/test/render';
import { server } from '@/test/server';

const meAs = (user: AuthUser) =>
  server.use(http.get('/api/auth/me', () => HttpResponse.json({ user })));

const authorId = '10000000-0000-4000-8000-000000000001';

// Uno prestado, con autor y saga con orden decimal; otro disponible, sin saga ni autores.
const foundation: BookDetail = {
  id: '20000000-0000-4000-8000-000000000001',
  title: 'Fundación e Imperio',
  sagaId: '30000000-0000-4000-8000-000000000001',
  sagaOrder: 2.5,
  isbn: null,
  year: 1952,
  language: 'es',
  location: null,
  notes: null,
  authors: [{ id: authorId, name: 'Isaac Asimov' }],
  genres: [],
  saga: { id: '30000000-0000-4000-8000-000000000001', name: 'Fundación' },
  activeLoan: {
    id: '40000000-0000-4000-8000-000000000001',
    bookId: '20000000-0000-4000-8000-000000000001',
    borrower: 'Bilbo',
    loanedAt: '2026-12-01',
    returnedAt: null,
  },
};

const anonymous: BookDetail = {
  id: '20000000-0000-4000-8000-000000000002',
  title: 'Lazarillo de Tormes',
  sagaId: null,
  sagaOrder: null,
  isbn: null,
  year: null,
  language: null,
  location: null,
  notes: null,
  authors: [],
  genres: [],
  saga: null,
  activeLoan: null,
};

const books = [foundation, anonymous];

const withBooks = (list: BookDetail[], total = list.length) =>
  server.use(http.get('/api/books', () => HttpResponse.json({ books: list, total })));

describe('listado de libros', () => {
  it('pinta título, autores, saga y estado de cada libro, y el contador', async () => {
    withBooks(books);
    const screen = renderRoute('/gestion/libros');
    const title = await screen.findByRole('link', { name: 'Fundación e Imperio' });
    expect(title).toHaveAttribute('href', `/gestion/libros/${foundation.id}`);

    const [, first, second] = screen.getAllByRole('row');
    expect(first).toHaveTextContent('Isaac Asimov');
    expect(first).toHaveTextContent('Fundación · 2,5');
    expect(first).toHaveTextContent('prestado a Bilbo');
    expect(second).toHaveTextContent('Lazarillo de Tormes');
    expect(second).toHaveTextContent('—');
    expect(second).toHaveTextContent('disponible');
    expect(screen.getByText('2 libros')).toBeInTheDocument();
  });

  it('pasa los search params a la petición de la API', async () => {
    let requested: URL | undefined;
    server.use(
      http.get('/api/books', ({ request }) => {
        requested = new URL(request.url);
        return HttpResponse.json({ books: [], total: 0 });
      }),
    );
    const screen = renderRoute(`/gestion/libros?q=fund&authorId=${authorId}&loaned=false&page=2`);
    await screen.findByRole('heading', { name: '~/libros' });
    const params = requested?.searchParams;
    expect(params?.get('q')).toBe('fund');
    expect(params?.get('authorId')).toBe(authorId);
    expect(params?.get('loaned')).toBe('false');
    expect(params?.get('limit')).toBe('10');
    expect(params?.get('offset')).toBe('10');
  });
});

describe('permisos en el listado', () => {
  it('invitado: ni «+ nuevo libro» ni «editar»', async () => {
    meAs(guestUser);
    withBooks(books);
    const screen = renderRoute('/gestion/libros');
    await screen.findByRole('link', { name: 'Fundación e Imperio' });
    expect(screen.queryByRole('link', { name: '+ nuevo libro' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'editar' })).not.toBeInTheDocument();
  });

  it('adulto: «+ nuevo libro» y «editar» en cada fila', async () => {
    withBooks(books);
    const screen = renderRoute('/gestion/libros');
    await screen.findByRole('link', { name: 'Fundación e Imperio' });
    expect(screen.getByRole('link', { name: '+ nuevo libro' })).toHaveAttribute(
      'href',
      '/gestion/libros/nuevo',
    );
    const edits = screen.getAllByRole('link', { name: 'editar' });
    expect(edits).toHaveLength(2);
    expect(edits[0]).toHaveAttribute('href', `/gestion/libros/${foundation.id}/editar`);
  });
});

describe('estados vacíos', () => {
  it('sin libros ni filtros: «Aún no hay libros.»', async () => {
    const screen = renderRoute('/gestion/libros');
    expect(await screen.findByText('Aún no hay libros.')).toBeInTheDocument();
  });

  it('con filtros y sin resultados: «quitar filtros» deja la URL sin search params', async () => {
    const user = userEvent.setup();
    const screen = renderRoute(`/gestion/libros?q=zzz&authorId=${authorId}&page=2`);
    expect(await screen.findByText('Ningún libro cumple estos filtros.')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'quitar filtros' }));
    await screen.findByText('Aún no hay libros.');
    expect(screen.router.state.location.pathname).toBe('/gestion/libros');
    expect(screen.router.state.location.searchStr).toBe('');
  });
});

const genreId = '50000000-0000-4000-8000-000000000001';
const unknownAuthorId = '10000000-0000-4000-8000-000000000099';

const withCatalog = () =>
  server.use(
    http.get('/api/authors', () =>
      HttpResponse.json({ authors: [{ id: authorId, name: 'Isaac Asimov' }], total: 1 }),
    ),
    http.get('/api/genres', () =>
      HttpResponse.json({ genres: [{ id: genreId, name: 'Ciencia ficción' }], total: 1 }),
    ),
  );

describe('filtros y chips', () => {
  it('chip del género activo; «Quitar género» quita `genreId` y `page`', async () => {
    const user = userEvent.setup();
    withCatalog();
    const screen = renderRoute(`/gestion/libros?genreId=${genreId}&page=2`);
    expect(await screen.findByText('género: Ciencia ficción')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar género' }));
    await screen.findByText('Aún no hay libros.');
    expect(screen.router.state.location.search).toEqual({});
  });

  it('«prestados» pone `loaned=true` y vuelve a la página 1; «todos» lo quita', async () => {
    const user = userEvent.setup();
    const screen = renderRoute('/gestion/libros?page=2');
    await user.click(await screen.findByRole('radio', { name: 'prestados' }));
    expect(await screen.findByText('prestados', { selector: 'span' })).toBeInTheDocument();
    expect(screen.router.state.location.search).toEqual({ loaned: true });
    expect(screen.getByRole('radio', { name: 'prestados' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await user.click(screen.getByRole('radio', { name: 'todos' }));
    await screen.findByText('Aún no hay libros.');
    expect(screen.router.state.location.search).toEqual({});
  });

  it('elegir un autor pone su `authorId`; «cualquiera» lo quita', async () => {
    const user = userEvent.setup();
    withCatalog();
    const screen = renderRoute('/gestion/libros');
    const select = await screen.findByLabelText('autor');
    await user.selectOptions(select, 'Isaac Asimov');
    expect(await screen.findByText('autor: Isaac Asimov')).toBeInTheDocument();
    expect(screen.router.state.location.search).toEqual({ authorId });

    await user.selectOptions(screen.getByLabelText('autor'), 'cualquiera');
    await screen.findByText('Aún no hay libros.');
    expect(screen.router.state.location.search).toEqual({});
  });

  it('un `authorId` que no está en la lista: chip «autor: desconocido»', async () => {
    withCatalog();
    const screen = renderRoute(`/gestion/libros?authorId=${unknownAuthorId}`);
    expect(await screen.findByText('autor: desconocido')).toBeInTheDocument();
    expect(screen.getByLabelText('autor')).toHaveValue(unknownAuthorId);
  });

  it('«filtros (2)» cuenta los del lateral y se despliega', async () => {
    const user = userEvent.setup();
    withCatalog();
    const screen = renderRoute(`/gestion/libros?q=fund&genreId=${genreId}&loaned=false`);
    const toggle = await screen.findByRole('button', { name: 'filtros (2)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
});
