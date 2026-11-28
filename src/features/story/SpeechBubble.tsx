import { cx } from '../../lib/cx';
import styles from './StoryPanel.module.css';

interface SpeechBubbleProps {
  /** The point just above the speaker's head, in % of the scene. */
  at: { x: number; y: number };
  text: string;
  /** How many characters the typewriter has shown. */
  shown: number;
  /** Wait while the speaker walks over before the bubble pops up. */
  delayMs: number;
  still: boolean;
}

/**
 * v2.5 (owner, 2026-11-28, option B): the spoken line in a comic-style bubble above the speaker,
 * its tail pointing at them, typed out like the dialogue box. On the speaker's right half of the
 * scene it opens to the left, so it stays in the picture. Screen readers get the line from the
 * dialogue box (it stays there, visually hidden), so the bubble itself is hidden from them.
 */
export default function SpeechBubble({ at, text, shown, delayMs, still }: SpeechBubbleProps) {
  const opensLeft = at.x > 55;
  const place = opensLeft
    ? { right: `calc(${100 - at.x}% - 22px)` }
    : { left: `calc(${at.x}% - 22px)` };
  return (
    <div
      className={cx(
        styles.speech,
        opensLeft && styles.speechLeft,
        still ? 'motion-fade' : styles.speechPop,
      )}
      style={{ ...place, bottom: `${100 - at.y + 2}%`, animationDelay: `${delayMs}ms` }}
      aria-hidden="true"
    >
      <p className={styles.speechText}>
        <span>{text.slice(0, shown)}</span>
        <span className={styles.unshown}>{text.slice(shown)}</span>
      </p>
    </div>
  );
}
