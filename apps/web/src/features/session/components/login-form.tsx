import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorMessage, isApiError } from '@/lib/errors';

import { loginDestination } from '../login-destination';
import { LoginFormSchema } from '../login-form';
import { useLogin } from '../queries';

// `onRejected`: credenciales malas (`401`), para que la página cambie el bocadillo de Lavi.
export function LoginForm({ onRejected }: { onRejected: () => void }) {
  const login = useLogin();
  const navigate = useNavigate();
  const search = useSearch({ from: '/login' });
  const form = useForm<z.input<typeof LoginFormSchema>, unknown, z.output<typeof LoginFormSchema>>({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values);
    } catch (error) {
      // El mensaje del `401` es de la web: siempre significa lo mismo.
      if (isApiError(error, 401)) {
        form.setError('root.server', { message: 'Email o contraseña incorrectos' });
        onRejected();
      } else if (isApiError(error, 400)) {
        form.setError('root.server', { message: error.message });
      } else {
        toast.error(errorMessage(error));
      }
      return;
    }
    await navigate({ href: loginDestination(search.redirect) });
  });

  // Borde y fondo del `Panel` `active`, sin su cabecera: el título ya es el `h1` de la página.
  // `noValidate`: los errores de los campos los da el esquema, en español y con nuestro estilo.
  // `void`: `handleSubmit` devuelve una promesa que ya no rechaza (los errores se tratan arriba).
  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-col gap-4 border border-primary bg-surface p-4"
    >
      <div className="flex flex-col gap-1">
        <Label htmlFor="login-email">email</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="username"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
          {...form.register('email')}
        />
        {errors.email && (
          <p id="login-email-error" className="text-xs text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="login-password">contraseña</Label>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? 'login-password-error' : undefined}
          {...form.register('password')}
        />
        {errors.password && (
          <p id="login-password-error" className="text-xs text-destructive">
            {errors.password.message}
          </p>
        )}
      </div>
      {errors.root?.server && (
        <p role="alert" className="border border-destructive px-3 py-2 text-destructive">
          {errors.root.server.message}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? 'entrando…' : 'entrar ⏎'}
      </Button>
    </form>
  );
}
