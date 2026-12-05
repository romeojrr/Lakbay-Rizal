import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRootData } from '../../app/useRootData';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import LanguageSwitch from '../../components/LanguageSwitch/LanguageSwitch';
import ModeToggle from '../../components/ModeToggle/ModeToggle';
import { getNextStop } from '../../content/selectors';
import { t } from '../../i18n/t';
import { cssRect, viewportCss } from '../../lib/pageZoom';
import { play } from '../../lib/sound';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { activeJourney, selectJourneyCompleted, useProgress } from '../../store/progress';
import { useUi } from '../../store/ui';
import styles from './Landing.module.css';
import RizalSays from './RizalSays';
import { flyFrames, worldPoint } from './world';
import WorldView from './WorldView';
import GuestDialog from '../account/GuestDialog';
import { useAccount } from '../account/account';
import { accountConfigured } from '../account/supabase';

const FLY_MS = 2600;
const FADE_MS = 300;
const STILL_FADE_MS = 200;
const ZOOM = 10;

/**
 * U9 landing ("/"): the whole world with Rizal's route and a welcome card (Rizal stands inside
 * it). "Begin the journey" flies the camera down to the player's next stop (Calamba on a first
 * visit), then opens that region's map. Esc, a click or Skip lands at once; with reduced motion
 * it is a short fade. "Continue" goes straight to the map for players with saved progress.
 */
