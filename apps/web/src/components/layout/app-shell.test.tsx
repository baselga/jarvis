import type { AuthUser } from '@jarvis/schemas';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { adminUser, adultUser, guestUser } from '@/test/fixtures';
import { renderRoute } from '@/test/render';
import { server } from '@/test/server';

// Tests del marco de `/gestion` y de las guardas por rol. Junto al componente de layout y no
// en `src/routes/`: el plugin del router trataría el archivo como una ruta.

const meAs = (user: AuthUser) =>
  server.use(http.get('/api/auth/me', () => HttpResponse.json({ user })));

describe('guardas por rol', () => {
  it('adulto en /gestion/usuarios → /gestion/libros', async () => {
    const { findByRole, router } = renderRoute('/gestion/usuarios');
    expect(await findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/gestion/libros');
  });

  it('invitado en /gestion/cuenta → /gestion/libros', async () => {
    meAs(guestUser);
    const { findByRole, router } = renderRoute('/gestion/cuenta');
    expect(await findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/gestion/libros');
  });

  it('admin entra en /gestion/usuarios', async () => {
    meAs(adminUser);
    const { findByRole, router } = renderRoute('/gestion/usuarios');
    expect(await findByRole('heading', { name: '~/usuarios' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/gestion/usuarios');
  });
});

describe('marco de /gestion', () => {
  it.each([
    { user: adminUser, sees: true },
    { user: adultUser, sees: false },
    { user: guestUser, sees: false },
  ])('pestaña «4:usuarios» con $user.role: $sees', async ({ user, sees }) => {
    meAs(user);
    const { findByRole, getByRole, queryByRole } = renderRoute('/gestion/libros');
    expect(await findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
    expect(getByRole('link', { name: '3:lecturas' })).toBeInTheDocument();
    expect(queryByRole('link', { name: '4:usuarios' }) !== null).toBe(sees);
  });

  it('invitado: menú solo con «salir» y «solo lectura»', async () => {
    meAs(guestUser);
    const user = userEvent.setup();
    const screen = renderRoute('/gestion/libros');
    expect(await screen.findByText('solo lectura')).toBeInTheDocument();
    expect(screen.getByText('Eva · invitado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Eva/ }));
    expect(await screen.findByRole('menuitem', { name: 'salir' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'mi cuenta' })).not.toBeInTheDocument();
  });

  it('adulto: menú con «mi cuenta» y «salir», sin «solo lectura»', async () => {
    const user = userEvent.setup();
    const screen = renderRoute('/gestion/libros');
    expect(await screen.findByText('Luis · adulto')).toBeInTheDocument();
    expect(screen.queryByText('solo lectura')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Luis/ }));
    expect(await screen.findByRole('menuitem', { name: 'mi cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'salir' })).toBeInTheDocument();
  });

  it('«mi cuenta» lleva a /gestion/cuenta', async () => {
    const user = userEvent.setup();
    const screen = renderRoute('/gestion/libros');
    await user.click(await screen.findByRole('button', { name: /Luis/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'mi cuenta' }));
    expect(await screen.findByRole('heading', { name: '~/mi-cuenta' })).toBeInTheDocument();
    expect(screen.getByText('-- MI CUENTA --')).toBeInTheDocument();
  });

  it('en /gestion/libros, «1:libros*» activa y modo LIBROS', async () => {
    const { findByRole, getByRole, getByText } = renderRoute('/gestion/libros');
    expect(await findByRole('link', { name: '1:libros' })).toHaveAttribute('aria-current', 'page');
    expect(getByRole('link', { name: '2:catálogo' })).not.toHaveAttribute('aria-current');
    expect(getByText('-- LIBROS --')).toBeInTheDocument();
  });

  it('en /gestion/catalogo, «2:catálogo*» activa y modo CATÁLOGO', async () => {
    const { findByRole, getByText } = renderRoute('/gestion/catalogo');
    expect(await findByRole('link', { name: '2:catálogo' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(getByText('-- CATÁLOGO --')).toBeInTheDocument();
  });
});
