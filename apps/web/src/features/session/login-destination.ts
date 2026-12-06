const DEFAULT_DESTINATION = '/gestion/libros';

// A dónde ir tras el login. Solo se acepta un `redirect` del mismo origen (evita una
// redirección abierta: `//otro.com` o `/\otro.com` apuntan fuera) y nunca `/login`,
// que con sesión redirigiría a sí mismo sin fin.
export function loginDestination(redirect: string | undefined): string {
  if (redirect === undefined) return DEFAULT_DESTINATION;
  try {
    const url = new URL(redirect, location.origin);
    if (url.origin !== location.origin || url.pathname === '/login') return DEFAULT_DESTINATION;
    return url.pathname + url.search + url.hash;
  } catch {
    return DEFAULT_DESTINATION;
  }
}
