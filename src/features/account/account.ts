import { create } from 'zustand';
import { loadTranslations } from '../../content/translations';
import {
  initialProgress,
  pauseGuestStorage,
  useProgress,
  type Progress,
} from '../../store/progress';
import { decodeSave, encodeSave } from '../../store/saveCode';
import { useSaveStatus } from '../../store/saveStatus';
import { useUi } from '../../store/ui';
import {
  accountConfigured,
  accountStorageKey,
  ApiError,
  confirmEmail,
  readCloud,
  refresh,
  revokeSession,
  signIn,
  signUp,
  writeCloud,
  type AccountSession,
  type CloudSave,
} from './supabase';

interface AccountState {
  phase: 'guest' | 'loading' | 'active' | 'unavailable';
  sync: 'idle' | 'pending' | 'saved' | 'failed' | 'conflict';
  email?: string;
  confirmation: boolean;
  guestConfirmed: boolean;
}

export const useAccount = create<AccountState>()(() => ({
  phase: 'guest',
  sync: 'idle',
  confirmation: false,
  guestConfirmed: false,
}));

interface PendingSave extends CloudSave {
  base: string | null;
}

const sessionKey = `${accountStorageKey}:session`;
const confirmationKey = `${accountStorageKey}:confirmation`;
const pendingKey = (id: string) => `${accountStorageKey}:pending:${id}`;
let session: AccountSession | null = null;
let guestProgress: Progress | undefined;
let base: string | null = null;
let pending: PendingSave | undefined;
let lastCode: string | undefined;
let loadGuestCopy = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | undefined;

