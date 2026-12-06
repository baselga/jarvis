import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';

import { LoginPage } from '@/features/session/components/login-page';
import { loginDestination } from '@/features/session/login-destination';
import { sessionQuery } from '@/features/session/queries';
import { isApiError } from '@/lib/errors';

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
  // Con sesión no hay nada que hacer aquí: al destino. Sin ella (`401`), el formulario.
  beforeLoad: async ({ context, search }) => {
    try {
      await context.queryClient.ensureQueryData(sessionQuery);
    } catch (error) {
      if (isApiError(error, 401)) return;
      throw error;
    }
    throw redirect({ href: loginDestination(search.redirect) });
  },
  component: LoginPage,
});