export default function LandingPage() {
  const { stops, content, guide } = useRootData();
  const completed = useProgress(selectJourneyCompleted);
  const started = useProgress((s) => {
    const { visited, completed } = activeJourney(s);
    return visited.length > 0 || completed.length > 0;
  });
  const storyStarted = useProgress((s) =>
    Boolean(s.story?.visited.length || s.story?.completed.length),
  );
  const mode = useProgress((s) => s.mode);
  const storyInProgress = useUi((s) => Object.values(s.storyStep).some((step) => step > 0));
  const freeInProgress = useUi((s) => Object.values(s.freeStoryStep).some((step) => step > 0));
  const signedIn = useAccount((s) => s.phase === 'active');
  const setMode = useProgress((s) => s.setMode);
  const sound = useProgress((s) => s.settings.sound);
  const setSettings = useProgress((s) => s.setSettings);
  const navigate = useNavigate();
  const still = useReducedMotion();
  const cameraRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const [phase, setPhase] = useState<'world' | 'flying' | 'landing'>('world');
  const [guestAction, setGuestAction] = useState<(() => void) | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const target = getNextStop(stops, { completed }) ?? stops[0];
  const canContinue = target && (started || (mode === 'story' ? storyInProgress : freeInProgress));

  // Owner, 2026-11-26: every "Begin the journey" starts Rizal's tour on the map.
  const land = useCallback(() => {
    animation.current?.cancel();
    useUi.getState().startTour();
    navigate(target ? `/region/${target.region}` : '/map');
  }, [navigate, target]);

  const fadeThenLand = useCallback(
    (ms: number) => {
      setPhase('landing');
      const fade = rootRef.current?.animate?.([{ opacity: 1 }, { opacity: 0 }], {
        duration: ms,
        fill: 'forwards',
      });
      if (fade) fade.onfinish = land;
      else land();
    },
    [land],
  );

  const begin = () => {
    if (!target) return navigate('/map');
    play('whoosh');
    const camera = cameraRef.current;
    if (still || !camera || typeof camera.animate !== 'function')
      return fadeThenLand(STILL_FADE_MS);
    setPhase('flying');
    const box = cssRect(camera);
    const view = viewportCss();
    const point = worldPoint(target.place.lat, target.place.lon);
    const fly = flyFrames(box, point, view, ZOOM);
    camera.style.transformOrigin = fly.origin;
    animation.current = camera.animate(fly.frames, {
      duration: FLY_MS,
      easing: 'linear', // the frames carry the easing
      fill: 'forwards',
    });
    animation.current.onfinish = () => fadeThenLand(FADE_MS);
  };

  // Skip: Esc, a click anywhere, or the Skip button lands at once.
  useEffect(() => {
    if (phase !== 'flying') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && land();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, land]);

  const enter = (action: () => void) => {
    if (signedIn || useAccount.getState().guestConfirmed) action();
    else setGuestAction(() => action);
  };

  const years = stops.length > 0 ? [stops[0]?.year, stops.at(-1)?.year] : null;
  const regionCount = new Set(stops.map((s) => s.region)).size;

  return (
    <div
      ref={rootRef}
      className={styles.landing}
      onClick={phase === 'flying' ? land : undefined}
      role="presentation"
    >
      <ConfirmDialog
        open={confirmRestart}
        title={t('landing.restartConfirmTitle')}
        message={t('landing.restartConfirm')}
        confirmLabel={t('landing.restartConfirmButton')}
        onCancel={() => setConfirmRestart(false)}
        onConfirm={() => {
          setConfirmRestart(false);
          enter(() => {
            useProgress.getState().restartStory();
            useUi.getState().startTour();
            const first = getNextStop(stops, { completed: [] });
            navigate(first ? `/region/${first.region}` : '/map');
          });
        }}
      />
      <GuestDialog
        open={guestAction !== null}
        onCancel={() => setGuestAction(null)}
        onContinue={() => {
          useAccount.setState({ guestConfirmed: true });
          setGuestAction(null);
          guestAction?.();
        }}
        showSignIn
      />
      <WorldView
        ref={cameraRef}
        stops={stops}
        regions={content.regions}
        leaving={phase !== 'world'}
      />

      {phase === 'world' ? (
        <div className={styles.stage}>
          <section className={styles.card} aria-labelledby="landing-title">
            <span className={styles.corners} aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <div className={styles.text}>
              <h1 id="landing-title" className={styles.heading}>
                <span className={styles.welcome}>{t('landing.welcome')}</span>{' '}
                <span className={styles.title}>{t('app.logo')}</span>
              </h1>
              <p className={styles.divider} aria-hidden="true">
                <span />
              </p>
              <p className={styles.tagline}>{t('landing.tagline')}</p>
              {years ? (
                <dl className={styles.stats}>
                  <div className={styles.stat}>
                    <dt>{t('landing.statYears')}</dt>
                    <dd>
                      {years[0]} – {years[1]}
                    </dd>
                  </div>
                  <div className={styles.stat}>
                    <dt>{t('landing.statStops')}</dt>
                    <dd>{stops.length}</dd>
                  </div>
                  <div className={styles.stat}>
                    <dt>{t('landing.statRegions')}</dt>
                    <dd>{regionCount}</dd>
                  </div>
                </dl>
              ) : (
                <p className={styles.soon}>{t('map.comingSoonTitle')}</p>
              )}
              <div className={styles.actions}>
                {canContinue ? (
                  <button
                    type="button"
                    className={styles.start}
                    onClick={() => enter(() => navigate(`/region/${target.region}`))}
                  >
                    {t('landing.continue', { place: target.place.label, year: target.year })}
                  </button>
                ) : (
                  <button type="button" className={styles.start} onClick={() => enter(begin)}>
                    {t('landing.start')} ▶
                  </button>
                )}
                {(storyStarted || storyInProgress) && (
                  <button
                    type="button"
                    className={styles.restart}
                    onClick={() => setConfirmRestart(true)}
                  >
                    {t('landing.restart')}
                  </button>
                )}
              </div>
              <div className={styles.modeBox}>
                <ModeToggle mode={mode} onChange={setMode} />
              </div>
            </div>
            {/* After the text, so the primary action is the first stop for the keyboard; the
                CSS puts Rizal's window on the left (above, on phones). */}
            <RizalSays guide={guide} />
          </section>
        </div>
      ) : (
        <>
          <div className={styles.burst} aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`${styles.burstCloud} ${styles[`burst${i}`]}`} />
            ))}
          </div>
          {target && (
            <p className={`pixel ${styles.banner}`} role="status">
              {t('landing.heading', { place: target.place.label, year: target.year })}
            </p>
          )}
          <button
            type="button"
            className={styles.skip}
            onClick={(e) => {
              e.stopPropagation();
              land();
            }}
          >
            {t('landing.skip')}
          </button>
        </>
      )}

      <div className={styles.bar}>
        <button
          type="button"
          className={styles.sound}
          aria-pressed={sound}
          onClick={() => setSettings({ sound: !sound, music: !sound })}
        >
          {sound ? '♪' : '✕'} {t('landing.sound')}
        </button>
        <LanguageSwitch />
        {accountConfigured && phase === 'world' && (
          <Link className={styles.sound} to={signedIn ? '/settings#account' : '/login'}>
            {t(signedIn ? 'account.menu' : 'account.signIn')}
          </Link>
        )}
      </div>
    </div>
  );
}
