import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Region } from '../../content/schemas';
import type { MapStop, PinGroup, TravelPath } from '../../features/map/mapModel';
import { buildPinGroups, spreadPinGroups } from '../../features/map/mapModel';
import { t } from '../../i18n/t';
import { asset } from '../../lib/asset';
import { cx } from '../../lib/cx';
import { projectToPercent } from '../../lib/projection';
import ClusterPin from '../ClusterPin/ClusterPin';
import Pin from '../Pin/Pin';
import pinStyles from '../Pin/Pin.module.css';
import { useUi } from '../../store/ui';
import TravelSprite, { groupOf } from './TravelSprite';
import WoodFrame from '../WoodFrame/WoodFrame';
import ClusterList from './ClusterList';
import MapOverlays from './MapOverlays';
import MapPath from './MapPath';
import styles from './MapView.module.css';
import { useZoomPan, type PinBounds } from './useZoomPan';

interface MapViewProps {
  region: Region;
  mapStops: readonly MapStop[];
  path: TravelPath;
  timelineStopId: string | undefined;
  /** Sprite drawn beside the current stop. */
  /** Slide in from this side when the timeline switched region (off with reduced motion). */
  slideFrom?: 'left' | 'right';
  /** Shown over the map when there are no stops to show (FR-62). */
  emptyMessage?: { title: string; body: string };
  onLocked: () => void;
}

/** Where the pins are (the map's middle when there are none). */
function pinBounds(groups: PinGroup[]): PinBounds {
  if (groups.length === 0) return { x0: 50, x1: 50, y0: 50, y1: 50 };
  const xs = groups.map((g) => g.point.x);
  const ys = groups.map((g) => g.point.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

function centre(b: PinBounds) {
  return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
}

/** Regions whose pins have dropped in this visit (§5.6 "on first view"). */
const droppedRegions = new Set<string>();

/** Region map: pixel image, travel path, pins and overlays (FR-10 to FR-16). */
export default function MapView({
  region,
  mapStops,
  path,
  timelineStopId,
  slideFrom,
  emptyMessage,
  onLocked,
}: MapViewProps) {
  const timelineYear = useUi((s) => s.timelineYear) ?? 1896; // fallback year

  // First, compute an initial set of groups to find the center/bounds for useZoomPan
  const initialGroups = useMemo(
    () => buildPinGroups(region, mapStops, timelineYear, timelineStopId, 1),
    [region, mapStops, timelineYear, timelineStopId],
  );

  const current = initialGroups.find((g) => g.members.some((m) => m.state === 'current'));
  const pins = pinBounds(initialGroups);

  const {
    viewportRef,
    zoom,
    layerWidth,
    pannable,
    compact,
    canZoomIn,
    canZoomOut,
    zoomIn,
    zoomOut,
    handlers,
  } = useZoomPan(
    region.w / region.h,
    current?.point ?? centre(pins),
    pins,
    region.id !== 'philippines',
  );

  // At the closest zoom, give every stop a pin even if its coordinates overlap.
  const detailed = !canZoomIn;
  const groups = useMemo(() => {
    if (!detailed) return buildPinGroups(region, mapStops, timelineYear, timelineStopId, zoom);
    const w = layerWidth ?? region.w * zoom;
    const h = (w * region.h) / region.w;
    return spreadPinGroups(
      initialGroups,
      { w, h },
      w / zoom >= 400 ? 3 : 2,
      timelineYear,
      timelineStopId,
    );
  }, [detailed, initialGroups, layerWidth, region, mapStops, timelineYear, timelineStopId, zoom]);

  const [openCluster, setOpenCluster] = useState<string | null>(null);
  const closeCluster = useCallback(() => setOpenCluster(null), []);
  const open = groups.find((g) => g.kind === 'cluster' && g.key === openCluster);
  const listId = (group: PinGroup) => `cluster-${group.key}`;
  const route = region.route?.map(([lat, lon]) => projectToPercent(lat, lon, region));
  // §5.6: pins drop in on a region's first view this visit.
  const [dropIn] = useState(() => !droppedRegions.has(region.id));
  useEffect(() => {
    droppedRegions.add(region.id);
  }, [region.id]);
  const travel = useUi((s) => s.travel);
  const arriving = travel ? groupOf(groups, travel.to) : undefined;
  // "Enter <place>": while the map zooms in, the place's own pin and name stand where its
  // group was ("Ateneo" instead of "Manila area"), at the place's own point (owner, 2026-11-26).
  const entering = useUi((s) => s.entering);
  const shownGroups = groups.map((group): PinGroup => {
    const member = entering ? group.members.find((m) => m.stop.id === entering) : undefined;
    if (!member) return group;
    return {
      ...group,
      kind: 'single',
      members: [member],
      lead: member,
      point: member.point,
      dimmed: false,
      highlighted: true,
    };
  });

  return (
    <WoodFrame className={cx(styles.wood, slideFrom && styles[`slide-${slideFrom}`])}>
      <div className={styles.frame}>
        <div
          ref={viewportRef}
          className={cx(styles.viewport, pannable && styles.pannable)}
          {...handlers}
        >
          <div
            className={cx('skeleton', styles.layer, dropIn && pinStyles.dropIn)}
            data-map-layer={region.id}
            style={{
              width: layerWidth === undefined ? '100%' : `${layerWidth}px`,
              aspectRatio: `${region.w} / ${region.h}`,
            }}
          >
            <img
              className={`pix ${styles.image}`}
              src={asset(region.image)}
              alt={t('map.imageAlt', { region: region.label })}
              draggable={false}
            />
            <MapPath path={path} route={route} />
            {detailed && (
              <svg
                className={styles.pinConnectors}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {shownGroups.map(({ key, point, lead }) =>
                  point !== lead.point ? (
                    <line
                      key={key}
                      x1={lead.point.x}
                      y1={lead.point.y}
                      x2={point.x}
                      y2={point.y}
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null,
                )}
              </svg>
            )}
            <TravelSprite region={region.id} groups={groups} />
            {shownGroups.map((group, index) =>
              group.kind === 'single' ? (
                <Pin
                  key={group.key}
                  group={group}
                  compact={!detailed && compact}
                  detailed={detailed}
                  onLocked={onLocked}
                  index={index}
                  arriving={arriving === group}
                />
              ) : (
                <ClusterPin
                  key={group.key}
                  group={group}
                  compact={compact}
                  expanded={openCluster === group.key}
                  controls={listId(group)}
                  onActivate={() => setOpenCluster(openCluster === group.key ? null : group.key)}
                />
              ),
            )}
            {open && (
              <ClusterList
                id={listId(open)}
                group={open}
                onLocked={onLocked}
                onClose={closeCluster}
              />
            )}
          </div>
        </div>
        <MapOverlays
          region={region}
          canZoomIn={canZoomIn}
          canZoomOut={canZoomOut}
          onZoomIn={() => {
            closeCluster();
            zoomIn();
          }}
          onZoomOut={() => {
            closeCluster();
            zoomOut();
          }}
        />
        {emptyMessage && (
          <div className={styles.empty} role="status">
            <h2 className={styles.emptyTitle}>{emptyMessage.title}</h2>
            <p className={styles.emptyBody}>{emptyMessage.body}</p>
          </div>
        )}
      </div>
    </WoodFrame>
  );
}
