import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { ApiError, createApiClient } from './index.js';

let fetchMock: Mock<typeof fetch>;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// URL e init de la última llamada a `fetch`.
function lastCall() {
  const [url, init] = fetchMock.mock.lastCall ?? [];
  return { url, init: init ?? {}, headers: (init?.headers ?? {}) as Record<string, string> };
}

const healthy = { status: 'ok', db: 'up' } as const;

describe('createApiClient', () => {
  it('construye la URL con baseUrl + ruta', async () => {
    fetchMock.mockResolvedValue(json(healthy));
    await createApiClient({ baseUrl: '/api' }).health.get();
    expect(lastCall().url).toBe('/api/health');
  });

  it('quita la barra final de baseUrl', async () => {
    fetchMock.mockResolvedValue(json(healthy));
    await createApiClient({ baseUrl: 'http://api:3000/' }).health.get();
    expect(lastCall().url).toBe('http://api:3000/health');
  });

  it('sin token manda la cookie y no Authorization', async () => {
    fetchMock.mockResolvedValue(json(healthy));
    await createApiClient({ baseUrl: '/api' }).health.get();
    const { init, headers } = lastCall();
    expect(init.credentials).toBe('include');
    expect(headers).not.toHaveProperty('Authorization');
  });

  it('con token manda Authorization: Bearer', async () => {
    fetchMock.mockResolvedValue(json(healthy));
    await createApiClient({ baseUrl: 'http://api:3000', token: 'abc' }).health.get();
    const { init, headers } = lastCall();
    expect(headers.Authorization).toBe('Bearer abc');
    expect(init.credentials).toBeUndefined();
  });

  it('sin cuerpo no manda body ni Content-Type', async () => {
    fetchMock.mockResolvedValue(json(healthy));
    await createApiClient({ baseUrl: '/api' }).health.get();
    const { init, headers } = lastCall();
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(headers).not.toHaveProperty('Content-Type');
  });

  it('con 200 devuelve el cuerpo JSON', async () => {
    fetchMock.mockResolvedValue(json(healthy));
    await expect(createApiClient({ baseUrl: '/api' }).health.get()).resolves.toEqual(healthy);
  });

  it('un error con ErrorResponse da ApiError con el código y el mensaje de la API', async () => {
    fetchMock.mockResolvedValue(
      json({ statusCode: 409, error: 'Conflict', message: 'Ya existe' }, 409),
    );
    const error = await createApiClient({ baseUrl: '/api' })
      .health.get()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: 'ApiError', statusCode: 409, message: 'Ya existe' });
  });

  it('un error sin JSON da ApiError con mensaje genérico', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502 }));
    const error = await createApiClient({ baseUrl: '/api' })
      .health.get()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ statusCode: 502, message: 'La API respondió 502' });
  });

  it('/health con 503 y { status, db } da ApiError 503 con mensaje genérico', async () => {
    fetchMock.mockResolvedValue(json({ status: 'error', db: 'down' }, 503));
    const error = await createApiClient({ baseUrl: '/api' })
      .health.get()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ statusCode: 503, message: 'La API respondió 503' });
  });

  it('un fallo de red propaga el mismo TypeError', async () => {
    const networkError = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValue(networkError);
    await expect(createApiClient({ baseUrl: '/api' }).health.get()).rejects.toBe(networkError);
  });

  it('las funciones se pueden usar sueltas (sin this)', async () => {
    fetchMock.mockResolvedValue(json(healthy));
    const { get } = createApiClient({ baseUrl: '/api' }).health;
    await expect(get()).resolves.toEqual(healthy);
  });
});

const user = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Ana',
  email: 'ana@jarvis.local',
  role: 'adult',
} as const;

describe('auth', () => {
  const api = createApiClient({ baseUrl: '/api' });

  it('con cuerpo manda JSON y Content-Type: application/json', async () => {
    fetchMock.mockResolvedValue(json({ user, token: 't' }));
    const body = { email: 'ana@jarvis.local', password: 'secreta' };
    await api.auth.login(body);
    const { init, headers } = lastCall();
    expect(init.body).toBe(JSON.stringify(body));
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('logout no manda cuerpo ni Content-Type', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await api.auth.logout();
    const { init, headers } = lastCall();
    expect(init.body).toBeUndefined();
    expect(headers).not.toHaveProperty('Content-Type');
  });

  it('me() con 200 devuelve el cuerpo tal cual', async () => {
    fetchMock.mockResolvedValue(json({ user }));
    await expect(api.auth.me()).resolves.toEqual({ user });
  });

  it('con 204 devuelve undefined sin leer JSON', async () => {
    const jsonSpy = vi.spyOn(Response.prototype, 'json');
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 204 })));
    await expect(api.auth.logout()).resolves.toBeUndefined();
    await expect(
      api.auth.changePassword({ currentPassword: 'vieja', newPassword: 'nueva-secreta' }),
    ).resolves.toBeUndefined();
    expect(jsonSpy).not.toHaveBeenCalled();
    jsonSpy.mockRestore();
  });

  it.each([
    [
      'login',
      () => api.auth.login({ email: 'ana@jarvis.local', password: 'x' }),
      'POST',
      '/auth/login',
    ],
    ['me', () => api.auth.me(), 'GET', '/auth/me'],
    ['logout', () => api.auth.logout(), 'POST', '/auth/logout'],
    [
      'changePassword',
      () => api.auth.changePassword({ currentPassword: 'x', newPassword: 'nueva-secreta' }),
      'PUT',
      '/auth/password',
    ],
    ['updateMe', () => api.auth.updateMe({ name: 'Ana' }), 'PATCH', '/auth/me'],
  ] as const)('%s llama a %s %s', async (_name, call, method, path) => {
    fetchMock.mockResolvedValue(json({ user }));
    await call();
    expect(lastCall()).toMatchObject({ url: `/api${path}`, init: { method } });
  });

  it('me() suelta funciona (sin this)', async () => {
    fetchMock.mockResolvedValue(json({ user }));
    const { me } = api.auth;
    await expect(me()).resolves.toEqual({ user });
  });
});

describe('catálogo (authors, genres, sagas)', () => {
  const api = createApiClient({ baseUrl: '/api' });
  const id = '00000000-0000-4000-8000-000000000002';
  const query = { limit: 12, offset: 0, q: 'asim' };

  // Las 12 funciones: los tres recursos son iguales salvo la ruta.
  const cases = (['authors', 'genres', 'sagas'] as const).flatMap(
    (kind) =>
      [
        [`${kind}.list`, () => api[kind].list(query), 'GET', `/${kind}?limit=12&offset=0&q=asim`],
        [`${kind}.create`, () => api[kind].create({ name: 'X' }), 'POST', `/${kind}`],
        [`${kind}.update`, () => api[kind].update(id, { name: 'X' }), 'PATCH', `/${kind}/${id}`],
        [`${kind}.delete`, () => api[kind].delete(id), 'DELETE', `/${kind}/${id}`],
      ] as const,
  );

  it.each(cases)('%s llama a %s %s', async (_name, call, method, path) => {
    fetchMock.mockResolvedValue(json({}));
    await call();
    expect(lastCall()).toMatchObject({ url: `/api${path}`, init: { method } });
  });

  it('codifica el id en la ruta', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await api.authors.delete('a/b?c');
    expect(lastCall().url).toBe('/api/authors/a%2Fb%3Fc');
  });
});
