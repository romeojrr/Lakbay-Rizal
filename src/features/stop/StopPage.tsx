import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRootData } from '../../app/useRootData';
import BackLink from '../../components/BackLink/BackLink';
import { liftEnterVeil } from '../../components/MapView/useEnterStop';
import Panel from '../../components/Panel/Panel';
import { getNextStop, isFinalStop, isUnlocked } from '../../content/selectors';
import { t } from '../../i18n/t';
import { selectJourneyCompleted, useProgress } from '../../store/progress';
import styles from './StopPage.module.css';
import StopStory from './StopStory';

function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Panel className={styles.notice}>
      <h1 className={styles.noticeTitle}>{title}</h1>
      {children}
    </Panel>
  );
}

/** /stop/:stopId — checks the stop exists and is open, then plays it (M3). */
export default function StopPage() {
  const { stopId } = useParams();
  const { content, stops } = useRootData();
  const mode = useProgress((s) => s.mode);
  const completed = useProgress(selectJourneyCompleted);
  const stop = stops.find((s) => s.id === stopId);
  // Opened from the map with the Enter zoom: the white veil fades now that the page is here.
  useEffect(() => liftEnterVeil(), []);

  if (!stop) {
    return (
      <Notice title={t('stop.notFoundTitle')}>
        <BackLink fallback="/map" label={t('stop.backToMap')} />
      </Notice>
    );
  }
  if (stop.status === 'outline') {
    return (
      <Notice title={t('stop.comingSoonTitle')}>
        <BackLink fallback={`/region/${stop.region}`} label={t('stop.backToMap')} />
      </Notice>
    );
  }
  if (!isUnlocked(stop, stops, { completed }, mode)) {
    const next = getNextStop(stops, { completed });
    return (
      <Notice title={t('stop.lockedTitle')}>
        <p>{t('map.lockedMessage')}</p>
        {next && (
          <Link to={`/stop/${next.id}`}>{t('stop.goToNext', { place: next.place.label })}</Link>
        )}
      </Notice>
    );
  }
  // key: each stop has its own player.
  return (
    <StopStory
      key={`${mode}:${stop.id}`}
      stop={stop}
      content={content}
      isFinal={isFinalStop(stop, stops)}
    />
  );
}
