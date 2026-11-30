import { API_CONFIG } from '../config/api';
import { request } from './http';
import { clearSession, getSession, saveSession } from './session';
import type { AuthSession, AuthUser } from './session';

export { clearSession, getSession, saveSession } from './session';
export type { AuthSession, AuthUser } from './session';

const { LOGIN, REGISTER, ME, PASSWORD, FORGOT, RESET } = API_CONFIG.ENDPOINTS.AUTH;

export async function requestResetCode(email: string): Promise<number> {
  const { minutos } = await request<{ minutos: number }>(FORGOT, {
    method: 'POST',
    body: { email },
    auth: false,
    fallbackError: 'No pudimos enviar el código. Intenta de nuevo.',
  });
  return minutos ?? 30;
}

export async function resetPasswordRequest(email: string, codigo: string, password: string): Promise<void> {
  await request(RESET, {
    method: 'POST',
    body: { email, codigo, password_nueva: password },
    auth: false,
    fallbackError: 'No pudimos cambiar la contraseña. Intenta de nuevo.',
  });
}

export interface PasswordRule {
  label: string;
  ok: boolean;
}

export function passwordRules(password: string): PasswordRule[] {
  return [
    { label: 'Al menos 8 caracteres', ok: password.length >= 8 },
    { label: 'Una letra', ok: /[a-zA-Z]/.test(password) },
    { label: 'Un número', ok: /[0-9]/.test(password) },
  ];
}

export function isStrongPassword(password: string): boolean {
  return passwordRules(password).every((rule) => rule.ok);
}

export async function loginRequest(email: string, password: string): Promise<AuthSession> {
  const { token, user } = await request<AuthSession>(LOGIN, {
    method: 'POST',
    body: { email, password },
    auth: false,
    fallbackError: 'No fue posible iniciar sesión',
  });

  const session = { token, user };
  await saveSession(session);
  return session;
}

export async function registerRequest(
  nombreCompleto: string,
  email: string,
  password: string
): Promise<AuthUser> {
  const { user } = await request<{ user: AuthUser }>(REGISTER, {
    method: 'POST',
    body: { nombre_completo: nombreCompleto, email, password, acepta_terminos: true },
    auth: false,
    fallbackError: 'No fue posible completar el registro',
  });
  return user;
}

export async function fetchProfileRequest(token: string): Promise<AuthUser> {
  const { user } = await request<{ user: AuthUser }>(ME, {
    token,
    fallbackError: 'Sesión expirada',
  });
  return user;
}

export async function changePasswordRequest(current: string, next: string): Promise<void> {
  const { token } = await request<{ token: string }>(PASSWORD, {
    method: 'POST',
    body: { password_actual: current, password_nueva: next },
    fallbackError: 'No se pudo cambiar la contraseña. Intenta de nuevo.',
  });
  const session = await getSession();
  if (session) {
    await saveSession({ ...session, token });
  }
}

export async function deleteAccountRequest(password: string): Promise<void> {
  await request<unknown>(ME, {
    method: 'DELETE',
    body: { password },
    fallbackError: 'No se pudo eliminar la cuenta. Intenta de nuevo.',
  });
  await clearSession();
}

export async function updateProfileRequest(nombreCompleto: string, email: string, password?: string): Promise<AuthUser> {
  const { user } = await request<{ user: AuthUser }>(ME, {
    method: 'PUT',
    body: { nombre_completo: nombreCompleto, email, password: password || undefined },
    fallbackError: 'No se pudieron guardar los cambios. Intenta de nuevo.',
  });
  const session = await getSession();
  if (session) {
    await saveSession({ ...session, user: { ...session.user, ...user } });
  }
  return user;
}
