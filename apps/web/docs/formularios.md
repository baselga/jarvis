# Formularios

Léela si haces un formulario o cualquier cosa que envíe datos que escribe el usuario a la API, aunque sea un solo campo. La mutación que lo envía y su invalidación están en `datos.md`.

- **react-hook-form + `zodResolver`** para todo lo que se envía a la API, también un solo campo (renombrar en la fila, prestar): un único patrón para validar, enviar y mostrar errores.
- **Mensajes en español:** `src/lib/zod.ts` hace `z.config(z.locales.es())` y es el primer import de `main.tsx` (antes de que se use ningún esquema). Los mensajes propios de `@jarvis/schemas` (p. ej. `readingDateMessages`) se respetan.

## Esquema de formulario

- **Derivado, no escrito a mano:** sale de los esquemas de `@jarvis/schemas` con `.pick`/`.extend` y vive en `features/<tema>/<x>-form.ts` junto con la conversión a la petición (`BookFormSchema` en `features/books/book-form.ts`). Así las reglas (longitudes, formatos) son las de la API.
- **Los campos de texto del formulario son `string`:** el esquema convierte `""` → `null` (o lo omite al crear) y el texto → número donde haga falta (año, orden en la saga).
- **Entrada y salida distintas:** el formulario trabaja con la entrada del esquema y `onSubmit` recibe la salida ya convertida:
  ```ts
  const form = useForm<z.input<typeof BookFormSchema>, unknown, z.output<typeof BookFormSchema>>({
    resolver: zodResolver(BookFormSchema),
    defaultValues,
  });
  ```

## Edición

- **Valores iniciales desde la consulta** (`defaultValues`): es el único caso en que los datos de una consulta se copian a otro estado.
- **El `PATCH` lleva solo los campos cambiados** (`formState.dirtyFields`); un campo vaciado se manda como `null` (contrato de `PATCH` en `docs/api-contrato.md`: ausente no cambia, `null` vacía).

## Envío y errores de la API

- La mutación lleva `meta: { handlesErrors: true }`: sus errores no salen como aviso global, los trata el formulario.
- El envío usa `mutateAsync` y, si falla:
  - `400` / `409` → `form.setError('root.server', { message })`, que se pinta encima del botón de enviar.
  - El `401` → nada: lo sigue llevando al login la vía global (ver `datos.md`).
  - El resto → `toast.error(errorMessage(error))`.
- No se intenta asignar el mensaje a un campo concreto: la API no dice cuál.
- El botón de enviar se deshabilita mientras `formState.isSubmitting`; al terminar bien, aviso y navegación (o cierre del diálogo).

```ts
const onSubmit = form.handleSubmit(async (values) => {
  let book: BookDetail;
  try {
    book = await createBook.mutateAsync(toCreateBookRequest(values));
  } catch (error) {
    if (isApiError(error, 400) || isApiError(error, 409)) {
      form.setError('root.server', { message: error.message });
    } else if (!isApiError(error, 401)) {
      toast.error(errorMessage(error));
    }
    return;
  }
  toast.success('Libro creado');
  await navigate({ to: '/gestion/libros/$bookId', params: { bookId: book.id } });
});
```

## Tests

Las conversiones de `<x>-form.ts` (p. ej. `""` → `null`, saga vacía quita el orden) son lógica pura: buen candidato a test unitario.
