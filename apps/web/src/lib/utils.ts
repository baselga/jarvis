import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Une clases condicionales (`clsx`) y resuelve los choques de Tailwind (`twMerge`): la última gana.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
