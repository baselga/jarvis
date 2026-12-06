// «StatusBar» de docs/diseno.md, por ahora solo con el modo («-- LOGIN --»).
// La tarea 7 le añade «solo lectura» y «usuario · rol».
export function StatusBar({ mode }: { mode: string }) {
  return (
    <footer className="border-t px-4 py-2 text-xs text-muted-foreground">
      <strong className="font-bold text-strong">-- {mode.toUpperCase()} --</strong>
    </footer>
  );
}
