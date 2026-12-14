import React, { useEffect, useRef, useState } from 'react';
import { SITE_VERSION } from '../../siteData';

// The footer's floating S, in the signature lavender. It cruises and bounces on its own, and you can
// play with it:
//   - grab it and throw it (mouse or finger); it keeps your throw and slowly calms back to cruising
//   - tap it: it spins up and darts off in a new direction
//   - tap anywhere else in the box: a soft ripple pushes it away from that spot
//   - on desktop, the cursor gently nudges it when it comes close
// It squashes a little when it hits a wall. Everything runs in one animation loop that writes the
// transform straight to the element, so it costs no React renders per frame.

const LAVENDER = '#9b8cf2';
const SIZE = 32;
const CRUISE = 2.5; // px per frame at speed 1

type Ripple = { id: number; x: number; y: number };

const MovingS = () => {
  const boxRef = useRef<HTMLDivElement>(null);
  const sRef = useRef<HTMLDivElement>(null);
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const st = useRef({
    x: 50,
    y: 40,
    vx: CRUISE * 0.8,
    vy: CRUISE * 0.6,
    rot: 0,
    spin: 1,
    squashX: 1,
    squashY: 1,
    dragging: false,
    grabDX: 0,
    grabDY: 0,
    lastMoves: [] as { x: number; y: number; t: number }[],
    downAt: 0,
    downX: 0,
    downY: 0,
    pointer: null as null | { x: number; y: number },
    w: 400,
    h: 128,
  });

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    const box = boxRef.current;
    const s = sRef.current;
    if (!box || !s) return;
    const measure = () => {
      st.current.w = box.clientWidth;
      st.current.h = box.clientHeight;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const k = Math.min(3, (now - last) / 16.67); // frames elapsed, so speed is the same at any refresh rate
      last = now;
      const p = st.current;
      const maxX = p.w - SIZE;
      const maxY = p.h - SIZE;

      if (!p.dragging) {
        // A cursor close by gently pushes it away.
        if (p.pointer) {
          const dx = p.x + SIZE / 2 - p.pointer.x;
          const dy = p.y + SIZE / 2 - p.pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 70 && d > 0.1) {
            const f = ((70 - d) / 70) * 0.35 * k;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }
        // Ease the speed back toward cruising, keeping the direction.
        const target = CRUISE * speedRef.current;
        const v = Math.hypot(p.vx, p.vy) || 0.001;
        const eased = v + (target - v) * 0.012 * k;
        p.vx = (p.vx / v) * eased;
        p.vy = (p.vy / v) * eased;

        p.x += p.vx * k;
        p.y += p.vy * k;
        if (p.x <= 0 || p.x >= maxX) {
          p.vx = p.x <= 0 ? Math.abs(p.vx) : -Math.abs(p.vx);
          p.x = Math.max(0, Math.min(maxX, p.x));
          p.squashX = 0.72;
          p.squashY = 1.2;
          p.spin = -p.spin;
        }
        if (p.y <= 0 || p.y >= maxY) {
          p.vy = p.y <= 0 ? Math.abs(p.vy) : -Math.abs(p.vy);
          p.y = Math.max(0, Math.min(maxY, p.y));
          p.squashX = 1.2;
          p.squashY = 0.72;
        }
      }

      // Spin eases back to a slow turn, faster when it's moving fast.
      const baseSpin = Math.sign(p.spin || 1) * (0.6 + 0.4 * speedRef.current);
      p.spin += (baseSpin - p.spin) * 0.03 * k;
      p.rot = (p.rot + p.spin * k) % 360;
      p.squashX += (1 - p.squashX) * 0.18 * k;
      p.squashY += (1 - p.squashY) * 0.18 * k;

      s.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rot}deg) scale(${p.squashX}, ${p.squashY})`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const local = (e: React.PointerEvent) => {
    const r = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = st.current;
    const at = local(e);
    p.downAt = performance.now();
    p.downX = at.x;
    p.downY = at.y;
    const onS = at.x >= p.x - 8 && at.x <= p.x + SIZE + 8 && at.y >= p.y - 8 && at.y <= p.y + SIZE + 8;
    if (onS) {
      p.dragging = true;
      p.grabDX = at.x - p.x;
      p.grabDY = at.y - p.y;
      p.lastMoves = [{ ...at, t: p.downAt }];
      boxRef.current?.setPointerCapture(e.pointerId);
    } else {
      // A ripple from the tap pushes the S away, harder the closer it was.
      const dx = p.x + SIZE / 2 - at.x;
      const dy = p.y + SIZE / 2 - at.y;
      const d = Math.max(20, Math.hypot(dx, dy));
      const push = Math.min(9, 900 / d);
      p.vx += (dx / d) * push;
      p.vy += (dy / d) * push;
      p.spin += (Math.random() < 0.5 ? -1 : 1) * 6;
      const id = Date.now() + Math.random();
      setRipples((rs) => [...rs.slice(-3), { id, ...at }]);
    }
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = st.current;
    const at = local(e);
    if (e.pointerType === 'mouse') p.pointer = at;
    if (!p.dragging) return;
    p.x = Math.max(0, Math.min(p.w - SIZE, at.x - p.grabDX));
    p.y = Math.max(0, Math.min(p.h - SIZE, at.y - p.grabDY));
    p.lastMoves = [...p.lastMoves.slice(-5), { ...at, t: performance.now() }];
  };

  const onUp = () => {
    const p = st.current;
    if (!p.dragging) return;
    p.dragging = false;
    const moves = p.lastMoves;
    const first = moves[0];
    const lastM = moves[moves.length - 1];
    const dt = Math.max(1, lastM.t - first.t);
    const travelled = Math.hypot(lastM.x - p.downX, lastM.y - p.downY);
    if (travelled < 6 && performance.now() - p.downAt < 300) {
      // A tap on the S: spin up and dart off somewhere new.
      const angle = Math.random() * Math.PI * 2;
      p.vx = Math.cos(angle) * CRUISE * 3.2;
      p.vy = Math.sin(angle) * CRUISE * 3.2;
      p.spin = (Math.random() < 0.5 ? -1 : 1) * 18;
      p.squashX = 1.25;
      p.squashY = 1.25;
      return;
    }
    // A throw: keep the release speed (per 16.67ms frame), capped so it stays catchable.
    const vx = ((lastM.x - first.x) / dt) * 16.67;
    const vy = ((lastM.y - first.y) / dt) * 16.67;
    const v = Math.hypot(vx, vy);
    const cap = 22;
    p.vx = v > cap ? (vx / v) * cap : vx;
    p.vy = v > cap ? (vy / v) * cap : vy;
    p.spin = Math.max(-20, Math.min(20, vx * 0.8));
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div
        ref={boxRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={(e) => e.pointerType === 'mouse' && (st.current.pointer = null)}
        className="relative w-full h-32 bg-white border border-gray-200 rounded-lg overflow-hidden cursor-pointer select-none"
        style={{ touchAction: 'pan-y' }}
        aria-label="A floating S you can throw, tap, or push"
      >
        {ripples.map((r) => (
          <span
            key={r.id}
            className="s-ripple pointer-events-none absolute rounded-full"
            style={{ left: r.x, top: r.y, borderColor: LAVENDER }}
            onAnimationEnd={() => setRipples((rs) => rs.filter((x) => x.id !== r.id))}
          />
        ))}
        <div
          ref={sRef}
          className="absolute left-0 top-0 font-serif cursor-grab active:cursor-grabbing"
          style={{
            width: SIZE,
            height: SIZE,
            fontSize: `${SIZE}px`,
            lineHeight: `${SIZE}px`,
            textAlign: 'center',
            fontWeight: 'bold',
            color: LAVENDER,
            transformOrigin: 'center',
            willChange: 'transform',
          }}
        >
          S
        </div>
      </div>

      <div className="mt-4 text-sm font-serif">
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <a href="mailto:samschnaars@berkeley.edu">work with me: samschnaars@berkeley.edu</a>
          <span className="font-sans text-[11px] text-gray-400 tabular-nums">v{SITE_VERSION}</span>
        </div>
        <div className="w-full max-w-md mb-4">
          <input
            type="range"
            min="0.1"
            max="5"
            step="0.1"
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            aria-label="Speed of the S"
            className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gray-200"
            style={{ accentColor: LAVENDER }}
          />
        </div>
      </div>
      <style>{`
        .s-ripple { width: 12px; height: 12px; margin: -6px 0 0 -6px; border-width: 1.5px; border-style: solid; animation: sRipple .7s cubic-bezier(.22,1,.36,1) forwards; }
        @keyframes sRipple { from { transform: scale(.2); opacity: .9 } to { transform: scale(7); opacity: 0 } }
      `}</style>
    </div>
  );
};

export default MovingS;
