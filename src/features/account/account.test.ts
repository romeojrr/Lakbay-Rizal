import { expect, it, vi } from 'vitest';
import { initialProgress, STORAGE_KEY, useProgress } from '../../store/progress';
import { decodeSave, encodeSave } from '../../store/saveCode';
import { flushCloud, loadAccount, logIn, logOut, useAccount } from './account';
import { readCloud, signIn, writeCloud, type CloudSave } from './supabase';

vi.mock('./supabase', () => ({
  accountConfigured: true,
  accountStorageKey: 'test-account',
  signIn: vi.fn(),
  readCloud: vi.fn(),
  writeCloud: vi.fn(),
  revokeSession: vi.fn().mockResolvedValue(undefined),
}));

it('keeps guest data separate and retains unsynced account changes for retry', async () => {
  const session = {
    user: { id: 'learner' },
    access_token: 'access',
    refresh_token: 'refresh',
    expires_at: Date.now() + 3_600_000,
  };
  vi.mocked(signIn).mockResolvedValue(session);
  let row: CloudSave | undefined = {
    revision: 'original',
    save_code: encodeSave({ ...initialProgress(), xp: 80 }),
  };
  vi.mocked(readCloud).mockImplementation(async () => row);
  vi.mocked(writeCloud).mockImplementation(async (_session, base, save) => {
    if (row?.revision !== base) return false;
    row = save;
    return true;
  });

  useProgress.setState({ ...initialProgress(), xp: 20 });
  await logIn('test@example.test', 'mock-password', true);
  expect(useProgress.getState().xp).toBe(80);

  vi.mocked(writeCloud).mockRejectedValueOnce(new Error('offline'));
  useProgress.setState({ xp: 95 });
  await flushCloud();
  expect(useAccount.getState().sync).toBe('failed');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').state.xp).toBe(20);

  vi.mocked(writeCloud).mockRejectedValueOnce(new Error('still offline'));
  await logOut();
  expect(useProgress.getState().xp).toBe(20);
  await logIn('test@example.test', 'mock-password', false);
  await flushCloud();
  expect(useProgress.getState().xp).toBe(95);
  expect(useAccount.getState().sync).toBe('saved');

  row = { revision: 'another-device', save_code: encodeSave({ ...initialProgress(), xp: 200 }) };
  useProgress.setState({ xp: 100 });
  await flushCloud();
  expect(useAccount.getState().sync).toBe('conflict');
  expect(decodeSave(row.save_code)).toMatchObject({ progress: { xp: 200 } });
  await loadAccount(true);
  expect(useProgress.getState().xp).toBe(200);
  await logOut();
  expect(useProgress.getState().xp).toBe(20);
});
