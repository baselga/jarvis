import { useState } from 'react';

import { AuthLayout } from '@/components/layout/auth-layout';
import { PageHeader } from '@/components/layout/page-header';

import { LoginForm } from './login-form';

export function LoginPage() {
  // Tras unas credenciales malas, Lavi cambia de frase.
  const [rejected, setRejected] = useState(false);

  return (
    <AuthLayout
      bubble={rejected ? 'Mmm… no te reconozco. ¿Lo intentas otra vez?' : '¡Hola! ¿Quién eres?'}
    >
      <PageHeader title="iniciar sesión" size="hero" />
      <LoginForm onRejected={() => setRejected(true)} />
      <p className="text-xs text-muted-foreground">
        ¿Sin cuenta? Pídesela a quien administra Jarvis en casa.
      </p>
    </AuthLayout>
  );
}
