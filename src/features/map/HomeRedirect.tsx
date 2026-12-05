import { Navigate } from 'react-router-dom';
import { useRootData } from '../../app/useRootData';
import { getLockedRegions, getNextStop } from '../../content/selectors';
import { selectJourneyCompleted, useProgress } from '../../store/progress';
import { useUi } from '../../store/ui';

/** `/map` opens the map on the last region viewed, else the region of the next stop (FR-2). */
export default function HomeRedirect() {
  const { content, stops } = useRootData();
  const completed = useProgress(selectJourneyCompleted);
  const mode = useProgress((s) => s.mode);
  const lastRegion = useUi((s) => s.lastRegion);
  const lockedRegions = getLockedRegions(stops, { completed }, mode);
  const lastOpenRegion = lastRegion && !lockedRegions.includes(lastRegion) ? lastRegion : null;
  const region =
    lastOpenRegion ??
    getNextStop(stops, { completed })?.region ??
    content.regions[0]?.id ??
    'philippines';
  return <Navigate to={`/region/${region}`} replace />;
}
