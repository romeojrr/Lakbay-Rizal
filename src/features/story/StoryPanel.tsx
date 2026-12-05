import { useEffect, useRef } from 'react';
import type { Character, Line, Source } from '../../content/schemas';
import type { StopV3 } from '../../content/schemas.v3';
import { t } from '../../i18n/t';
import LineTag from '../../components/LineTag/LineTag';
import Portrait from '../../components/Portrait/Portrait';
import FactCard from './FactCard';
import { stepText, type Step } from './steps';
import styles from './StoryPanel.module.css';
import { cx } from '../../lib/cx';
import type { MessageKey } from '../../i18n/t';

/** Phase 2: the label beside Recorded/Dramatized for words not spoken in the scene. */
const KIND_LABEL: Record<NonNullable<Line['kind']>, MessageKey> = {
  letter: 'stop.kindLetter',
  poem: 'stop.kindPoem',
  memory: 'stop.kindMemory',
};

interface StoryPanelProps {
  story: StopV3;
  step: Step;
  /** Changes with every step, so focus moves to the new text. */
  stepKey: string;
  shown: number;
  typing: boolean;
  still: boolean;
  /** GD-6: the final stop shows no close-ups; the narrator speaks. */
  quiet: boolean;
  characters: Record<string, Character>;
  sources: Source[];
  /** v2.5: this line is shown in the speech bubble; the box keeps it for screen readers. */
  inBubble?: boolean;
}

/** Typed text: the part not shown yet keeps its space, so the box does not grow as it types. */
function Typed({ text, shown }: { text: string; shown: number }) {
  return (
    <>
      <span aria-hidden="true">{text.slice(0, shown)}</span>
      <span aria-hidden="true" className={styles.unshown}>
        {text.slice(shown)}
      </span>
      <span className="visually-hidden">{text}</span>
    </>
  );
}

/** SRS v2.3 §3.6: the parchment box with the current step: title card, narration, line or fact. */
export default function StoryPanel(props: StoryPanelProps) {
  const { story, step, stepKey, shown, still, characters, sources, inBubble } = props;
  const textRef = useRef<HTMLDivElement>(null);
  const previousKey = useRef(stepKey);
  const chapter = story.chapters[step.chapter];
  const text = stepText(story, step);
  const shortTitle = (id: string) => sources.find((s) => s.id === id)?.short ?? id;

  // Screen readers hear each new step: focus moves to its text (not on first render).
  useEffect(() => {
    if (previousKey.current === stepKey) return;
    previousKey.current = stepKey;
    textRef.current?.focus({ preventScroll: true });
  }, [stepKey]);

  let body: React.ReactNode;
  if (step.kind === 'title') {
    body = (
      <div className={styles.titleCard}>
        <p className={styles.kicker}>
          {t('stop.chapter', { n: step.chapter + 1, total: story.chapters.length })}
        </p>
        <h2 className={`${styles.chapterTitle} ${still ? 'motion-fade' : styles.draw}`}>{text}</h2>
      </div>
    );
  } else if (step.kind === 'fact' && chapter?.fact) {
    body = <FactCard text={text} sources={[shortTitle(chapter.fact.sourceId)]} />;
  } else if (step.kind === 'differ' && chapter?.differ) {
    body = <FactCard differ text={text} sources={chapter.differ.sourceIds.map(shortTitle)} />;
  } else if (step.kind === 'line') {
    const line = chapter?.lines[step.line];
    const character = line ? characters[line.speaker] : undefined;
    const isNarrator = line?.speaker === 'narrator';
    body = (
      <div className={styles.line}>
        <Portrait
          character={character}
          mood={line?.mood}
          talking={props.typing && !still && !isNarrator}
        />
        <div className={styles.lineBody}>
          <p className={styles.speaker}>{character?.name ?? line?.speaker}</p>
          {!inBubble && (
            // Phase 2: a letter or poem is shown as written words, on paper.
            <p
              className={cx(
                styles.text,
                (line?.kind === 'letter' || line?.kind === 'poem') && styles.paper,
              )}
            >
              <Typed text={text} shown={shown} />
            </p>
          )}
          {line && (!isNarrator || line.kind) && (
            <span className={styles.tags}>
              {!isNarrator && (
                <LineTag
                  recordedFrom={line.recorded ? shortTitle(line.recorded.sourceId) : undefined}
                />
              )}
              {line.kind && <span className={styles.kindTag}>{t(KIND_LABEL[line.kind])}</span>}
            </span>
          )}
          {/* Owner, 2026-11-28: name, then the Recorded/Dramatized tag, then "Speaking". */}
          {inBubble && (
            <p className={styles.speakingNote}>
              <span aria-hidden="true">{t('stop.inBubble')}</span>
              <span className="visually-hidden">{text}</span>
            </p>
          )}
        </div>
      </div>
    );
  } else {
    body = (
      <p className={styles.text}>
        <Typed text={text} shown={shown} />
      </p>
    );
  }

  return (
    <div ref={textRef} tabIndex={-1} className={styles.panel} data-step={step.kind}>
      {body}
    </div>
  );
}
