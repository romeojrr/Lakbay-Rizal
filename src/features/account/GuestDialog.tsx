import { Link } from 'react-router-dom';
import Dialog from '../../components/Dialog/Dialog';
import { t } from '../../i18n/t';
import { accountConfigured } from './supabase';
import styles from './Account.module.css';

export default function GuestDialog({
  open,
  onCancel,
  onContinue,
  showSignIn = false,
}: {
  open: boolean;
  onCancel: () => void;
  onContinue: () => void;
  showSignIn?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={t('account.guestTitle')}
      closeLabel={t('settings.cancel')}
    >
      <p>{t('account.guestWarning')}</p>
      <div className={styles.actions}>
        {showSignIn && accountConfigured && (
          <Link className={styles.secondary} to="/login">
            {t('account.signIn')}
          </Link>
        )}
        <button className={styles.primary} type="button" onClick={onContinue}>
          {t('account.continueGuest')}
        </button>
      </div>
    </Dialog>
  );
}
