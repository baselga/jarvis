import { waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { adultUser } from '@/test/fixtures';
import { renderRoute } from '@/test/render';
import { server } from '@/test/server';

// Aquí y no en `src/routes/`: el plugin del router trataría el archivo como una ruta.

const unauthorized = () =>
  HttpResponse.json(
    { statusCode: 401, error: 'Unauthorized', message: 'No autenticado' },
    { status: 401 },
  );

describe('guarda de /gestion', () => {
  it('sin sesión, /gestion/libros lleva a /login con redirect', async () => {
    server.use(http.get('/api/auth/me', unauthorized));
    const { findByRole, getByLabelText, router } = renderRoute('/gestion/libros');
    expect(await findByRole('heading', { name: 'iniciar sesión' })).toBeInTheDocument();
    expect(getByLabelText('email')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toEqual({ redirect: '/gestion/libros' });
  });

  it('con la sesión cargada, un 401 al refrescarla lleva a /login con redirect', async () => {
    const { findByRole, router } = renderRoute('/gestion/libros');
    expect(await findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
    server.use(http.get('/api/auth/me', unauthorized));
    await router.options.context.queryClient.invalidateQueries({ queryKey: ['session'] });
    expect(await findByRole('heading', { name: 'iniciar sesión' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toEqual({ redirect: '/gestion/libros' });
  });

  it('con la API caída, muestra el error de ruta y «reintentar» lo recupera', async () => {
    server.use(
      http.get('/api/auth/me', () => new HttpResponse(null, { status: 503 }), { once: true }),
    );
    const user = userEvent.setup();
    const { findByRole, findByText } = renderRoute('/gestion/libros');
    expect(await findByText('Jarvis no responde, prueba en un momento')).toBeInTheDocument();
    await user.click(await findByRole('button', { name: 'reintentar' }));
    expect(await findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
  });

  it('con sesión, muestra /gestion/libros y quién eres', async () => {
    const { findByRole, getByText, router } = renderRoute('/gestion/libros');
    expect(await findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
    expect(getByText('Luis · adulto')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/gestion/libros');
  });
});

describe('/login', () => {
  it('con sesión, /login?redirect=/gestion/libros lleva al destino', async () => {
    const { findByRole, router } = renderRoute('/login?redirect=/gestion/libros');
    expect(await findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/gestion/libros');
  });
});

describe('formulario de login', () => {
  // Sin sesión al llegar; `/auth/me` cuenta las veces que se pide.
  function withoutSession() {
    const calls = { me: 0 };
    server.use(
      http.get('/api/auth/me', () => {
        calls.me++;
        return unauthorized();
      }),
    );
    return calls;
  }

  async function submit(screen: ReturnType<typeof renderRoute>, password = 'secreta') {
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('email'), ' Luis@Jarvis.local ');
    await user.type(screen.getByLabelText('contraseña'), password);
    await user.click(screen.getByRole('button', { name: 'entrar ⏎' }));
  }

  it('bien, con redirect, lleva a esa ruta', async () => {
    withoutSession();
    let body: unknown;
    server.use(
      http.post('/api/auth/login', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ user: adultUser, token: 't' });
      }),
    );
    const screen = renderRoute('/login?redirect=/estado');
    await submit(screen);
    await waitFor(() => expect(screen.router.state.location.pathname).toBe('/estado'));
    // El esquema normaliza el email como la API.
    expect(body).toEqual({ email: 'luis@jarvis.local', password: 'secreta' });
  });

  it('bien, sin redirect, lleva a /gestion/libros sin volver a pedir la sesión', async () => {
    const calls = withoutSession();
    server.use(
      http.post('/api/auth/login', () => HttpResponse.json({ user: adultUser, token: 't' })),
    );
    const screen = renderRoute('/login');
    await submit(screen);
    expect(await screen.findByRole('heading', { name: '~/libros' })).toBeInTheDocument();
    expect(screen.getByText('Luis · adulto')).toBeInTheDocument();
    expect(screen.router.state.location.pathname).toBe('/gestion/libros');
    expect(calls.me).toBe(1); // solo la de la guarda de `/login`
  });

  it('con un 401, avisa en el formulario, cambia el bocadillo y se queda', async () => {
    withoutSession();
    server.use(
      http.post('/api/auth/login', () =>
        HttpResponse.json(
          { statusCode: 401, error: 'Unauthorized', message: 'Credenciales incorrectas' },
          { status: 401 },
        ),
      ),
    );
    const screen = renderRoute('/login');
    expect(await screen.findByText('¡Hola! ¿Quién eres?')).toBeInTheDocument();
    await submit(screen, 'mala');
    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos');
    expect(screen.getByText('Mmm… no te reconozco. ¿Lo intentas otra vez?')).toBeInTheDocument();
    expect(screen.router.state.location.pathname).toBe('/login');
  });

  it('con un 400, muestra el mensaje de la API sin cambiar el bocadillo', async () => {
    withoutSession();
    server.use(
      http.post('/api/auth/login', () =>
        HttpResponse.json(
          { statusCode: 400, error: 'Bad Request', message: 'Datos no válidos' },
          { status: 400 },
        ),
      ),
    );
    const screen = renderRoute('/login');
    await submit(screen);
    expect(await screen.findByRole('alert')).toHaveTextContent('Datos no válidos');
    expect(screen.getByText('¡Hola! ¿Quién eres?')).toBeInTheDocument();
    expect(screen.router.state.location.pathname).toBe('/login');
  });

  it('con otro error, avisa y se queda', async () => {
    withoutSession();
    server.use(http.post('/api/auth/login', () => new HttpResponse(null, { status: 503 })));
    const screen = renderRoute('/login');
    await submit(screen);
    expect(await screen.findByText('Jarvis no responde, prueba en un momento')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.router.state.location.pathname).toBe('/login');
  });
});

describe('logout', () => {
  // «salir» está en el menú de sesión del `TopNav`.
  async function clickLogout(
    user: ReturnType<typeof userEvent.setup>,
    screen: ReturnType<typeof renderRoute>,
  ) {
    await user.click(await screen.findByRole('button', { name: /Luis/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'salir' }));
  }

  it('«salir» cierra la sesión, lleva a /login y vacía la caché', async () => {
    let loggedIn = true;
    const calls = { me: 0, logout: 0 };
    server.use(
      http.get('/api/auth/me', () => {
        calls.me++;
        return loggedIn ? HttpResponse.json({ user: adultUser }) : unauthorized();
      }),
      http.post('/api/auth/logout', () => {
        calls.logout++;
        loggedIn = false;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    const screen = renderRoute('/gestion/libros');
    await clickLogout(user, screen);
    expect(await screen.findByRole('heading', { name: 'iniciar sesión' })).toBeInTheDocument();
    expect(screen.router.state.location.pathname).toBe('/login');
    expect(calls.logout).toBe(1);

    // Sin la sesión en caché, la guarda vuelve a preguntar a la API (y, tras su `401`, la de `/login`).
    const before = calls.me;
    await screen.router.navigate({ to: '/gestion/libros' });
    expect(calls.me).toBeGreaterThan(before);
    expect(screen.router.state.location.pathname).toBe('/login');
  });

  it('si falla, avisa y se queda', async () => {
    server.use(http.post('/api/auth/logout', () => new HttpResponse(null, { status: 503 })));
    const user = userEvent.setup();
    const screen = renderRoute('/gestion/libros');
    await clickLogout(user, screen);
    expect(await screen.findByText('Jarvis no responde, prueba en un momento')).toBeInTheDocument();
    expect(screen.router.state.location.pathname).toBe('/gestion/libros');
    expect(screen.getByText('Luis · adulto')).toBeInTheDocument();
  });
});
