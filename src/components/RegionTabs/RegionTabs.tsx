import { NavLink } from 'react-router-dom';
import type { Region, RegionId } from '../../content/schemas';
import { t } from '../../i18n/t';
import LockIcon from '../LockIcon/LockIcon';
import styles from './RegionTabs.module.css';

interface RegionTabsProps {
  regions: readonly Pick<Region, 'id' | 'label'>[];
  /** Region of the player's next stop; its tab gets a small marker. */
  nextRegion?: RegionId;
  /** Regions that have no unlocked stops in Story mode. */
  lockedRegions?: RegionId[];
}

/** Checks if a region is locked based on the lockedRegions list. */
function isRegionLocked(regionId: RegionId, lockedRegions: RegionId[] | undefined): boolean {
  return (lockedRegions ?? []).includes(regionId);
}

export default function RegionTabs({ regions, nextRegion, lockedRegions }: RegionTabsProps) {
  return (
    <nav aria-label={t('nav.regions')} className={styles.nav} data-guide="region-tabs">
      <ul className={styles.list}>
        {regions.map((region) => {
          const locked = isRegionLocked(region.id, lockedRegions);
          return (
            <li key={region.id}>
              {locked ? (
                <span
                  className={`${styles.tab} ${styles.locked}`}
                  aria-disabled="true"
                  title={t('map.lockedMessage')}
                >
                  {region.label}
                  <LockIcon />
                </span>
              ) : (
                <NavLink
                  to={`/region/${region.id}`}
                  className={({ isActive }) =>
                    isActive ? `${styles.tab} ${styles.active}` : styles.tab
                  }
                  aria-label={
                    region.id === nextRegion
                      ? t('nav.nextHere', { region: region.label })
                      : undefined
                  }
                >
                  {region.label}
                  {region.id === nextRegion && (
                    <span className={styles.marker} aria-hidden="true" />
                  )}
                </NavLink>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
