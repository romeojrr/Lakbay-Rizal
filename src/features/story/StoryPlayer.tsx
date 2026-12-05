import { useEffect, useMemo, useRef, useState } from 'react';
import { AMBIENT } from '../../components/SceneView/Ambient';
import SceneView from '../../components/SceneView/SceneView';
import type { Character, PlayableStop, Source } from '../../content/schemas';
import { t } from '../../i18n/t';
import { cx } from '../../lib/cx';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { useProgress } from '../../store/progress';
import { useUi } from '../../store/ui';
import { asset } from '../../lib/asset';
import SpeechBubble from './SpeechBubble';
import { bubblePlace, headOf, placeBubble, stageAt, walkMs } from './stage';
import { buildSteps, placeOf, stepText, types } from './steps';
import StoryControls from './StoryControls';
import StoryPanel from './StoryPanel';
import { useStoryKeys } from './useStoryKeys';
import { useFitText } from './useFitText';
import { useTypewriter } from './useTypewriter';
import styles from './StoryPanel.module.css';
import { play } from '../../lib/sound';

/** §3.6: about 40 characters a second; slower and quieter on the final stop (GD-6). */
const CPS = 40;
const QUIET_CPS = 25;

interface StoryPlayerProps {
  story: PlayableStop;
  characters: Record<string, Character>;
  sources: Source[];
  /** GD-6: the final stop (no close-ups, no auto-play, slower text). */
  quiet: boolean;
  endLink?: { to: string; label: string };
  /** The scene's width in px (whole-number scale, §5.5). */
  width: number | undefined;
  /** Called with the step index and the number of steps whenever the step changes. */
  onProgress: (index: number, total: number) => void;
  textClassName?: string;
  /** The text box sits over the bottom of the scene (wide screens, §5.5). */
  overlay?: boolean;
  /**
   * Wide screens: the scene fills its parent (the same frame as the region maps) and the text
   * box goes inside the frame, over the bottom of the scene.
   */
  framed?: boolean;
}

