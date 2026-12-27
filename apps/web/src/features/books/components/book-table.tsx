import type { BookDetail } from '@jarvis/schemas';
import { Link } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Coma decimal, como el resto de la interfaz: «Fundación · 2,5».
const sagaOrderFormat = new Intl.NumberFormat('es-ES');

function Empty() {
  return <span className="text-muted-foreground">—</span>;
}

// Tabla del listado de libros. La columna de acciones, solo con `canWrite` y oculta en el móvil
// (allí se edita desde la ficha, ver docs/diseno.md).
export function BookTable({ books, canWrite }: { books: BookDetail[]; canWrite: boolean }) {
  return (
    <Table className="min-w-190">
      <TableHeader>
        <TableRow>
          <TableHead>título</TableHead>
          <TableHead>autores</TableHead>
          <TableHead>saga</TableHead>
          <TableHead>estado</TableHead>
          {canWrite && (
            <TableHead className="w-px max-md:hidden">
              <span className="sr-only">acciones</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {books.map((book) => (
          <TableRow key={book.id}>
            <TableCell>
              <Link
                to="/gestion/libros/$bookId"
                params={{ bookId: book.id }}
                className="inline-flex min-h-11 items-center text-strong hover:text-primary"
              >
                {book.title}
              </Link>
            </TableCell>
            <TableCell>
              {book.authors.length > 0 ? (
                book.authors.map((author) => author.name).join(', ')
              ) : (
                <Empty />
              )}
            </TableCell>
            <TableCell>
              {book.saga ? (
                <>
                  {book.saga.name}
                  {book.sagaOrder !== null && ` · ${sagaOrderFormat.format(book.sagaOrder)}`}
                </>
              ) : (
                <Empty />
              )}
            </TableCell>
            <TableCell>
              {book.activeLoan ? (
                <span className="text-warning">prestado a {book.activeLoan.borrower}</span>
              ) : (
                <span className="text-muted-foreground">disponible</span>
              )}
            </TableCell>
            {canWrite && (
              <TableCell className="whitespace-nowrap max-md:hidden">
                <Button variant="link" asChild>
                  <Link to="/gestion/libros/$bookId/editar" params={{ bookId: book.id }}>
                    editar
                  </Link>
                </Button>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
