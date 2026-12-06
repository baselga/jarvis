import { LoginRequestSchema } from '@jarvis/schemas';
import { describe, expect, it } from 'vitest';

// `src/test/setup.ts` importa `@/lib/zod`, como `main.tsx` en la app.
describe('mensajes de Zod', () => {
  it('salen en español también en los esquemas de @jarvis/schemas (misma copia de Zod)', () => {
    const result = LoginRequestSchema.safeParse({ password: 'secreta' });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['email']);
    expect(result.error?.issues[0]?.message).toBe(
      'Entrada inválida: se esperaba texto, recibido indefinido',
    );
  });
});
