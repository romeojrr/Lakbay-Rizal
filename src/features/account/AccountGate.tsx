import { useState, type ReactNode } from 'react';
import Panel from '../../components/Panel/Panel';
import { t } from '../../i18n/t';
import { loadAccount, logOut, useAccount } from './account';
import GuestDialog from './GuestDialog';
import styles from './Account.module.css';

export default function AccountGate({ children }: { children: ReactNode }) {
  const phase = useAccount((s) => s.phase);
  const [backupError, setBackupError] = useState(false);
  const [guest, setGuest] = useState(false);
  if (phase === 'guest' || phase === 'active') return children;

  return (
    <main>
      <Panel className={styles.gate}>
        <h1>{t('account.title')}</h1>
        {phase === 'loading' ? (
          <p role="status">{t('account.loading')}</p>
        ) : (
          <>
            <p role="alert">{t('account.loadFailed')}</p>
            {backupError && <p role="alert">{t('account.backupError')}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={() => void loadAccount()}>
                {t('account.retryLoad')}
              </button>
              <button type="button" className={styles.secondary} onClick={() => setGuest(true)}>
                {t('account.continueGuest')}
              </button>
            </div>
          </>
        )}
      </Panel>
      <GuestDialog
        open={guest}
        onCancel={() => setGuest(false)}
        onContinue={() => {
          setGuest(false);
          void logOut()
            .then(() => useAccount.setState({ guestConfirmed: true }))
            .catch(() => setBackupError(true));
        }}
      />
    </main>
  );
}
