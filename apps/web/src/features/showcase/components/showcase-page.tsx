import { ApiError } from '@jarvis/api-client';
import { Link } from '@tanstack/react-router';
import { type FormEvent, type ReactNode, useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState, EmptyStateLink } from '@/components/empty-state';
import { FilterChip } from '@/components/filter-chip';
import { LaviSprite } from '@/components/lavi-sprite';
import { PageHeader } from '@/components/layout/page-header';
import { Panel } from '@/components/layout/panel';
import { Sidebar, SidebarLink, SidebarNav } from '@/components/layout/sidebar';
import { StatusBar } from '@/components/layout/status-bar';
import { TopNav } from '@/components/layout/top-nav';
import { Pagination } from '@/components/pagination';
import { RouteError } from '@/components/route-error';
import { SearchBox } from '@/components/search-box';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

// Muestrario (`/muestrario`, solo en desarrollo): cada componente con sus variantes, para
// revisarlos a ojo contra docs/diseno.md. Quien añade un componente añade aquí su sección.
// Los ejemplos no hacen peticiones.
export function ShowcasePage() {
  return (
    <main className="flex flex-col gap-7 px-4 py-4 md:px-7 md:py-5">
      <PageHeader title="~/muestrario" />
      <TokensSection />
      <TypographySection />
      <ButtonsSection />
      <FieldsSection />
      <DialogSection />
      <ConfirmSection />
      <MenuSection />
      <ToastsSection />
      <TableSection />
      <SearchBoxSection />
      <PaginationSection />
      <FilterChipSection />
      <ToggleGroupSection />
      <EmptyStateSection />
      <PanelsSection />
      <PageHeaderSection />
      <TopNavSection />
      <StatusBarSection />
      <SidebarSection />
      <RouteErrorSection />
      <LaviSection />
    </main>
  );
}

function ShowcaseSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="border-b pb-1 text-strong">{title}</h2>
      {children}
    </section>
  );
}

// Clases escritas enteras: Tailwind solo genera las que encuentra literalmente en el código.
const colors = [
  { name: 'background', className: 'bg-background' },
  { name: 'surface', className: 'bg-surface' },
  { name: 'surface-muted', className: 'bg-surface-muted' },
  { name: 'foreground', className: 'bg-foreground' },
  { name: 'strong', className: 'bg-strong' },
  { name: 'muted-foreground', className: 'bg-muted-foreground' },
  { name: 'border', className: 'bg-border' },
  { name: 'primary', className: 'bg-primary' },
  { name: 'primary-foreground', className: 'bg-primary-foreground' },
  { name: 'nav-divider', className: 'bg-nav-divider' },
  { name: 'destructive', className: 'bg-destructive' },
  { name: 'warning', className: 'bg-warning' },
];

function TokensSection() {
  return (
    <ShowcaseSection title="tokens">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {colors.map(({ name, className }) => (
          <li key={name} className="flex flex-col gap-1">
            <span className={`h-12 border ${className}`} />
            <span className="text-xs text-muted-foreground">{name}</span>
          </li>
        ))}
      </ul>
    </ShowcaseSection>
  );
}

function TypographySection() {
  return (
    <ShowcaseSection title="tipografía">
      <div className="flex flex-col gap-3">
        <p className="font-display text-[40px] leading-none text-strong md:text-[44px]">
          título de login y de ficha · 44 px (40)
        </p>
        <p className="font-display text-[32px] leading-none text-strong md:text-[36px]">
          título de página · 36 px (32)
        </p>
        <p className="text-strong">título de diálogo · 14 px, strong</p>
        <p>cuerpo · 14 px / 1.6, foreground</p>
        <p className="font-bold">botón principal, marca, pestaña actual · 14 px, 700</p>
        <p className="font-medium">peso intermedio · 14 px, 500</p>
        <p className="text-xs text-muted-foreground">
          etiquetas, ayudas, cabeceras de tabla y de panel · 12 px
        </p>
        <p className="text-[11px] text-muted-foreground">leyendas · 11 px</p>
        <p className="text-primary">enlace y lo activo · primary</p>
        <p className="text-destructive">error · destructive</p>
        <p className="text-warning">prestado · warning</p>
        <p>glifos · × ▾ ‹ › ⏎ ⎋ ★ ▸ ✓</p>
      </div>
    </ShowcaseSection>
  );
}

