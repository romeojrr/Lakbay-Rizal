import { forwardRef, type ReactNode } from 'react';
import { asset } from '../../lib/asset';
import { cx } from '../../lib/cx';
import styles from './QuizQuestion.module.css';

interface QuizStageProps {
  sceneImage: string;
  /** Shown over the scene, outside the card (Rizal's reaction). */
  overlay?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * The dimmed scene that fills the screen under the quiz header, with its card in the middle
 * (owner, 2026-11-28: the quiz and its reward fill the screen; nothing scrolls).
 */
export function QuizStage({ sceneImage, overlay, children, className }: QuizStageProps) {
  return (
    <div className={cx(styles.stage, className)}>
      <img className={`pix ${styles.scene}`} src={asset(sceneImage)} alt="" />
      <div className={styles.content}>{children}</div>
      {overlay}
    </div>
  );
}

interface QuizQuestionProps {
  prompt: string;
  sceneImage: string;
  stampIcon: string;
  overlay?: ReactNode;
  /** The answers and feedback, inside the same card. */
  children?: ReactNode;
}

/** The quiz card, centred over a dimmed copy of the scene (Quiz.dc.html, v2.2 layout). */
const QuizQuestion = forwardRef<HTMLParagraphElement, QuizQuestionProps>(function QuizQuestion(
  { prompt, sceneImage, stampIcon, overlay, children },
  ref,
) {
  return (
    <QuizStage sceneImage={sceneImage} overlay={overlay}>
      <div className={styles.card}>
        <div className={styles.head}>
          <img
            className={`pix ${styles.stamp}`}
            src={asset(stampIcon)}
            alt=""
            width={52}
            height={52}
          />
          <p ref={ref} id="quiz-prompt" className={styles.prompt} tabIndex={-1}>
            {prompt}
          </p>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </QuizStage>
  );
});

export default QuizQuestion;
