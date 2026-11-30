import type {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  MeResponse,
  UpdateMeRequest,
} from '@jarvis/schemas';

import type { ApiRequest } from '../request.js';

export function authApi(request: ApiRequest) {
  return {
    login: (body: LoginRequest) => request<LoginResponse>('POST', '/auth/login', { body }),
    me: () => request<MeResponse>('GET', '/auth/me'),
    logout: () => request<void>('POST', '/auth/logout'),
    changePassword: (body: ChangePasswordRequest) =>
      request<void>('PUT', '/auth/password', { body }),
    updateMe: (body: UpdateMeRequest) => request<MeResponse>('PATCH', '/auth/me', { body }),
  };
}