function ButtonsSection() {
  return (
    <ShowcaseSection title="botones">
      <div className="flex flex-wrap items-center gap-3">
        <Button>guardar ⏎</Button>
        <Button variant="outline">cancelar</Button>
        <Button variant="create">+ nuevo libro</Button>
        <Button variant="destructive">borrar</Button>
        <Button variant="link">editar</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled>guardando…</Button>
        <Button variant="outline" disabled>
          cancelar
        </Button>
        <Button variant="outline" asChild>
          <Link to="/estado">~/estado (enlace)</Link>
        </Button>
      </div>
    </ShowcaseSection>
  );
}

// Los campos siguen «Errores en formularios» de docs/diseno.md: el mensaje debajo, en 12 px
// `destructive`, y el campo con `aria-invalid` y `aria-describedby`.
function FieldsSection() {
  return (
    <ShowcaseSection title="campos">
      <div className="grid max-w-xl gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor="showcase-title" required>
            título
          </Label>
          <Input id="showcase-title" name="title" required defaultValue="Los desposeídos" />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="showcase-isbn">isbn</Label>
          <Input
            id="showcase-isbn"
            name="isbn"
            defaultValue="84-450-71"
            aria-invalid="true"
            aria-describedby="showcase-isbn-error"
          />
          <p id="showcase-isbn-error" className="text-xs text-destructive">
            ISBN de 10 o 13 caracteres
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="showcase-date">fecha</Label>
          <Input id="showcase-date" name="date" type="date" />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="showcase-notes">notas</Label>
          <Textarea
            id="showcase-notes"
            name="notes"
            rows={3}
            defaultValue="Regalo de cumpleaños."
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="showcase-author">autor</Label>
          <NativeSelect id="showcase-author" name="author" defaultValue="">
            <option value="">cualquiera</option>
            <option value="asimov">Isaac Asimov</option>
            <option value="le-guin">Ursula K. Le Guin</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="showcase-role">rol (con error)</Label>
          <NativeSelect
            id="showcase-role"
            name="role"
            defaultValue=""
            aria-invalid="true"
            aria-describedby="showcase-role-error"
          >
            <option value="">elige un rol</option>
            <option value="adult">adulto</option>
            <option value="guest">invitado</option>
          </NativeSelect>
          <p id="showcase-role-error" className="text-xs text-destructive">
            Elige un rol
          </p>
        </div>
        <div className="flex min-h-11 items-center gap-2">
          <Checkbox id="showcase-active" name="active" defaultChecked />
          <Label htmlFor="showcase-active" className="text-sm text-foreground">
            activo
          </Label>
        </div>
        <div className="flex min-h-11 items-center gap-2">
          <Checkbox id="showcase-disabled" name="disabled" disabled />
          <Label htmlFor="showcase-disabled" className="text-sm text-foreground">
            deshabilitado
          </Label>
        </div>
      </div>
    </ShowcaseSection>
  );
}

// «Diálogos» de docs/diseno.md: el foco empieza en el primer campo; la ×, Esc y «cancelar»
// cierran, y el foco vuelve a «prestar…». Sin descripción: `aria-describedby={undefined}` se lo
// dice a Radix, que si no avisa en la consola.
function DialogSection() {
  const [open, setOpen] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOpen(false);
  }

  return (
    <ShowcaseSection title="diálogo">
      <div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">prestar…</Button>
          </DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle>prestar «Fundación e Imperio»</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <DialogBody>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="showcase-borrower" required>
                    a quién
                  </Label>
                  <Input id="showcase-borrower" name="borrower" required />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="showcase-loan-date">fecha del préstamo</Label>
                  <Input
                    id="showcase-loan-date"
                    name="loanDate"
                    type="date"
                    aria-describedby="showcase-loan-date-help"
                  />
                  <p id="showcase-loan-date-help" className="text-xs text-muted-foreground">
                    Por defecto, hoy.
                  </p>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button type="submit">prestar ⏎</Button>
                <DialogClose asChild>
                  <Button variant="outline">cancelar</Button>
                </DialogClose>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </ShowcaseSection>
  );
}

// «Confirmaciones» de docs/diseno.md. «borrar» espera 1 s para que se vea el estado pendiente.
function ConfirmSection() {
  const [open, setOpen] = useState(false);

  return (
    <ShowcaseSection title="confirmación">
      <div>
        <Button variant="destructive" onClick={() => setOpen(true)}>
          borrar…
        </Button>
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title="¿borrar «Fundación»?"
          onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1000))}
        >
          Se borrarán también sus <strong className="text-strong">2 préstamos</strong> y sus{' '}
          <strong className="text-strong">3 lecturas</strong>. No se puede deshacer.
        </ConfirmDialog>
      </div>
    </ShowcaseSection>
  );
}

