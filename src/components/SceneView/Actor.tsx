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
  /** Speaking now: a small talking bob. */
  talking: boolean;
  still: boolean;
}

/**
 * v2.5: one person on the stage. The figure walks to a new x (transform only; its walking frames
 * take turns while it moves), turns to face left or right, or turns away (seen from behind).
 * With reduced motion it simply appears in its new place.
 */
export default function Actor({ actor, state, talking, still }: ActorProps) {
  // A new x starts a walk; its length sets how long the move takes. Adjusting state while
  // rendering (not in an effect) keeps the walk in step with the move.
  const [walk, setWalk] = useState({ x: state.x, ms: 0, walking: false });
  if (walk.x !== state.x) {
    setWalk({ x: state.x, ms: still ? 0 : walkMs(state.x - walk.x), walking: !still });
  }
  const w = (actor.size[0] / SCENE_W) * 100;
  const h = (actor.size[1] / SCENE_H) * 100;
  const flipped = state.face !== actor.faces;
  const frames = walk.walking && actor.walk && !state.back ? actor.walk : null;

  return (
    <div
      className={styles.actorTrack}
      style={{ transform: `translateX(${state.x}%)`, transitionDuration: `${walk.ms}ms` }}
      onTransitionEnd={() => setWalk((value) => ({ ...value, walking: false }))}
      aria-hidden="true"
    >
      <span
        className={styles.actorShadow}
        style={{ left: `${-w * 0.45}%`, width: `${w * 0.9}%`, top: `${actor.y - 1.6}%` }}
      />
      <div
        className={cx(
          styles.actor,
          walk.walking && styles.walking,
          talking && !walk.walking && styles.talking,
        )}
        style={{ left: `${-w / 2}%`, top: `${actor.y - h}%`, width: `${w}%`, height: `${h}%` }}
      >
        <div className={cx(styles.actorFigure, flipped && styles.flipped)}>
          {frames ? (
            <>
              <img className={`pix ${styles.walkA}`} src={asset(frames[0])} alt="" />
              <img className={`pix ${styles.walkB}`} src={asset(frames[1])} alt="" />
            </>
          ) : (
            <img
              className="pix"
              src={asset(state.back && actor.back ? actor.back : actor.sprite)}
              alt=""
            />
          )}
        </div>
      </div>
    </div>
  );
}
