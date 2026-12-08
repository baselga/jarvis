import { type MouseEvent, type ReactNode, useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// «Confirmaciones» de docs/diseno.md, solo para borrar. El foco empieza en «cancelar ⎋»: Radix lo
// pone al abrir en `AlertDialogCancel`, así que un Intro sin pensar no borra nada.
// «borrar» no cierra solo: espera a `onConfirm` con los botones deshabilitados y cierra al
// terminar, bien o mal (el error ya lo avisa la vía global de mutaciones).
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel = 'borrar',
  pendingLabel = 'borrando…',
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  onConfirm: () => Promise<unknown>;
}) {
  const [pending, setPending] = useState(false);

  async function handleConfirm(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    setPending(true);
    try {
      await onConfirm();
    } catch {
      // El aviso lo da la vía global de mutaciones; aquí solo hay que cerrar.
    } finally {
      setPending(false);
      onOpenChange(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogBody>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogBody>
        <AlertDialogFooter>
          <AlertDialogAction disabled={pending} onClick={(event) => void handleConfirm(event)}>
            {pending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
          <AlertDialogCancel disabled={pending}>cancelar ⎋</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