function read<T>(storage: 'localStorage' | 'sessionStorage', key: string): T | undefined {
  try {
    return JSON.parse(window[storage].getItem(key) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

function store(storage: 'localStorage' | 'sessionStorage', key: string, value: unknown): boolean {
  try {
    if (value === undefined) window[storage].removeItem(key);
    else window[storage].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remember(value: AccountSession | null) {
  session = value;
  store('sessionStorage', sessionKey, value ?? undefined);
}

function progressFrom(code: string): Progress {
  const decoded = decodeSave(code);
  if ('error' in decoded) throw new Error('The account save could not be read');
  return decoded.progress;
}

async function replaceProgress(progress: Progress) {
  if (progress.settings.lang === 'fil') await loadTranslations();
  useUi.setState({
    storyStep: {},
    freeStoryStep: {},
    lastRegion: null,
    timelineYear: null,
    travel: null,
    entering: null,
    tip: null,
    celebrations: [],
    tour: { active: false, step: 0 },
    tourOffered: false,
  });
  useProgress.setState(progress);
}

async function validSession(): Promise<AccountSession> {
  const current = session;
  if (!current) throw new Error('Sign in first');
  if (current.expires_at > Date.now() + 30_000) return current;
  const renewed = await refresh(current.refresh_token);
  remember(renewed);
  return renewed;
}

function journal() {
  return session && store('localStorage', pendingKey(session.user.id), pending);
}

function queue(code: string) {
  lastCode = code;
  pending = { base, revision: crypto.randomUUID(), save_code: code };
  journal();
  if (useAccount.getState().sync === 'conflict') return;
  useAccount.setState({ sync: 'pending' });
  clearTimeout(timer);
  timer = setTimeout(() => void flushCloud(), 600);
}

export function flushCloud(): Promise<void> {
  clearTimeout(timer);
  if (running) return running;
  if (
    !pending ||
    useAccount.getState().phase !== 'active' ||
    useAccount.getState().sync === 'conflict'
  ) {
    return Promise.resolve();
  }
  running = (async () => {
    try {
      while (pending) {
        const save: PendingSave = pending;
        const auth = await validSession();
        const row = { revision: save.revision, save_code: save.save_code };
        const written = await writeCloud(auth, save.base, row);
        if (!written && (await readCloud(auth))?.revision !== save.revision) {
          useAccount.setState({ sync: 'conflict' });
          return;
        }
        base = save.revision;
        pending = pending === save ? undefined : { ...pending, base };
        journal();
      }
      useAccount.setState({ sync: 'saved' });
      useSaveStatus.getState().report(true);
    } catch {
      useAccount.setState({ sync: 'failed' });
    } finally {
      running = undefined;
    }
  })();
  return running;
}

export async function loadAccount(useCloudOnly = false): Promise<void> {
  if (!session) return;
  await running;
  useAccount.setState({ phase: 'loading' });
  try {
    const auth = await validSession();
    const cloud = await readCloud(auth);
    const cached = useCloudOnly
      ? undefined
      : read<PendingSave>('localStorage', pendingKey(auth.user.id));
    // Validate downloaded data before replacing either profile.
    const onlineProgress = cloud ? progressFrom(cloud.save_code) : undefined;
    const localProgress = cached ? progressFrom(cached.save_code) : undefined;
    const currentGuest = guestProgress ?? useProgress.getState();
    const next =
      localProgress ??
      onlineProgress ??
      (loadGuestCopy ? currentGuest : { ...initialProgress(), settings: currentGuest.settings });

    guestProgress = currentGuest;
    pauseGuestStorage(true);
    base = cloud?.revision ?? null;
    pending = cached?.revision === base ? undefined : cached;
    lastCode = encodeSave(next);
    await replaceProgress(next);

    const conflict = Boolean(pending && pending.base !== base);
    journal();
    useAccount.setState({
      phase: 'active',
      email: auth.user.email,
      sync: conflict ? 'conflict' : pending ? 'pending' : cloud ? 'saved' : 'idle',
      confirmation: false,
    });
    loadGuestCopy = false;
    if (!pending && !cloud) queue(lastCode);
    if (pending && !conflict) void flushCloud();
  } catch {
    useAccount.setState({ phase: 'unavailable' });
  }
}

export async function logIn(email: string, password: string, copyGuest: boolean) {
  const auth = await signIn(email, password);
  loadGuestCopy = copyGuest;
  remember(auth);
  await loadAccount();
}

export async function register(
  email: string,
  password: string,
  copyGuest: boolean,
): Promise<boolean> {
  const verifier = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const redirect = new URL(import.meta.env.BASE_URL, window.location.origin);
  redirect.searchParams.set('lakbay-confirm', '1');
  const auth = await signUp(email, password, redirect.href, challenge);
  if (!auth) {
    store('localStorage', confirmationKey, { verifier, copyGuest });
    return false;
  }
  loadGuestCopy = copyGuest;
  remember(auth);
  await loadAccount();
  return true;
}

export async function restoreAccount() {
  if (!accountConfigured) return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('lakbay-confirm')) {
    const code = url.searchParams.get('code');
    for (const name of ['lakbay-confirm', 'code', 'error', 'error_code', 'error_description']) {
      url.searchParams.delete(name);
    }
    window.history.replaceState(window.history.state, '', url);
    const saved = read<{ verifier: string; copyGuest: boolean }>('localStorage', confirmationKey);
    store('localStorage', confirmationKey, undefined);
    useAccount.setState({ phase: 'loading' });
    try {
      if (!code || !saved?.verifier) throw new Error('Confirmation requires sign in');
      remember(await confirmEmail(code, saved.verifier));
      loadGuestCopy = saved.copyGuest;
      await loadAccount();
    } catch {
      useAccount.setState({ phase: 'guest', confirmation: true });
    }
    return;
  }
  const saved = read<AccountSession>('sessionStorage', sessionKey);
  if (saved?.refresh_token && saved.user?.id) {
    remember(saved);
    await loadAccount();
  }
}

export async function logOut() {
  await flushCloud();
  if (pending && !journal()) throw new Error('Could not preserve the unsynced save');
  const closing = session;
  useAccount.setState({ phase: 'loading' });
  remember(null);
  clearTimeout(timer);
  pending = undefined;
  lastCode = undefined;
  base = null;
  loadGuestCopy = false;
  pauseGuestStorage(false);
  if (guestProgress) await replaceProgress(guestProgress);
  guestProgress = undefined;
  useSaveStatus.setState({ state: 'idle' });
  useAccount.setState({ phase: 'guest', sync: 'idle', email: undefined });
  if (closing) void revokeSession(closing).catch(() => undefined);
}

export function authMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'account.connectionError';
  if (error.code === 'email_not_confirmed') return 'account.verifyEmail';
  if (error.status === 429) return 'account.rateLimited';
  return 'account.authError';
}

useProgress.subscribe((progress) => {
  if (useAccount.getState().phase !== 'active') return;
  const code = encodeSave(progress);
  if (code !== lastCode) queue(code);
});

if (typeof window !== 'undefined' && accountConfigured) {
  window.addEventListener('online', () => void flushCloud());
}
