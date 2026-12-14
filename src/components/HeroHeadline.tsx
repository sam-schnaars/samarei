import { useEffect, useMemo, useRef, useState } from 'react';

// The hero line types out, erases, and types again, then stays. The word "creative" is drawn letter
// by letter in the drifting gradient, and the dot of its "i" floats on its own above a dotless stem.
// Hovering nudges the letters apart a little, and clicking (or tapping) blows them further; both
// settle back on their own. Once "creative" is typed it hints at this by itself: a small hover break
// on the first pass and the click explosion on the second. Whenever a burst settles, the dot
// of the "i" is tossed up, lands on the stem with a little squash, bounces and goes back to floating.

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
  // After a click burst settles, the dot of the "i" gets tossed up, lands on the stem and bounces.
  const [toss, setToss] = useState(0);
  const [tossing, setTossing] = useState(false);
  const prevBurst = useRef<Burst>('rest');
  useEffect(() => {
    const was = prevBurst.current;
    prevBurst.current = burst;
    if (was !== 'click' || burst !== 'rest') return;
    const t = window.setTimeout(() => {
      setToss((n) => n + 1);
      setTossing(true);
    }, 380);
    return () => window.clearTimeout(t);
  }, [burst]);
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

  // The intro hints: on the first pass, right after "creative" is typed, it does a small hover break;
  // on the second pass it does the full click explosion (which ends with the dot toss).
  const introPlayed = useRef({ first: false, final: false });
  const introTimers = useRef<number[]>([]);
  useEffect(() => {
    if ((phase !== 'first' && phase !== 'final') || start < 0 || text.length < end) return;
    if (introPlayed.current[phase]) return;
    introPlayed.current[phase] = true;
    const kind: Burst = phase === 'first' ? 'hover' : 'click';
    // Typing keeps going underneath, so these timers must outlive the next keystroke.
    introTimers.current.push(
      window.setTimeout(() => {
        setSeed((s) => s + 1);
        setBurst(kind);
      }, 120),
      window.setTimeout(() => setBurst((b) => (b === kind ? 'rest' : b)), kind === 'click' ? 620 : 520),
    );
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
                    ı
                    <span
                      key={toss}
                      className={`creative-tittle${tossing ? ' tossing' : ''}`}
                      onAnimationEnd={(e) => e.animationName === 'tittle-toss' && setTossing(false)}
                    />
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
