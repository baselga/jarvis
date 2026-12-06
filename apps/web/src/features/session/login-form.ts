import { LoginRequestSchema } from '@jarvis/schemas';

// El de la API tal cual: su `EmailSchema` ya recorta y pasa a minúsculas.
export const LoginFormSchema = LoginRequestSchema;
