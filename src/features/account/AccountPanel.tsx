import { useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import { t, type MessageKey } from '../../i18n/t';
import { flushCloud, loadAccount, logOut, useAccount } from './account';
import { accountConfigured } from './supabase';
import styles from './Account.module.css';

export default function AccountPanel() {
  const { phase, sync, email } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey>();
  const [loadCloud, setLoadCloud] = useState(false);

  return (
    <section className={styles.section} id="account" aria-labelledby="account-title">
      <h2 id="account-title">{t('account.title')}</h2>
      {!accountConfigured ? (
        <p>{t('account.guestOffline')}</p>
      ) : phase === 'active' ? (
        <>
          {email && <p>{t('account.signedIn', { email })}</p>}
          <p role="status">{t(`account.sync.${sync}`)}</p>
          {error && (
            <div role="alert" className={styles.error}>
              {t(error)}
            </div>
          )}
          <div className={styles.actions}>
            {sync === 'failed' && (
              <button type="button" className={styles.secondary} onClick={() => void flushCloud()}>
                {t('account.retrySave')}
              </button>
            )}
            {sync === 'conflict' && (
              <button type="button" className={styles.secondary} onClick={() => setLoadCloud(true)}>
                {t('account.loadCloud')}
              </button>
            )}
            <button
              type="button"
              className={styles.secondary}
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setError(undefined);
                void logOut()
                  .catch(() => setError('account.backupError'))
                  .finally(() => setBusy(false));
              }}
            >
              {t('account.signOut')}
            </button>
          </div>
          <ConfirmDialog
            open={loadCloud}
            title={t('account.loadCloud')}
            message={t('account.conflictConfirm')}
            confirmLabel={t('account.loadCloud')}
            cancelLabel={t('account.keepDevice')}
            onConfirm={() => {
              setLoadCloud(false);
              void loadAccount(true);
            }}
            onCancel={() => setLoadCloud(false)}
          />
        </>
      ) : (
        <>
          <p>{t('account.guest')}</p>
          <div className={styles.actions}>
            <Link className={styles.primary} to="/login">
              {t('account.signIn')}
            </Link>
            <Link className={styles.secondary} to="/signup">
              {t('account.newAccount')}
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
