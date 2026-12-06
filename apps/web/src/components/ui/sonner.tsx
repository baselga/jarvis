import { Toaster as Sonner, type ToasterProps } from 'sonner';

// Ver «Avisos» en docs/diseno.md. `unstyled` quita el aspecto de Sonner, pero no su CSS sin
// capa (transiciones, `outline: none`, la fuente del sistema), que gana a las clases de
// Tailwind; de ahí los `!`: sin animar y con el contorno de foco de la capa base. El borde de
// error, con `data-type` (lo pone Sonner): con dos clases de borde no se sabría cuál gana.
const toastClassName =
  'flex w-(--width) items-center gap-3 border border-border bg-surface data-[type=error]:border-destructive px-3.5 py-2.5 font-sans text-foreground transition-none! focus-visible:shadow-none! focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-ring!';

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      className="transition-none!"
      icons={{
        success: <span className="font-bold text-primary">ok</span>,
        error: <span className="font-bold text-destructive">error</span>,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: toastClassName,
          // Sin `shrink-0`, la etiqueta encoge y, con el `overflow-wrap: anywhere` de Sonner,
          // se parte por letras («err/or»). Sin `unstyled` lo pone el propio Sonner.
          icon: 'shrink-0',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
