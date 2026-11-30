import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '../../../test/render';
import { server } from '../../../test/server';

describe('/estado', () => {
  it('muestra la API y la base de datos en pie', async () => {
    const { findByText } = renderRoute('/estado');
    expect(await findByText('api: ok · db: up')).toHaveRole('status');
  });

  it('muestra la base de datos caída cuando /health responde 503', async () => {
    server.use(
      http.get('/api/health', () =>
        HttpResponse.json({ status: 'error', db: 'down' }, { status: 503 }),
      ),
    );
    const { findByText } = renderRoute('/estado');
    expect(await findByText('api: ok · db: down')).toHaveRole('status');
  });

  it('muestra que la API no responde cuando el proxy da 502', async () => {
    server.use(http.get('/api/health', () => new HttpResponse(null, { status: 502 })));
    const { findByText } = renderRoute('/estado');
    expect(await findByText('api: no responde (502)')).toHaveRole('status');
  });
});
