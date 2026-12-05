import { forwardRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MATERIALS } from '../../content/constants';
import type { Item, PlayableStop } from '../../content/schemas';
import { t } from '../../i18n/t';
import { asset } from '../../lib/asset';
import { cx } from '../../lib/cx';
import { useProgress } from '../../store/progress';
import Panel from '../Panel/Panel';
import styles from './RewardCard.module.css';
import { play } from '../../lib/sound';

interface RewardCardProps {
  stop: PlayableStop;
  item: Item | undefined;
  /** False when the stop was completed before: rewards are given once (GD-4). */
  fresh: boolean;
  /** §3.8: this attempt's stamp grade. */
  grade?: 'gold' | 'silver';
  /** Questions answered right on the first try, out of all. */
  score?: { firstTry: number; total: number };
}

/**
 * Stamp + item + materials, with Open passport and Back to map (FR-43). Owner, 2026-11-28: a
 * larger card in the middle of the quiz stage: the stamp, then what was earned, side by side.
 */
const RewardCard = forwardRef<HTMLHeadingElement, RewardCardProps>(function RewardCard(
  { stop, item, fresh, grade, score },
  ref,
) {
  const practice = useProgress((s) => s.mode === 'free');
  // §3.11: the stamp lands with a thud (once, when it is new).
  useEffect(() => {
    if (fresh) play('stamp');
  }, [fresh]);
  if (practice) {
    return (
      <Panel className={styles.card} aria-labelledby="reward-title">
        <div className={styles.text}>
          <h2 ref={ref} id="reward-title" className={styles.title} tabIndex={-1}>
            {t('reward.title')}
          </h2>
          <p className={styles.line}>{t('reward.practice')}</p>
        </div>
        <div className={styles.actions}>
          <Link className={styles.primary} to={`/region/${stop.region}`}>
            {t('reward.backToMap')}
          </Link>
        </div>
      </Panel>
    );
  }
  const stamp = t('reward.stamp', { place: stop.place.label });
  const materials = MATERIALS.flatMap((m) => {
    const amount = stop.rewards.materials?.[m];
    return amount ? [`+${amount} ${t(`materials.${m}`)}`] : [];
  });

  return (
    <Panel className={styles.card} aria-labelledby="reward-title">
      <div className={styles.top}>
        <div className={styles.stamp} style={{ borderColor: `var(--theme-${stop.theme})` }}>
          <img className="pix" src={asset(stop.rewards.stamp.icon)} alt="" width={78} height={78} />
        </div>
        <div className={styles.heading}>
          <h2 ref={ref} id="reward-title" className={styles.title} tabIndex={-1}>
            {t('reward.title')}
          </h2>
          <p className={styles.line}>
            {item
              ? t('reward.andItem', { stamp, item: item.name })
              : t('reward.onlyStamp', { stamp })}
          </p>
          <div className={styles.badges}>
            {grade && (
              <p className={grade === 'gold' ? styles.gold : styles.silver}>
                {grade === 'gold' ? t('quiz.gold') : t('quiz.silver')}
              </p>
            )}
            {score && (
              <p className={styles.score}>
                {t('reward.firstTry', { n: score.firstTry, total: score.total })}
              </p>
            )}
          </div>
        </div>
      </div>

      <ul className={styles.earned}>
        <li className={styles.tile}>
          <img className="pix" src={asset(stop.rewards.stamp.icon)} alt="" width={40} height={40} />
          <span className={styles.tileLabel}>{t('reward.stampLabel')}</span>
          <span className={styles.tileName}>{stamp}</span>
        </li>
        {item && (
          <li className={styles.tile}>
            <img className="pix" src={asset(item.icon)} alt="" width={40} height={40} />
            <span className={styles.tileLabel}>{t('reward.itemLabel')}</span>
            <span className={styles.tileName}>{item.name}</span>
          </li>
        )}
        {materials.length > 0 && (
          <li className={cx(styles.tile, styles.tileText)}>
            <span className={styles.tileLabel}>{t('reward.materials')}</span>
            <span className={styles.tileName}>{materials.join(' · ')}</span>
          </li>
        )}
      </ul>
      {!fresh && <p className={styles.already}>{t('reward.already')}</p>}

      <div className={styles.actions}>
        <Link className={styles.secondary} to={`/region/${stop.region}`}>
          {t('reward.backToMap')}
        </Link>
        <Link className={styles.primary} to="/passport">
          {t('reward.openPassport')}
        </Link>
      </div>
    </Panel>
  );
});

export default RewardCard;
