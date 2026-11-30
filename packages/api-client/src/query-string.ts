export type Query = Record<string, string | number | boolean | null | undefined>;

// Omite lo que no tiene valor: `q: ''` llegaría como `q=` y la API daría `400`.
export function toQueryString(query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    params.append(key, String(value));
  }
  const text = params.toString();
  return text === '' ? '' : `?${text}`;
}
