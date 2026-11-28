const connection = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '') as
  string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() as string | undefined;

export const accountConfigured = Boolean(
  connection?.startsWith('https://') && key?.startsWith('sb_publishable_'),
);
export const accountStorageKey = `lakbay-rizal:account:${connection ?? ''}`;

export interface AccountSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string };
}

export interface CloudSave {
  revision: string;
  save_code: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super('Supabase request failed');
  }
}

async function request<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH',
  body?: object,
  token?: string,
): Promise<T> {
  if (!accountConfigured || !connection || !key) throw new Error('Supabase is not configured');
  const response = await fetch(`${connection}${path}`, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
    headers: {
      apikey: key,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(path.startsWith('/rest/') && body ? { Prefer: 'return=representation' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiError(response.status, payload?.error_code ?? payload?.code);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

type TokenResponse = Omit<AccountSession, 'expires_at'> & { expires_in: number };

function sessionFrom(response: TokenResponse): AccountSession {
  if (!response.access_token || !response.refresh_token || !response.user?.id) {
    throw new Error('Invalid Supabase session');
  }
  return { ...response, expires_at: Date.now() + response.expires_in * 1000 };
}

async function token(grant: string, body: object): Promise<AccountSession> {
  return sessionFrom(
    await request<TokenResponse>(`/auth/v1/token?grant_type=${grant}`, 'POST', body),
  );
}

export const signIn = (email: string, password: string) => token('password', { email, password });
export const refresh = (refresh_token: string) => token('refresh_token', { refresh_token });
export const confirmEmail = (auth_code: string, code_verifier: string) =>
  token('pkce', { auth_code, code_verifier });
export const revokeSession = (session: AccountSession) =>
  request<undefined>('/auth/v1/logout?scope=local', 'POST', undefined, session.access_token);

export async function signUp(
  email: string,
  password: string,
  redirect: string,
  challenge: string,
): Promise<AccountSession | null> {
  const response = await request<Partial<TokenResponse>>(
    `/auth/v1/signup?redirect_to=${encodeURIComponent(redirect)}`,
    'POST',
    { email, password, code_challenge: challenge, code_challenge_method: 's256' },
  );
  return response.access_token ? sessionFrom(response as TokenResponse) : null;
}

const table = '/rest/v1/lakbay_progress?select=revision,save_code';

export async function readCloud(session: AccountSession): Promise<CloudSave | undefined> {
  const rows = await request<CloudSave[]>(
    `${table}&user_id=eq.${encodeURIComponent(session.user.id)}`,
    'GET',
    undefined,
    session.access_token,
  );
  return rows[0];
}

export async function writeCloud(
  session: AccountSession,
  previous: string | null,
  save: CloudSave,
): Promise<boolean> {
  try {
    const rows =
      previous === null
        ? await request<CloudSave[]>(
            table,
            'POST',
            { ...save, user_id: session.user.id },
            session.access_token,
          )
        : await request<CloudSave[]>(
            `${table}&user_id=eq.${encodeURIComponent(session.user.id)}&revision=eq.${encodeURIComponent(previous)}`,
            'PATCH',
            save,
            session.access_token,
          );
    return rows.length === 1;
  } catch (error) {
    if (previous === null && error instanceof ApiError && error.code === '23505') return false;
    throw error;
  }
}
