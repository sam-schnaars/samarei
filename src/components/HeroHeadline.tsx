import { useEffect, useMemo, useRef, useState } from 'react';

// The hero line types out, erases, and types again, then stays. The word "creative" is drawn letter
// by letter in the drifting gradient, and the dot of its "i" floats on its own above a dotless stem.
// Hovering nudges the letters apart a little, and clicking (or tapping) blows them further; both
// settle back on their own. On the second pass, once "creative" is typed, it does a quick hover
// nudge and a quick burst by itself, as a hint that it's playful.

const TYPE_MS = 20;
const DELETE_MS = 5;
const PAUSE_MS = 1500;
const WORD = 'creative';

type Burst = 'rest' | 'hover' | 'click';

function scatterVectors(n: number, strength: number) {
  return Array.from({ length: n }, () => {
    const angle = Math.random() * Math.PI * 2;
    const dist = strength * (0.5 + Math.random() * 0.5);
    return {
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist * 0.8,
      r: (Math.random() - 0.5) * (strength / 1.4),
    };
  });
}

export default function HeroHeadline({ first, final }: { first: string; final: string }) {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<'first' | 'erase' | 'final' | 'done'>('first');
  const [burst, setBurst] = useState<Burst>('rest');
  const [seed, setSeed] = useState(0);

  useEffect(() => {
    let t: number;
    if (phase === 'first') {
      if (text.length < first.length) t = window.setTimeout(() => setText(first.slice(0, text.length + 1)), TYPE_MS);
      else t = window.setTimeout(() => setPhase('erase'), PAUSE_MS);
    } else if (phase === 'erase') {
      if (text.length > 0) t = window.setTimeout(() => setText(text.slice(0, -1)), DELETE_MS);
      else setPhase('final');
    } else if (phase === 'final') {
      if (text.length < final.length) t = window.setTimeout(() => setText(final.slice(0, text.length + 1)), TYPE_MS);
      else setPhase('done');
    }
    return () => window.clearTimeout(t);
  }, [text, phase, first, final]);

  const vectors = useMemo(
    () => scatterVectors(WORD.length, burst === 'click' ? 34 : burst === 'hover' ? 9 : 0),
    // A new direction for every hover or click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [burst, seed],
  );

  const source = phase === 'first' || phase === 'erase' ? first : final;
  const start = source.indexOf(WORD);
  const end = start + WORD.length;

  // The intro hint: on the second pass, right after "creative" is fully typed.
  const introPlayed = useRef(false);
  const introTimers = useRef<number[]>([]);
  useEffect(() => {
    if (introPlayed.current || phase !== 'final' || start < 0 || text.length < end) return;
    introPlayed.current = true;
    // Typing keeps going underneath, so these timers must outlive the next keystroke.
    introTimers.current = [
      window.setTimeout(() => {
        setSeed((s) => s + 1);
        setBurst('hover');
      }, 150),
      window.setTimeout(() => {
        setSeed((s) => s + 1);
        setBurst('click');
      }, 550),
      window.setTimeout(() => setBurst((b) => (b === 'click' ? 'rest' : b)), 950),
    ];
  }, [phase, text, start, end]);
  useEffect(() => () => introTimers.current.forEach(window.clearTimeout), []);

  const click = () => {
    setSeed((s) => s + 1);
    setBurst('click');
    window.setTimeout(() => setBurst((b) => (b === 'click' ? 'rest' : b)), 900);
  };

  const before = text.slice(0, Math.max(0, start));
  const typedWord = start >= 0 && text.length > start ? text.slice(start, Math.min(text.length, end)) : '';
  const after = start >= 0 && text.length > end ? text.slice(end) : '';

  return (
    <>
      {start < 0 ? text : before}
      {typedWord && (
        <span
          className="creative-word"
          role="button"
          tabIndex={0}
          aria-label="creative"
          onMouseEnter={() => {
            setSeed((s) => s + 1);
            setBurst((b) => (b === 'click' ? b : 'hover'));
          }}
          onMouseLeave={() => setBurst((b) => (b === 'hover' ? 'rest' : b))}
          onClick={click}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && click()}
        >
          {[...typedWord].map((ch, i) => {
            const v = vectors[i];
            return (
              <span
                key={i}
                aria-hidden="true"
                className="creative-letter"
                style={{
                  animationDelay: `${-i * 0.45}s`,
                  transform: burst === 'rest' ? undefined : `translate(${v.x}px, ${v.y}px) rotate(${v.r}deg)`,
                  transitionDuration: burst === 'click' ? '700ms' : '900ms',
                }}
              >
                {ch === 'i' ? (
                  <>
                    ı<span className="creative-tittle" />
                  </>
                ) : (
                  ch
                )}
              </span>
            );
          })}
        </span>
      )}
      {after}
    </>
  );
}
