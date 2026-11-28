import { cx } from '../../lib/cx';
import styles from './StoryPanel.module.css';

interface SpeechBubbleProps {
  /** The point just above the speaker's head, in % of the scene. */
  at: { x: number; y: number };
  /** Where the bubble's bottom edge sits (% of the scene from the top): above every head. */
  bottom: number;
  text: string;
  /** How many characters the typewriter has shown. */
  shown: number;
  /** Wait while the speaker walks over before the bubble pops up. */
  delayMs: number;
  still: boolean;
}

/**
 * v2.5 (owner, 2026-11-28, option B): the spoken line in a comic-style bubble, typed out like
 * the dialogue box. It floats above everyone on the stage, so it never covers a face, and a
 * long tail reaches down to the speaker's head. On the scene's right half it opens to the left,
 * so it stays in the picture. Screen readers get the line from the dialogue box (it stays there,
 * visually hidden), so the bubble is hidden from them.
 */
export default function SpeechBubble({
  at,
  bottom,
  text,
  shown,
  delayMs,
  still,
}: SpeechBubbleProps) {
  const opensLeft = at.x > 55;
  const place = opensLeft
    ? { right: `calc(${100 - at.x}% - 26px)` }
    : { left: `calc(${at.x}% - 26px)` };
  const anim = still ? 'motion-fade' : styles.speechPop;
  // The tail: a thin triangle from inside the bubble's lower edge down to the speaker's head.
  const base = bottom - 1.2;
  const tip = at.y - 0.6;
  return (
    <>
      <svg
        className={cx(styles.speechTail, anim)}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ animationDelay: `${delayMs}ms` }}
        aria-hidden="true"
      >
        <polygon
          points={`${at.x - 1.1},${base} ${at.x + 1.1},${base} ${at.x},${tip}`}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div
        className={cx(styles.speech, opensLeft && styles.speechLeft, anim)}
        style={{ ...place, bottom: `${100 - bottom}%`, animationDelay: `${delayMs}ms` }}
        aria-hidden="true"
      >
        <p className={styles.speechText}>
          <span>{text.slice(0, shown)}</span>
          <span className={styles.unshown}>{text.slice(shown)}</span>
        </p>
      </div>
    </>
  );
}
