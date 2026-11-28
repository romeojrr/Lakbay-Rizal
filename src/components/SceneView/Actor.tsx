import { useState } from 'react';
import type { Actor as ActorData } from '../../content/schemas';
import type { ActorState } from '../../features/story/stage';
import { SCENE_H, SCENE_W, walkMs } from '../../features/story/stage';
import { asset } from '../../lib/asset';
import { cx } from '../../lib/cx';
import styles from './SceneView.module.css';

interface ActorProps {
  actor: ActorData;
  state: ActorState;
  still: boolean;
}

/**
 * v2.5: one person on the stage (owner, 2026-11-28: livelier). The figure walks to a new x
 * (transform only), facing the way it goes, its walking frames taking turns; once there it
 * takes the step's facing, turns away (seen from behind) or makes a gesture (a pose). Nothing
 * bobs up and down (owner, 2026-11-28). With reduced motion it simply appears in its new place.
 */
/** How long someone takes to come into the scene or leave it. */
export const ACTOR_FADE_MS = 500;

export default function Actor({ actor, state, still }: ActorProps) {
  // A new x starts a walk; its length sets how long the move takes. Adjusting state while
  // rendering (not in an effect) keeps the walk in step with the move.
  const [walk, setWalk] = useState({ x: state.x, ms: 0, walking: false, toRight: true });
  if (walk.x !== state.x) {
    // Someone not in the scene is simply moved (no walk), ready to fade in where they stand.
    const jump = still || state.hidden;
    setWalk({
      x: state.x,
      ms: jump ? 0 : walkMs(state.x - walk.x),
      walking: !jump,
      toRight: state.x > walk.x,
    });
  }
  const w = (actor.size[0] / SCENE_W) * 100;
  const h = (actor.size[1] / SCENE_H) * 100;
  const walking = walk.walking;
  // While walking: face the way of travel, with real steps (even if it will stand turned away).
  const face = walking ? (walk.toRight ? 'right' : 'left') : state.face;
  const flipped = face !== actor.faces;
  const frames = walking && actor.walk ? actor.walk : null;
  const pose = !walking && state.pose ? actor.poses?.[state.pose] : undefined;
  const standing = !walking && state.back && actor.back ? actor.back : (pose ?? actor.sprite);

  return (
    <div
      className={cx(styles.actorTrack, state.hidden && styles.actorGone)}
      style={{
        transform: `translateX(${state.x}%)`,
        // The walk, then coming in or leaving (a fade; at once with reduced motion).
        transitionDuration: `${walk.ms}ms, ${still ? 0 : ACTOR_FADE_MS}ms`,
      }}
      onTransitionEnd={(event) => {
        if (event.propertyName === 'transform') setWalk((value) => ({ ...value, walking: false }));
      }}
      aria-hidden="true"
    >
      <span
        className={styles.actorShadow}
        style={{ left: `${-w * 0.45}%`, width: `${w * 0.9}%`, top: `${actor.y - 1.6}%` }}
      />
      <div
        className={styles.actor}
        style={{ left: `${-w / 2}%`, top: `${actor.y - h}%`, width: `${w}%`, height: `${h}%` }}
      >
        <div className={cx(styles.actorFigure, flipped && styles.flipped)}>
          {frames ? (
            <>
              <img className={`pix ${styles.walkA}`} src={asset(frames[0])} alt="" />
              <img className={`pix ${styles.walkB}`} src={asset(frames[1])} alt="" />
            </>
          ) : (
            <img className="pix" src={asset(standing)} alt="" />
          )}
        </div>
      </div>
    </div>
  );
}
