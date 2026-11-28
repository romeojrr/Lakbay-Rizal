import { cx } from '../../lib/cx';
import styles from './StoryPanel.module.css';

interface SpeechBubbleProps {
  /** The point just above the speaker's head, in % of the scene. */
  at: { x: number; y: number };
  /** The bubble's lower edge (% of the scene from the top) and which way it opens. */
  bottom: number;
  opensLeft: boolean;
  text: string;
  /** How many characters the typewriter has shown. */
  shown: number;
  /** Wait while the speaker walks over before the bubble pops up. */
  delayMs: number;
  still: boolean;
}

/**
 * v2.5 (owner, 2026-11-28, option B): the spoken line in a compact comic bubble just above the
 * speaker, a short tail pointing at their head, typed out like the dialogue box. It opens away
 * from the other people on the stage (see bubblePlace). Screen readers get the line from the
 * dialogue box (it stays there, visually hidden), so the bubble is hidden from them.
 */
export default function SpeechBubble(props: SpeechBubbleProps) {
  const { at, bottom, opensLeft, text, shown, delayMs, still } = props;
  // The tail's point is 19 px in from the bubble's edge on the speaker's side.
  const place = opensLeft
    ? { right: `calc(${100 - at.x}% - 19px)` }
    : { left: `calc(${at.x}% - 19px)` };
  return (
    <div
      className={cx(
        styles.speech,
        opensLeft && styles.speechLeft,
        still ? 'motion-fade' : styles.speechPop,
      )}
      style={{ ...place, bottom: `${100 - bottom}%`, animationDelay: `${delayMs}ms` }}
      aria-hidden="true"
    >
      <p className={styles.speechText}>
        <span>{text.slice(0, shown)}</span>
        <span className={styles.unshown}>{text.slice(shown)}</span>
      </p>
    </div>
  );
}
