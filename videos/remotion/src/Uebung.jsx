// Uebungs-Video: Blender-Bilder als Hintergrund + Erklaer-Grafik im Beast-Games-Stil (remake/STIL-BIBEL.md, Abschnitt 0).
// Alles kommt aus public/uebungen/<id>/script.json (Text, Zeiten) und meta.json (2D-Anker aus Blender je Bild).
import React from 'react';
import {AbsoluteFill, Img, useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {loadFont} from '@remotion/google-fonts/ArchivoBlack';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';

const {fontFamily: TITLE} = loadFont();
const {fontFamily: BODY} = loadInter('normal', {weights: ['800', '900']});

const GREEN = '#22E06B', GREEN_D = '#0A6B31', RED = '#FF3B3B', RED_D = '#8A0F0F', CYAN = '#49F2FF', NAVY = '#06142B';
// Bilder kommen vom kleinen lokalen Server (bilder-server.mjs): so muss Remotion sie nicht bei jedem Video kopieren
export const BASIS = 'http://localhost:4599/uebungen';
const fest = (t) => { // Zahl + Einheit nicht trennen; „a · b“ wird bei langen Texten zu zwei Zeilen
  const s = t.replace(/(\d) (Sek|cm|Min)/g, '$1\u00a0$2'), h = s.split(' · '), n = (x) => x.replace(/\*/g, '').length;
  return h.length === 2 && n(s) > 20 && h.every((x) => n(x) <= 21) ? h.join('\n') : s.replace(/ ·/g, '\u00a0·');
};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pop = (f, fps, start) => spring({frame: f - start, fps, config: {damping: 10, stiffness: 190, mass: 0.6}});
const out = (f, end, len = 6) => clamp((end - f) / len);
const active = (f, fps, e) => f >= e.from * fps && f <= e.to * fps;

const anchor = (meta, f, name, W) => {
  const fr = meta.frames[Math.min(meta.frames.length - 1, Math.max(0, f))];
  const p = fr[name];
  return [p[0] * W, p[1] * W];
};

// ---------- Elemente ----------
const Title = ({e, f, fps}) => {
  const p = pop(f, fps, e.from * fps);
  const o = out(f, e.to * fps, 8);
  const blur = (1 - clamp(p)) * 18;
  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 70, opacity: o}}>
      <div style={{background: 'rgba(6,20,43,.62)', padding: '18px 40px 22px', borderRadius: 22,
        transform: `scale(${0.6 + 0.4 * p})`, filter: `blur(${blur}px)`, textAlign: 'center',
        border: `3px solid ${CYAN}`, boxShadow: `0 0 40px rgba(73,242,255,.45)`}}>
        {e.lines.map((l, i) => (
          <div key={i} style={{fontFamily: TITLE, fontSize: Math.min(i === 0 ? 86 : 64, 1130 / l.length), whiteSpace: 'nowrap', lineHeight: 1.04, color: i === 0 ? CYAN : '#fff',
            letterSpacing: 2, textTransform: 'uppercase',
            textShadow: i === 0 ? `0 0 18px rgba(73,242,255,.9), 0 0 42px rgba(73,242,255,.55), 0 5px 0 #0A3A55` : '0 4px 0 rgba(0,0,0,.35)'}}>{l}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Badge = ({e, f, fps}) => {
  const ok = e.kind === 'RICHTIG';
  const p = pop(f, fps, e.from * fps);
  const o = out(f, e.to * fps);
  const col = ok ? GREEN : RED;
  return (
    <div style={{position: 'absolute', left: 40, top: 40, opacity: o, transform: `scale(${p}) rotate(${(1 - p) * -10}deg)`, transformOrigin: 'left top',
      display: 'flex', alignItems: 'center', gap: 14, background: col, borderRadius: 60, padding: '10px 30px 10px 12px',
      boxShadow: `0 7px 0 ${ok ? GREEN_D : RED_D}, 0 0 34px ${col}88`, border: '5px solid #fff'}}>
      <svg width="58" height="58" viewBox="0 0 62 62">
        <circle cx="31" cy="31" r="31" fill="#fff" />
        {ok ? <path d="M16 32 L27 43 L47 20" stroke={GREEN_D} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M18 18 L44 44 M44 18 L18 44" stroke={RED_D} strokeWidth="9" fill="none" strokeLinecap="round" />}
      </svg>
      <div style={{fontFamily: TITLE, fontSize: 50, letterSpacing: 2, color: '#fff'}}>{e.kind}</div>
    </div>
  );
};

const Caption = ({e, f, fps}) => {
  const p = pop(f, fps, e.from * fps);
  const o = out(f, e.to * fps);
  const col = e.color === 'red' ? RED : e.color === 'green' ? GREEN : CYAN;
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 54, opacity: o}}>
      <div style={{transform: `translateY(${(1 - p) * 60}px)`, background: NAVY + 'E6', borderRadius: 20, padding: '14px 34px 18px',
        borderBottom: `8px solid ${col}`, maxWidth: 960, textAlign: 'center', textWrap: 'balance', whiteSpace: 'pre-line'}}>
        <div style={{fontFamily: TITLE, fontSize: 60, lineHeight: 1.08, color: '#fff', letterSpacing: 1.5, textTransform: 'uppercase'}}>
          {fest(e.text).split(/(\*[^*]+\*)/).filter(Boolean).map((s, i) => s.startsWith('*')
            ? <span key={i} style={{color: col}}>{s.slice(1, -1)}</span> : <span key={i}>{s}</span>)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// gebogener Pfeil von Anker (+Versatz) in Richtung dx,dy, zeichnet sich auf
const Arrow = ({e, f, fps, meta, W}) => {
  const [ax, ay] = anchor(meta, e.fix ? Math.round(e.from * fps) : f, e.anchor, W);
  const x0 = ax + (e.ox || 0), y0 = ay + (e.oy || 0);
  const x1 = x0 + e.dx, y1 = y0 + e.dy;
  const nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny) || 1;
  const bend = e.bend || 0;
  const cx = (x0 + x1) / 2 + nx / L * bend, cy = (y0 + y1) / 2 + ny / L * bend;
  const start = e.from * fps;
  const draw = clamp((f - start) / (0.45 * fps));
  const o = out(f, e.to * fps);
  const col = e.color === 'red' ? RED : GREEN, dark = e.color === 'red' ? RED_D : GREEN_D;
  // Punkte entlang der Kurve
  const pts = [];
  const n = 40;
  for (let i = 0; i <= n * draw; i++) {
    const t = i / n;
    pts.push([(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1]);
  }
  if (pts.length < 3) return null;
  const d = 'M' + pts.map(p => p.join(',')).join(' L');
  const e1 = pts[pts.length - 1], b = pts[pts.length - 3];
  const ang = Math.atan2(e1[1] - b[1], e1[0] - b[0]);
  const hw = 30, hl = 40;
  const tip = [e1[0] + Math.cos(ang) * hl * 0.6, e1[1] + Math.sin(ang) * hl * 0.6];
  const l = [e1[0] + Math.cos(ang + Math.PI / 2) * hw - Math.cos(ang) * 6, e1[1] + Math.sin(ang + Math.PI / 2) * hw - Math.sin(ang) * 6];
  const r = [e1[0] + Math.cos(ang - Math.PI / 2) * hw - Math.cos(ang) * 6, e1[1] + Math.sin(ang - Math.PI / 2) * hw - Math.sin(ang) * 6];
  const pulse = 1 + 0.04 * Math.sin(f / 4);
  return (
    <svg width={W} height={W} style={{position: 'absolute', opacity: o, filter: `drop-shadow(0 0 14px ${col}aa)`}}>
      <g transform={`translate(${x1} ${y1}) scale(${pulse}) translate(${-x1} ${-y1})`}>
        <path d={d} stroke={dark} strokeWidth={30} fill="none" strokeLinecap="round" />
        <path d={d} stroke={col} strokeWidth={18} fill="none" strokeLinecap="round" />
        <polygon points={`${tip} ${l} ${r}`} fill={col} stroke={dark} strokeWidth="6" strokeLinejoin="round" />
      </g>
    </svg>
  );
};

const Ring = ({e, f, fps, meta, W}) => {
  const [x, y] = anchor(meta, f, e.anchor, W);
  const p = pop(f, fps, e.from * fps);
  const o = out(f, e.to * fps);
  const col = e.color === 'red' ? RED : GREEN;
  const r = (e.r || 60) * p;
  const lx = Math.max(250, Math.min(W - 250, x + (e.lx || 0))), ly = Math.max(70, Math.min(W - 180, y + (e.ly || -110)));
  return (
    <>
      <svg width={W} height={W} style={{position: 'absolute', opacity: o}}>
        <circle cx={x} cy={y} r={r} stroke={col} strokeWidth="9" fill={col + '22'} style={{filter: `drop-shadow(0 0 12px ${col})`}} />
        {e.label && p > 0.6 ? <line x1={x} y1={y - r * Math.sign(y - ly || 1)} x2={lx} y2={ly + (ly < y ? 30 : -30)} stroke={col} strokeWidth="6" opacity={clamp((p - 0.6) * 3)} /> : null}
      </svg>
      {e.label ? (
        <div style={{position: 'absolute', left: lx, top: ly, transform: `translate(-50%,-50%) scale(${p})`, opacity: o,
          background: col, color: '#fff', fontFamily: TITLE, fontSize: 38, letterSpacing: 1.5, padding: '8px 22px 10px', borderRadius: 14,
          border: '4px solid #fff', whiteSpace: 'nowrap', boxShadow: `0 6px 0 ${e.color === 'red' ? RED_D : GREEN_D}`}}>{e.label}</div>
      ) : null}
    </>
  );
};

const BigX = ({e, f, fps, meta, W}) => {
  const [x, y] = anchor(meta, f, e.anchor, W);
  const p = pop(f, fps, e.from * fps);
  const o = out(f, e.to * fps);
  const s = 130 * p;
  const bx = Math.max(110, Math.min(W - 110, x + (e.ox || 0))), by = Math.max(bx < 420 ? 230 : 110, Math.min(W - 300, y + (e.oy || 0))); // nie am Rand, unter dem Schild oder im Text
  const shake = f - e.from * fps < 10 ? Math.sin(f * 2.3) * 6 : 0;
  return (
    <svg width={W} height={W} style={{position: 'absolute', opacity: o}}>
      <g transform={`translate(${bx + shake} ${by}) rotate(${(1 - p) * 40})`} style={{filter: `drop-shadow(0 0 18px ${RED})`}}>
        <path d={`M${-s / 2} ${-s / 2} L${s / 2} ${s / 2} M${s / 2} ${-s / 2} L${-s / 2} ${s / 2}`} stroke="#fff" strokeWidth="44" strokeLinecap="round" />
        <path d={`M${-s / 2} ${-s / 2} L${s / 2} ${s / 2} M${s / 2} ${-s / 2} L${-s / 2} ${s / 2}`} stroke={RED} strokeWidth="28" strokeLinecap="round" />
      </g>
    </svg>
  );
};

// Wischer-Uebergang (Trennlinie, schraeg)
const Wipe = ({e, f, fps}) => {
  const t = (f - e.at * fps) / (0.5 * fps);
  if (t < 0 || t > 1) return null;
  const x = interpolate(t, [0, 1], [-1400, 1400]);
  const col = e.color === 'red' ? RED : e.color === 'green' ? GREEN : CYAN;
  return <div style={{position: 'absolute', top: -300, left: x, width: 260, height: 1700, background: col, transform: 'rotate(18deg)',
    boxShadow: `0 0 80px ${col}`, opacity: 0.9}} />;
};

// Linie durch mehrere Anker (z. B. Knie-Huefte-Schulter), zeichnet sich auf, mit Punkten
const Line = ({e, f, fps, meta, W}) => {
  const pts = e.anchors.map(a => anchor(meta, f, a, W));
  const draw = clamp((f - e.from * fps) / (0.5 * fps));
  const o = out(f, e.to * fps);
  const col = e.color === 'red' ? RED : GREEN;
  const total = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const d = 'M' + pts.map(p => p.join(',')).join(' L');
  const mid = pts[Math.floor(pts.length / 2)];
  const p = pop(f, fps, e.from * fps + 8);
  return (
    <>
      <svg width={W} height={W} style={{position: 'absolute', opacity: o, filter: `drop-shadow(0 0 12px ${col})`}}>
        <path d={d} stroke="#fff" strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total * (1 - draw)} />
        <path d={d} stroke={col} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total * (1 - draw)} />
        {pts.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={13 * clamp(draw * 3 - i)} fill={col} stroke="#fff" strokeWidth="5" />)}
      </svg>
      {e.label ? <div style={{position: 'absolute', left: mid[0] + (e.lx || 0), top: mid[1] + (e.ly || -90), transform: `translate(-50%,-50%) scale(${p})`, opacity: o,
        background: col, color: '#fff', fontFamily: TITLE, fontSize: 38, letterSpacing: 1.5, padding: '8px 22px 10px', borderRadius: 14,
        border: '4px solid #fff', whiteSpace: 'nowrap', boxShadow: `0 6px 0 ${e.color === 'red' ? RED_D : GREEN_D}`}}>{e.label}</div> : null}
    </>
  );
};

const KINDS = {line: Line, title: Title, badge: Badge, caption: Caption, arrow: Arrow, ring: Ring, x: BigX};

export const Uebung = ({id, script, meta}) => {
  const f = useCurrentFrame();
  const {fps, width: W} = useVideoConfig();
  const idx = String(Math.min(meta.frames.length - 1, f)).padStart(4, '0');
  return (
    <AbsoluteFill style={{background: NAVY}}>
      <Img src={`${BASIS}/${id}/frames/${idx}.png`} style={{width: W, height: W}} />
      {script.elements.filter(e => e.type !== 'wipe' && active(f, fps, e)).map((e, i) => {
        const C = KINDS[e.type];
        return <C key={i} e={e} f={f} fps={fps} meta={meta} W={W} />;
      })}
      {script.elements.filter(e => e.type === 'wipe').map((e, i) => <Wipe key={'w' + i} e={e} f={f} fps={fps} />)}
    </AbsoluteFill>
  );
};
