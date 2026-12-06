// Lo primero: los mensajes de Zod en español antes de que se cargue ningún esquema (ver el archivo).
import './lib/zod';
import './index.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { createQueryClient } from './lib/query-client';
import { createAppRouter, redirectToLogin } from './router';

// `router` aún no existe aquí, pero sí cuando llegue el primer `401`: la función lo lee entonces.
const queryClient = createQueryClient({ onUnauthorized: () => redirectToLogin(router) });
// El `queryClient` va en el contexto del router: los loaders piden datos a la caché sin importarla.
const router = createAppRouter(queryClient);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
