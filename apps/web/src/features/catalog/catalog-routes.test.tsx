import type { AuthUser } from '@jarvis/schemas';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { guestUser } from '@/test/fixtures';
import { renderRoute } from '@/test/render';
import { server } from '@/test/server';

const meAs = (user: AuthUser) =>
  server.use(http.get('/api/auth/me', () => HttpResponse.json({ user })));

const authors = [
  { id: '10000000-0000-4000-8000-000000000001', name: 'Ursula K. Le Guin' },
  { id: '10000000-0000-4000-8000-000000000002', name: 'Isaac Asimov' },
];

beforeEach(() => {
  server.use(http.get('/api/authors', () => HttpResponse.json({ authors, total: authors.length })));
});

describe('permisos en el catálogo', () => {
  it('invitado: ve los nombres, sin crear, «renombrar» ni «borrar»', async () => {
    meAs(guestUser);
    const screen = renderRoute('/gestion/catalogo/autores');
    expect(await screen.findByRole('link', { name: 'Ursula K. Le Guin' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Isaac Asimov' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'nuevo autor' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'renombrar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'borrar' })).not.toBeInTheDocument();
  });

  it('adulto: ve el campo de crear, «renombrar» y «borrar»', async () => {
    const screen = renderRoute('/gestion/catalogo/autores');
    expect(await screen.findByRole('link', { name: 'Ursula K. Le Guin' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'nuevo autor' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'renombrar' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'borrar' })).toHaveLength(2);
  });
});

describe('rutas del catálogo', () => {
  it.each([
    { path: '/gestion/catalogo/autores', title: '~/catálogo/autores' },
    { path: '/gestion/catalogo/generos', title: '~/catálogo/géneros' },
    { path: '/gestion/catalogo/sagas', title: '~/catálogo/sagas' },
  ])('$path pinta su pantalla', async ({ path, title }) => {
    const { findByRole } = renderRoute(path);
    expect(await findByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('/gestion/catalogo lleva a /gestion/catalogo/autores', async () => {
    const { findByRole, router } = renderRoute('/gestion/catalogo');
    expect(await findByRole('heading', { name: '~/catálogo/autores' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/gestion/catalogo/autores');
  });
});

describe('renombrar en la fila', () => {
  it('al cerrar con Esc, el foco vuelve a «renombrar» de esa fila', async () => {
    const user = userEvent.setup();
    const screen = renderRoute('/gestion/catalogo/autores');
    await screen.findByRole('link', { name: 'Isaac Asimov' });
    await user.click(screen.getAllByRole('button', { name: 'renombrar' })[1]!);
    expect(screen.getByRole('textbox', { name: 'renombrar' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('textbox', { name: 'renombrar' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'renombrar' })[1]).toHaveFocus();
  });
});
