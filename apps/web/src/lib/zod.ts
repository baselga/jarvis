import { z } from 'zod';

// Mensajes de validación en español para toda la web.
// `z.config()` cambia la configuración global de la copia de Zod que se importa, y pnpm
// resuelve una sola (la de la web y la de `@jarvis/schemas` son la misma): así también
// los esquemas de `@jarvis/schemas` responden en español.
// Ha de ser el primer import de `main.tsx`: la configuración tiene que estar puesta antes
// de que se cargue cualquier módulo que valide algo.
z.config(z.locales.es());
