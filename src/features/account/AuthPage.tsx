import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Panel from '../../components/Panel/Panel';
import { t, type MessageKey } from '../../i18n/t';
import { authMessage, logIn, register, useAccount } from './account';
import GuestDialog from './GuestDialog';
import { accountConfigured } from './supabase';
import styles from './Account.module.css';

export default function AuthPage({ creating = false }: { creating?: boolean }) {
  const { phase, confirmation } = useAccount();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey>();
  const [error, setError] = useState<MessageKey>();
  const [guest, setGuest] = useState(false);
  if (phase === 'active') return <Navigate to="/" replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accountConfigured || busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const copyGuest = form.has('copyGuest');
    setBusy(true);
    setMessage(undefined);
    setError(undefined);
    try {
      if (creating) {
        if (!(await register(email, password, copyGuest))) setMessage('account.verifyEmail');
      } else {
        await logIn(email, password, copyGuest);
      }
    } catch (cause) {
      setError(authMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const title = t(creating ? 'account.newAccount' : 'account.signIn');
  return (
    <div className={styles.authPage}>
      <Panel className={styles.authCard}>
        <Link to="/" className={styles.home}>
          {t('app.logo')}
        </Link>
        <h1>{title}</h1>
        {!accountConfigured ? (
          <p>{t('account.guestOffline')}</p>
        ) : (
          <>
            {confirmation && !creating && <p role="status">{t('account.confirmationReturn')}</p>}
            <form className={styles.form} onSubmit={(event) => void submit(event)}>
              <label className={styles.field}>
                {t('account.email')}
                <input name="email" type="email" autoComplete="email" required />
              </label>
              <label className={styles.field}>
                {t('account.password')}
                <input
                  name="password"
                  type="password"
                  autoComplete={creating ? 'new-password' : 'current-password'}
                  required
                />
              </label>
              <label className={styles.copy}>
                <input type="checkbox" name="copyGuest" />
                {t('account.copyGuest')}
              </label>
              {error && (
                <p className={styles.error} role="alert">
                  {t(error)}
                </p>
              )}
              {message && <p role="status">{t(message)}</p>}
              <button className={styles.primary} type="submit" disabled={busy}>
                {t(creating ? 'account.create' : 'account.signIn')}
              </button>
            </form>
          </>
        )}
        <div className={styles.actions}>
          {accountConfigured && !busy && (
            <Link className={styles.secondary} to={creating ? '/login' : '/signup'}>
              {t(creating ? 'account.haveAccount' : 'account.newAccount')}
            </Link>
          )}
          <button
            type="button"
            className={styles.secondary}
            disabled={busy}
            onClick={() => setGuest(true)}
          >
            {t('account.continueGuest')}
          </button>
        </div>
      </Panel>
      <GuestDialog
        open={guest}
        onCancel={() => setGuest(false)}
        onContinue={() => {
          useAccount.setState({ guestConfirmed: true });
          navigate('/');
        }}
      />
    </div>
  );
}
