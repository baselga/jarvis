// Error de una respuesta no `ok` de la API. Se reconoce con `instanceof` y se
// decide por `statusCode`, no comparando el texto del mensaje.
export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}
