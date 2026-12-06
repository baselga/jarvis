import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { api } from '@/lib/api';

// `handles401`: el `401` de la primera carga lo resuelve la guarda de `/gestion`, no la vía global.
export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: api.auth.me,
  meta: { handles401: true },
});

// Solo bajo `/gestion`, donde la guarda ya ha cargado la sesión.
export function useSession() {
  return useSuspenseQuery(sessionQuery).data.user;
}

// El `401` del login son credenciales malas, no una sesión caducada, y sus errores los pinta
// el formulario. Al entrar, la sesión queda en caché: la guarda de `/gestion` no vuelve a pedirla.
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.auth.login,
    meta: { handles401: true, handlesErrors: true },
    onSuccess: ({ user }) => queryClient.setQueryData(sessionQuery.queryKey, { user }),
  });
}

// Vaciar la caché antes de navegar: con la sesión aún en ella, `/login` devolvería a `/gestion`.
// Si el `POST` falla, aviso global y te quedas: la cookie seguiría viva.
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: api.auth.logout,
    onSuccess: () => {
      queryClient.clear();
      return navigate({ to: '/login' });
    },
  });
}