/** SRS v2.3 §3.6: the chapter-based story player over (or under) the scene. */
export default function StoryPlayer(props: StoryPlayerProps) {
  const { story, characters, sources, quiet, endLink, width, onProgress } = props;
  const steps = useMemo(() => buildSteps(story.chapters), [story.chapters]);
  const last = steps.length - 1;
  const mode = useProgress((s) => s.mode);
  const saved = useUi((s) => (mode === 'free' ? s.freeStoryStep : s.storyStep)[story.id] ?? 0);
  const setStoryStep = useUi((s) => s.setStoryStep);
  const index = Math.min(Math.max(saved, 0), last);
  const step = steps[index] ?? { kind: 'title', chapter: 0 };
  const still = useReducedMotion();
  const text = stepText(story, step);
  const stepKey = `${story.id}:${index}`;
  // Steps already passed (going Back) show their text at once.
  const [furthest, setFurthest] = useState(index);
  const instant = still || !types(step) || index < furthest;
  const typer = useTypewriter(text, stepKey, quiet ? QUIET_CPS : CPS, instant);
  const atEnd = index === last;

  const go = (to: number) => {
    const target = Math.min(Math.max(to, 0), last);
    setFurthest((value) => Math.max(value, index, target === last ? last : 0));
    setStoryStep(story.id, target, mode);
  };
  // The first press shows the whole text; the next one moves on.
  const next = () => {
    if (!typer.done) typer.finish();
    else if (!atEnd) go(index + 1);
  };
  const back = () => go(index - 1);
  useStoryKeys({ next, back });

  useEffect(() => onProgress(index, steps.length), [index, steps.length, onProgress]);

  // §3.11: a page turn for each step, a typewriter tick every 3rd character.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    play('page');
  }, [index]);
  useEffect(() => {
    if (!typer.done && typer.shown > 0 && typer.shown % 3 === 0) play('tick');
  }, [typer.shown, typer.done]);

  const chapter = story.chapters[step.chapter];
  const line = step.kind === 'line' ? chapter?.lines[step.line] : undefined;
  const bubbleAt = line?.onScene && !quiet ? story.scene.speakerAnchors?.[line.speaker] : undefined;
  // v2.4: a narration page that names another place shows that place's picture.
  const place = placeOf(story, step);
  // Load the stop's other pictures early, so a change of scene never waits for the network.
  useEffect(() => {
    for (const other of Object.values(story.scene.places ?? {})) {
      const img = new Image();
      img.src = asset(other.image);
    }
  }, [story.scene.places]);
  const framed = props.framed ?? false;

  // v2.5 living scene: the people stand and move as the story says; on wide screens the line
  // they speak appears in a speech bubble above them (owner, 2026-11-28, option B).
  const stage = place ? undefined : story.scene.stage;
  const stageState = useMemo(
    () => (stage ? stageAt(stage, story.chapters, steps, index) : undefined),
    [stage, story.chapters, steps, index],
  );
  const speakerActor = line?.onScene && stage ? stage.actors[line.speaker] : undefined;
  const speakerState = line && stageState ? stageState[line.speaker] : undefined;
  const speakerHead = speakerActor && speakerState ? headOf(speakerActor, speakerState) : undefined;
  // Owner, 2026-12-05: a line said in a story picture gets a bubble too, over the speaker there.
  const placeSpeech =
    place?.speakerAnchors && line && !line.kind && !quiet
      ? placeBubble(place.speakerAnchors, line.speaker)
      : undefined;
  const inBubble = Boolean(framed && (speakerHead || placeSpeech) && !quiet);
  // The bubble waits while the speaker walks over to where they say their line.
  const walkedFrom =
    stage && line && index > 0
      ? stageAt(stage, story.chapters, steps, index - 1)[line.speaker]
      : undefined;
  const bubbleDelay =
    !still && walkedFrom && speakerState && walkedFrom.x !== speakerState.x
      ? walkMs(speakerState.x - walkedFrom.x)
      : 0;

  const boxRef = useRef<HTMLDivElement>(null);
  useFitText(boxRef, framed, stepKey);

  const textBox = (
    <div ref={boxRef} className={cx(styles.box, framed && styles.boxFill)}>
      <StoryPanel
        story={story}
        step={step}
        stepKey={stepKey}
        shown={typer.shown}
        typing={!typer.done}
        still={still}
        quiet={quiet}
        characters={characters}
        sources={sources}
        inBubble={inBubble}
      />
      <StoryControls
        chapter={step.chapter + 1}
        chapters={story.chapters.length}
        atStart={index === 0}
        atEnd={atEnd}
        endLink={endLink}
        onNext={next}
        onBack={back}
        onReplay={() => {
          setFurthest(0);
          setStoryStep(story.id, 0, mode);
        }}
      />
      <p className="visually-hidden">{t('stop.playerHelp')}</p>
    </div>
  );

  return (
    <section
      className={cx(styles.player, framed && styles.playerFill)}
      style={{ width: framed ? undefined : width }}
      aria-label={t('stop.story')}
    >
      <SceneView
        scene={place ?? (stage ? { image: stage.plate, alt: story.scene.alt } : story.scene)}
        place={place?.label ?? story.place.label}
        year={place && place.year !== undefined ? place.year : story.year}
        bubbleAt={place || inBubble ? undefined : stage ? speakerHead : bubbleAt}
        bubbleKey={stepKey}
        quiet={quiet}
        covered={framed || props.overlay}
        ambient={place ? undefined : AMBIENT[story.id]}
        fill={framed}
        back={{ to: `/region/${story.region}`, label: t('map.backToMap') }}
        actors={stage && stageState ? { stage, state: stageState } : undefined}
        speech={
          inBubble && placeSpeech ? (
            <SpeechBubble
              key={stepKey}
              at={placeSpeech.at}
              opensLeft={placeSpeech.opensLeft}
              bottom={placeSpeech.bottom}
              text={text}
              shown={typer.shown}
              delayMs={0}
              still={still}
            />
          ) : inBubble && speakerHead ? (
            <SpeechBubble
              key={stepKey}
              at={speakerHead}
              {...(stage && stageState && line
                ? bubblePlace(stage, stageState, line.speaker)
                : { opensLeft: false, bottom: speakerHead.y - 1.5 })}
              text={text}
              shown={typer.shown}
              delayMs={bubbleDelay}
              still={still}
            />
          ) : undefined
        }
      >
        {framed ? textBox : null}
      </SceneView>
      {!framed && <div className={props.textClassName}>{textBox}</div>}
    </section>
  );
}
