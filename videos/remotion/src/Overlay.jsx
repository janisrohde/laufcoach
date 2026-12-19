// Transparent overlay: title, badges, captions, green ankle-circle arrow, red orbit + X, phase wipes.
// All positions come from data.json (screen-space anchors exported from Blender, so zoom/camera moves track).
import React from 'react';
import {useCurrentFrame, spring, interpolate, Easing} from 'remotion';
import data from '../public/data.json';

const W = 1080;
const GREEN = '#22e060', GREEN_D = '#0b6b2b', RED = '#ff2d2d', RED_D = '#7a0a0a', YEL = '#ffd62e', NAVY = '#0b1630';
const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

const pop = (frame, fps, start, cfg = {damping: 11, stiffness: 170, mass: 0.7}) =>
  spring({frame: frame - start, fps, config: cfg});

const outline = (c = NAVY, w = 10) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'});

// *word* -> highlighted word
const Rich = ({text, hi}) => text.split(/(\*[^*]+\*)/).filter(Boolean).map((s, i) =>
  s.startsWith('*') ? <span key={i} style={{color: hi}}>{s.slice(1, -1)}</span> : <span key={i}>{s}</span>);

const Badge = ({kind, p}) => {
  const ok = kind === 'RICHTIG';
  const col = ok ? GREEN : RED;
  return (
    <div style={{position: 'absolute', left: 44, top: 44, transform: `scale(${p}) rotate(${(1 - p) * -8}deg)`, transformOrigin: 'left top',
      display: 'flex', alignItems: 'center', gap: 16, background: col, borderRadius: 60, padding: '12px 34px 12px 16px',
      boxShadow: `0 8px 0 ${ok ? GREEN_D : RED_D}, 0 14px 30px rgba(0,0,0,.25)`, border: '5px solid #fff'}}>
      <svg width="62" height="62" viewBox="0 0 62 62">
        <circle cx="31" cy="31" r="31" fill="#fff" />
        {ok ? <path d="M16 32 L27 43 L47 20" stroke={GREEN_D} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M18 18 L44 44 M44 18 L18 44" stroke={RED_D} strokeWidth="9" fill="none" strokeLinecap="round" />}
      </svg>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 58, letterSpacing: 1, color: '#fff', fontStyle: 'italic', textShadow: '0 3px 0 rgba(0,0,0,.25)'}}>{kind}</div>
    </div>
  );
};

