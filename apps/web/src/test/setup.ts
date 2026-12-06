import '@testing-library/jest-dom/vitest';
// Mensajes de Zod en español, como en la app (`main.tsx`).
import '@/lib/zod';

import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

import { server } from './server';

// El router hace scroll al navegar y jsdom no lo implementa (avisa en cada test de ruta).
window.scrollTo = () => {};

// MSW resuelve las URL relativas del cliente (`/api/health`) contra el `location` de jsdom,
// así que el `fetch` de Node no las rechaza y no hace falta envolverlo.
// Una petición sin handler rompe el test: así no se cuela una respuesta inventada.
// (En msw 3 la opción se llama `onUnhandledFrame`; la antigua `onUnhandledRequest` ya no existe.)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  // Sin `globals` de Vitest, Testing Library no desmonta solo entre tests.
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