// El menú de sesión del canvas, suelto; en la app lo abre el `TopNav`.
function MenuSection() {
  return (
    <ShowcaseSection title="menú">
      <div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              sesión: dani <span aria-hidden="true">▾</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-65">
            <DropdownMenuLabel>
              <span className="block text-sm text-strong">Dani</span>
              dani@casa.local · admin
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>mi cuenta</DropdownMenuItem>
            <DropdownMenuItem>salir</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </ShowcaseSection>
  );
}

function ToastsSection() {
  return (
    <ShowcaseSection title="avisos">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => toast.success('Libro guardado')}>
          aviso de éxito
        </Button>
        <Button
          variant="outline"
          onClick={() => toast.error('No se puede borrar: el autor tiene libros')}
        >
          aviso de error
        </Button>
      </div>
    </ShowcaseSection>
  );
}

const sampleAuthors = ['Isaac Asimov', 'Ursula K. Le Guin', 'Terry Pratchett'];

// Los enlaces de fila apuntan aquí: en el catálogo abren `~/libros` filtrado.
function TableSection() {
  return (
    <ShowcaseSection title="tabla">
      <Table className="min-w-90">
        <TableHeader>
          <TableRow>
            <TableHead>nombre</TableHead>
            <TableHead className="w-0">acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sampleAuthors.map((name) => (
            <TableRow key={name}>
              <TableCell>
                <Link to="/muestrario" className="text-strong">
                  {name}
                </Link>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <div className="flex gap-4">
                  <Button variant="link">renombrar</Button>
                  <Button variant="link">borrar</Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ShowcaseSection>
  );
}

// Sin URL: el `q` vive en un `useState` para ver la espera de 300 ms y «quitar búsqueda».
function SearchBoxSection() {
  const [q, setQ] = useState<string>();

  return (
    <ShowcaseSection title="buscador">
      <SearchBox value={q} onSearch={setQ} placeholder="nombre…" className="max-w-sm" />
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs text-muted-foreground">q = {q === undefined ? '—' : `«${q}»`}</p>
        <Button variant="link" onClick={() => setQ(undefined)}>
          quitar búsqueda
        </Button>
      </div>
    </ShowcaseSection>
  );
}

// Los enlaces añaden `?page=` a la URL del muestrario, sin más efecto.
function PaginationSection() {
  return (
    <ShowcaseSection title="paginación">
      <p className="text-xs text-muted-foreground">1 página</p>
      <Pagination page={1} total={38} />
      <p className="text-xs text-muted-foreground">3 páginas, en la 2</p>
      <Pagination page={2} total={138} />
      <p className="text-xs text-muted-foreground">10 páginas, en la 5</p>
      <Pagination page={5} total={480} />
    </ShowcaseSection>
  );
}

function FilterChipSection() {
  const [chips, setChips] = useState(['búsqueda: fund', 'prestados', 'género: Ciencia ficción']);

  return (
    <ShowcaseSection title="chips de filtro">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">activos:</span>
        {chips.map((chip) => (
          <FilterChip
            key={chip}
            removeLabel={`Quitar ${chip}`}
            onRemove={() => setChips((current) => current.filter((c) => c !== chip))}
          >
            {chip}
          </FilterChip>
        ))}
      </div>
    </ShowcaseSection>
  );
}

function ToggleGroupSection() {
  const [loaned, setLoaned] = useState('all');

  return (
    <ShowcaseSection title="conmutadores">
      <p className="text-xs text-muted-foreground">
        uno elegido siempre (pulsar el elegido no lo quita)
      </p>
      <ToggleGroup
        type="single"
        aria-label="préstamo"
        value={loaned}
        onValueChange={(value) => value !== '' && setLoaned(value)}
      >
        <ToggleGroupItem value="all">todos</ToggleGroupItem>
        <ToggleGroupItem value="loaned">prestados</ToggleGroupItem>
        <ToggleGroupItem value="available">disponibles</ToggleGroupItem>
        <ToggleGroupItem value="disabled" disabled>
          deshabilitado
        </ToggleGroupItem>
      </ToggleGroup>
    </ShowcaseSection>
  );
}

function EmptyStateSection() {
  return (
    <ShowcaseSection title="estado vacío">
      <EmptyState action={<Button variant="create">+ nuevo libro</Button>}>
        Aún no hay libros.
      </EmptyState>
      <EmptyState action={<EmptyStateLink to="/muestrario">quitar filtros</EmptyStateLink>}>
        Ningún libro cumple estos filtros.
      </EmptyState>
    </ShowcaseSection>
  );
}

function PanelsSection() {
  return (
    <ShowcaseSection title="paneles">
      <div className="flex flex-wrap items-start gap-5">
        <Panel title="datos" aside="libros/fundacion" className="flex-[1_1_320px]">
          <p className="p-3">Panel normal: datos de la ficha, mi cuenta.</p>
        </Panel>
        <Panel title="préstamo" aside="prestado" variant="warning" className="flex-[1_1_320px]">
          <div className="flex flex-col gap-2.5 p-3">
            <p>
              Prestado a <strong className="text-strong">Bilbo</strong> desde el 12/11/2026{' '}
              <span className="text-muted-foreground">(hace 14 días)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button>devolver</Button>
              <Button variant="outline">corregir</Button>
            </div>
          </div>
        </Panel>
        <Panel title="editar usuario" variant="active" className="flex-[1_1_320px]">
          <div className="flex flex-col gap-1 p-4">
            <Label htmlFor="showcase-user-name" required>
              nombre
            </Label>
            <Input id="showcase-user-name" name="name" required defaultValue="Ruth" />
          </div>
        </Panel>
      </div>
    </ShowcaseSection>
  );
}

function PageHeaderSection() {
  return (
    <ShowcaseSection title="cabecera de página">
      <PageHeader title="~/libros" actions={<Button variant="create">+ nuevo libro</Button>} />
      <PageHeader
        title="Fundación"
        size="hero"
        context="Isaac Asimov · Fundación, nº 1 · 1951"
        actions={
          <>
            <Button variant="outline">editar</Button>
            <Button variant="outline">borrar</Button>
          </>
        }
      />
    </ShowcaseSection>
  );
}

// Sin logout real: «salir» no hace nada. Ninguna pestaña sale activa (no estamos en `/gestion`).
function TopNavSection() {
  return (
    <ShowcaseSection title="barra de navegación">
      <p className="text-xs text-muted-foreground">admin</p>
      <TopNav user={{ name: 'Dani', role: 'admin' }} onLogout={() => {}} />
      <p className="text-xs text-muted-foreground">invitado</p>
      <TopNav user={{ name: 'Eva', role: 'guest' }} onLogout={() => {}} />
    </ShowcaseSection>
  );
}

// `AuthLayout` no tiene sección: ocupa la pantalla entera y se revisa en `/login`.
function StatusBarSection() {
  return (
    <ShowcaseSection title="barra de estado">
      <StatusBar mode="login" />
      <StatusBar mode="libros" user={{ name: 'Luis', role: 'adult' }} />
      <StatusBar mode="libros" user={{ name: 'Eva', role: 'guest' }} />
    </ShowcaseSection>
  );
}

// «autores» apunta aquí para enseñar el enlace activo; los demás, a rutas que existen.
function SidebarSection() {
  return (
    <ShowcaseSection title="lateral">
      <div className="flex flex-col border md:flex-row">
        <Sidebar label="Páginas" path="~/catálogo · páginas">
          <SidebarNav label="Páginas">
            <SidebarLink to="/muestrario" count={42}>
              autores
            </SidebarLink>
            <SidebarLink to="/gestion/catalogo" count={12}>
              géneros
            </SidebarLink>
            <SidebarLink to="/gestion/lecturas" count={7}>
              sagas
            </SidebarLink>
          </SidebarNav>
        </Sidebar>
        <p className="p-4 text-muted-foreground md:p-5">contenido de la página</p>
      </div>
    </ShowcaseSection>
  );
}

// Con un `503` de ejemplo. «reintentar» aquí solo vuelve a cargar el muestrario.
function RouteErrorSection() {
  return (
    <ShowcaseSection title="error de ruta">
      <RouteError error={new ApiError(503, 'Service Unavailable')} reset={() => {}} />
    </ShowcaseSection>
  );
}

function LaviSection() {
  return (
    <ShowcaseSection title="lavi">
      <LaviSprite bubble="¡Hola! ¿Quién eres?" />
    </ShowcaseSection>
  );
}