const Caption = ({text, p, hi, bar, small, pSmall}) => (
  <div style={{position: 'absolute', left: 0, right: 0, bottom: 62, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
    <div style={{transform: `translateY(${(1 - p) * 90}px) scale(${0.85 + 0.15 * p})`, opacity: clamp(p * 2),
      fontFamily: FONT, fontWeight: 900, fontStyle: 'italic', fontSize: 92, lineHeight: 1.0, textAlign: 'center', color: '#fff',
      maxWidth: 980, textShadow: '0 8px 0 rgba(11,22,48,.55)', letterSpacing: 1.5, whiteSpace: 'pre-line', ...outline(NAVY, 13)}}>
      <Rich text={text} hi={hi} />
      <div style={{height: 12, borderRadius: 8, background: bar, margin: '10px auto 0', width: `${p * 100}%`, boxShadow: `0 0 0 4px ${NAVY}`}} />
    </div>
    {small ? (
      <div style={{transform: `scale(${pSmall})`, background: YEL, color: NAVY, fontFamily: FONT, fontWeight: 900, fontSize: 70, fontStyle: 'italic',
        padding: '6px 38px 10px', borderRadius: 24, border: `6px solid ${NAVY}`, boxShadow: `0 8px 0 ${NAVY}`}}>{small}</div>
    ) : null}
  </div>
);

const pt = (m, a) => [W * (m.ring.c[0] + Math.cos(a) * m.ring.x[0] + Math.sin(a) * m.ring.y[0]),
                      W * (m.ring.c[1] + Math.cos(a) * m.ring.x[1] + Math.sin(a) * m.ring.y[1])];

const Arc = ({m, a0, a1, scale = 1, col, dark, width = 17, dash, head = true, progress = 1}) => {
  const P = (a) => { const q = pt(m, a); const cx = W * m.ring.c[0], cy = W * m.ring.c[1]; return [cx + (q[0] - cx) * scale, cy + (q[1] - cy) * scale]; };
  const n = 60, pts = [];
  const end = a0 + (a1 - a0) * progress;
  for (let i = 0; i <= n; i++) pts.push(P(a0 + (end - a0) * i / n));
  const d = 'M' + pts.map(p => p.join(',')).join(' L');
  // arrow head at the end
  const e = pts[n], b = pts[n - 3]; const ang = Math.atan2(e[1] - b[1], e[0] - b[0]);
  const hl = 56, hw = 40;
  const tip = [e[0] + Math.cos(ang) * 22, e[1] + Math.sin(ang) * 22];
  const l = [e[0] - Math.cos(ang) * hl * 0.2 + Math.cos(ang + Math.PI / 2) * hw, e[1] - Math.sin(ang) * hl * 0.2 + Math.sin(ang + Math.PI / 2) * hw];
  const r = [e[0] - Math.cos(ang) * hl * 0.2 + Math.cos(ang - Math.PI / 2) * hw, e[1] - Math.sin(ang) * hl * 0.2 + Math.sin(ang - Math.PI / 2) * hw];
  return (
    <g>
      <path d={d} stroke={dark} strokeWidth={width + 12} fill="none" strokeLinecap="butt" strokeDasharray={dash} />
      <path d={d} stroke={col} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray={dash} />
      {head ? <>
        <polygon points={`${tip} ${l} ${r}`} fill={dark} stroke={dark} strokeWidth="14" strokeLinejoin="round" />
        <polygon points={`${tip} ${l} ${r}`} fill={col} />
      </> : null}
    </g>
  );
};

const BigX = ({x, y, p, pulse}) => (
  <g transform={`translate(${x},${y}) scale(${p * (1 + 0.06 * pulse)})`}>
    <circle r="78" fill="#fff" stroke={RED_D} strokeWidth="8" />
    <path d="M-40 -40 L40 40 M40 -40 L-40 40" stroke={RED} strokeWidth="26" strokeLinecap="round" />
  </g>
);

const Wipe = ({frame, start, col}) => {
  const t = (frame - start) / 9;
  if (t < 0 || t > 1) return null;
  const x = interpolate(t, [0, 1], [-1400, 1500], {easing: Easing.inOut(Easing.cubic)});
  return <div style={{position: 'absolute', top: -200, left: 0, width: 620, height: 1500, background: col, opacity: 0.9,
    transform: `translateX(${x}px) skewX(-18deg)`}} />;
};

export const Overlay = () => {
  const frame = useCurrentFrame(); const fps = data.fps;
  const t = frame / fps;
  const m = data.frames[Math.min(frame, data.frames.length - 1)];
  const ph = data.phases.find(p => t >= p.start && t < p.end) || data.phases[data.phases.length - 1];
  const cap = data.captions[ph.name];
  const ps = ph.start * fps, pe = ph.end * fps;
  const isRight = ph.name.startsWith('right'), isWrong = ph.name === 'wrong', isTitle = ph.name === 'title';
  const local = frame - ps;
  const lastPhase = ph === data.phases[data.phases.length - 1];
  const outP = lastPhase ? 1 : clamp((pe - frame) / 6);  // quick fade-out at phase end

  // title
  const tp = pop(frame, fps, 2, {damping: 10, stiffness: 150, mass: 0.8});
  const titleOut = isTitle ? clamp((pe - frame) / 8) : 0;

  const arrowIn = clamp((local - 8) / 14);
  const bp = pop(frame, fps, ps + 3), cp = pop(frame, fps, ps + 8), sp = pop(frame, fps, ps + 26);
  const a = m.phi + Math.PI / 2;      // current foot position on the ring

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <svg width={W} height={W} style={{position: 'absolute', inset: 0}}>
        {isRight ? (
          <g opacity={outP * clamp(arrowIn * 2)} style={{filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.35))'}}>
            <Arc m={m} a0={a - 4.7} a1={a} col={GREEN} dark={GREEN_D} progress={1} width={14} />
          </g>
        ) : null}
        {isWrong ? (
          <g opacity={outP * clamp((local - 6) / 10)} style={{filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.35))'}}>
            <Arc m={m} a0={a - 5.6} a1={a} scale={1.15} col={RED} dark={RED_D} dash="26 22" width={18} />
            <g opacity={clamp(local / 12)}>
              <BigX x={Math.min(W - 110, W * m.mid[0] + 150)} y={W * m.mid[1] - 10} p={pop(frame, fps, ps + 12)}
                pulse={Math.sin(frame * 0.5)} />
            </g>
          </g>
        ) : null}
      </svg>

      {isTitle ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', opacity: titleOut,
          transform: `translateY(${(1 - tp) * -160}px) scale(${0.8 + 0.2 * tp})`}}>
          <div style={{display: 'inline-block', background: NAVY, borderRadius: 30, padding: '18px 56px 26px', border: '6px solid #fff',
            boxShadow: '0 12px 0 rgba(0,0,0,.25), 0 22px 40px rgba(0,0,0,.25)'}}>
            <div style={{fontFamily: FONT, fontWeight: 900, fontStyle: 'italic', fontSize: 124, color: '#fff', lineHeight: 1.0}}>
              Fuß<span style={{color: GREEN}}>kreise</span></div>
            <div style={{fontFamily: FONT, fontWeight: 900, fontStyle: 'italic', fontSize: 78, color: YEL, lineHeight: 1.05}}>mit Band</div>
          </div>
        </div>
      ) : null}

      {!isTitle ? <div style={{opacity: outP}}><Badge kind={cap.badge} p={bp} /></div> : null}
      {!isTitle ? <div style={{opacity: outP}}><Caption text={cap.big.replace('Fuß', '*Fuß*').replace('ganze Bein', '*ganze Bein*').replace('Nicht das ', 'Nicht das\n')}
        p={cp} hi={isWrong ? '#ff6b6b' : '#5dff8f'} bar={isWrong ? RED : GREEN} small={cap.small} pSmall={sp} /></div> : null}

      {data.phases.map((p, i) => i > 0 ? <Wipe key={i} frame={frame} start={p.start * fps - 3}
        col={p.name === 'wrong' ? RED : GREEN} /> : null)}
    </div>
  );
};
