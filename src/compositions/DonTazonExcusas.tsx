import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Reel "¿Por qué compras en Don Tazón?" — tipografía cinética al ritmo (120 BPM = 15 frames por tiempo)
const FREDOKA = "DT Fredoka";
const NUNITO = "DT Nunito Sans";
const EMOJI = "'Noto Color Emoji'";
const C = {orange: "#F57E24", blue: "#41AACE", light: "#E4EDF6", slate: "#445D7A", coal: "#1F2630", white: "#FFFFFF"};

const useBrandFonts = () => {
  const [handle] = React.useState(() => delayRender("fuentes Don Tazón"));
  React.useEffect(() => {
    const faces = [
      new FontFace(FREDOKA, `url(${staticFile("assets/dt/Fredoka.woff2")}) format("woff2")`, {weight: "300 700"}),
      new FontFace(NUNITO, `url(${staticFile("assets/dt/NunitoSans.woff2")}) format("woff2")`, {weight: "200 1000"}),
    ];
    Promise.all(faces.map((f) => f.load()))
      .then((l) => {
        l.forEach((f) => document.fonts.add(f));
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);
};

type Beat = {
  from: number;
  to: number;
  src: string;
  at: number;
  rate?: number;
  label?: string;
  words: string[];
  accent: number[]; // índices de palabras en naranja
  emoji?: string;
};

const BEATS: Beat[] = [
  {from: 0, to: 48, src: "v75", at: 8.5, rate: 1.4, words: ["¿Por", "qué", "compras", "en", "Don", "Tazón?"], accent: [4, 5]},
  {from: 48, to: 108, src: "v64", at: 15.0, label: "EXCUSA #1", words: ["Porque", "es", "su", "cumpleaños"], accent: [3], emoji: "🎂"},
  {from: 108, to: 168, src: "v67", at: 24.6, label: "EXCUSA #2", words: ["Porque", "me", "lo", "merezco"], accent: [3], emoji: "💅"},
  {from: 168, to: 228, src: "v77", at: 10.0, label: "EXCUSA #3", words: ["Porque", "me", "ascendieron"], accent: [2], emoji: "💼"},
  {from: 228, to: 288, src: "v63", at: 9.0, label: "EXCUSA #4", words: ["Para", "el", "intercambio"], accent: [2], emoji: "🎁"},
  {from: 288, to: 405, src: "v65", at: 0.8, rate: 1.5, label: "EXCUSA #5", words: ["Porque", "se", "me", "olvidó", "y", "es", "mañana"], accent: [6], emoji: "😅"},
];
const CLOSE = 405;
export const DT_EXCUSAS_FRAMES = 540;

// ---------- Video a pantalla completa con golpe de zoom ----------
const Shot: React.FC<{b: Beat}> = ({b}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const len = b.to - b.from;
  const punch = spring({frame: f, fps, config: {damping: 12, stiffness: 200}});
  const beatPunch = f >= 30 ? spring({frame: f - 30, fps, config: {damping: 10, stiffness: 260}}) : 1;
  const scale = interpolate(punch, [0, 1], [1.25, 1.04]) * interpolate(beatPunch, [0, 1], [1.07, 1]) * interpolate(f, [0, len], [1, 1.05]);
  const rot = interpolate(punch, [0, 1], [b.from % 120 === 48 ? -3 : 3, 0]);
  const flash = interpolate(f, [0, 5], [0.7, 0], {extrapolateRight: "clamp"});
  return (
    <AbsoluteFill style={{overflow: "hidden", background: C.coal}}>
      <OffthreadVideo
        src={staticFile(`assets/dt/${b.src}.mp4`)}
        startFrom={Math.round(b.at * fps)}
        playbackRate={b.rate ?? 1}
        muted
        style={{width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale}) rotate(${rot}deg)`}}
      />
      <AbsoluteFill style={{background: "linear-gradient(180deg, rgba(31,38,48,0.55) 0%, rgba(31,38,48,0.15) 40%, rgba(31,38,48,0) 60%)"}} />
      <AbsoluteFill style={{background: C.white, opacity: b.from === 0 ? 0 : flash}} />
    </AbsoluteFill>
  );
};

// ---------- Frase cinética: palabra por palabra ----------
const Phrase: React.FC<{b: Beat}> = ({b}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const isHook = b.from === 0;
  const step = isHook ? 5 : 4;
  const size = isHook ? 104 : b.words.length > 5 ? 84 : 96;
  const out = interpolate(f, [b.to - b.from - 4, b.to - b.from], [1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const labelP = spring({frame: f, fps, config: {damping: 12, stiffness: 180}});
  const allIn = (b.words.length - 1) * step + 2;
  const emojiP = spring({frame: f - allIn - 2, fps, config: {damping: 8, stiffness: 180}});
  return (
    <AbsoluteFill style={{opacity: out}}>
      {b.label && (
        <div style={{position: "absolute", top: 270, left: 0, right: 0, display: "flex", justifyContent: "center"}}>
          <div
            style={{
              fontFamily: NUNITO,
              fontWeight: 900,
              fontSize: 40,
              letterSpacing: 3,
              color: C.white,
              background: C.blue,
              padding: "10px 30px",
              borderRadius: 999,
              transform: `translateY(${interpolate(labelP, [0, 1], [-60, 0])}px)`,
              opacity: labelP,
            }}
          >
            {b.label}
          </div>
        </div>
      )}
      <div
        style={{
          position: "absolute",
          top: isHook ? 560 : 360,
          left: 70,
          right: 70,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          columnGap: 22,
          rowGap: 4,
        }}
      >
        {b.words.map((w, i) => {
          const ff = isHook ? f + 50 : f; // el gancho ya está completo en el primer cuadro (portada)
          const p = spring({frame: ff - i * step, fps, config: {damping: 9, stiffness: 240}});
          if (ff < i * step) return null;
          const accent = b.accent.includes(i);
          return (
            <span
              key={i}
              style={{
                fontFamily: FREDOKA,
                fontWeight: 700,
                fontSize: size,
                lineHeight: 1.08,
                color: accent ? C.white : C.coal,
                background: accent ? C.orange : C.white,
                padding: "2px 22px 8px",
                borderRadius: 22,
                boxShadow: "0 12px 28px rgba(0,0,0,0.3)",
                transform: `scale(${interpolate(p, [0, 1], [1.8, 1])}) rotate(${accent ? -3 : i % 2 ? 1.5 : -1.5}deg)`,
                opacity: Math.min(1, p * 2),
                display: "inline-block",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
      {b.emoji && (
        <div
          style={{
            position: "absolute",
            top: b.words.length > 5 ? 650 : 600,
            right: 110,
            fontFamily: EMOJI,
            fontSize: 150,
            transform: `scale(${Math.max(0, emojiP)}) rotate(${interpolate(emojiP, [0, 1], [-40, 10])}deg)`,
          }}
        >
          {b.emoji}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- Barra de progreso de excusas ----------
const Dots: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 48 || f >= CLOSE) return null;
  const idx = Math.min(4, Math.floor((f - 48) / 60));
  return (
    <div style={{position: "absolute", top: 1360, left: 0, right: 200, display: "flex", justifyContent: "center", gap: 18, paddingLeft: 100}}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={{
            width: i === idx ? 64 : 22,
            height: 22,
            borderRadius: 11,
            background: i <= idx ? C.orange : "rgba(255,255,255,0.75)",
            boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
          }}
        />
      ))}
    </div>
  );
};

// ---------- Cierre ----------
const Close: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - CLOSE;
  if (f < 0) return null;
  const wipe = interpolate(f, [0, 9], [0, 1], {extrapolateRight: "clamp"});
  const q1 = spring({frame: f - 3, fps, config: {damping: 10, stiffness: 200}});
  const q2 = spring({frame: f - 9, fps, config: {damping: 10, stiffness: 200}});
  const logo = spring({frame: f - 40, fps, config: {damping: 11, stiffness: 140}});
  const cta = spring({frame: f - 52, fps, config: {damping: 10, stiffness: 160}});
  const emojis = ["🎂", "💅", "💼", "🎁", "😅"];
  const wob = (k: number) => Math.sin((f + k * 6) / 5) * 8;
  return (
    <AbsoluteFill style={{background: C.light, clipPath: `circle(${wipe * 120}% at 50% 40%)`}}>
      <svg width={1080} height={1920} style={{position: "absolute"}}>
        <path d={`M0 1580 C 300 ${1520 + wob(1)}, 640 ${1660 - wob(2)}, 1080 ${1560 + wob(3)} L1080 1920 L0 1920 Z`} fill={C.blue} opacity={0.18} />
      </svg>
      <AbsoluteFill style={{alignItems: "center"}}>
        <div style={{marginTop: 290, textAlign: "center"}}>
          <div style={{fontFamily: FREDOKA, fontWeight: 700, fontSize: 104, color: C.coal, lineHeight: 1, transform: `scale(${q1})`}}>¿Y tú cuál</div>
          <div
            style={{
              display: "inline-block",
              marginTop: 14,
              fontFamily: FREDOKA,
              fontWeight: 700,
              fontSize: 104,
              color: C.white,
              background: C.orange,
              borderRadius: 26,
              padding: "0 30px 10px",
              transform: `scale(${q2}) rotate(-3deg)`,
            }}
          >
            excusa usas
          </div>
          <div style={{marginTop: 18, fontFamily: FREDOKA, fontWeight: 700, fontSize: 84, color: C.coal, lineHeight: 1, transform: `scale(${q2})`}}>
            esta Navidad? <span style={{fontFamily: EMOJI}}>🎄</span>
          </div>
        </div>
        <div style={{display: "flex", gap: 26, marginTop: 50}}>
          {emojis.map((e, i) => {
            const p = spring({frame: f - 16 - i * 4, fps, config: {damping: 8, stiffness: 200}});
            return (
              <span key={i} style={{fontFamily: EMOJI, fontSize: 96, transform: `scale(${p}) translateY(${f > 40 ? wob(i) : 0}px)`, display: "inline-block"}}>
                {e}
              </span>
            );
          })}
        </div>
        {/* Logo original, sin alteraciones, con aire de seguridad */}
        <div style={{marginTop: 40, padding: 50, transform: `scale(${logo})`}}>
          <Img src={staticFile("assets/dt/logo_dontazon.png")} style={{width: 420, height: 420, display: "block"}} />
        </div>
        <div
          style={{
            marginTop: -10,
            background: C.orange,
            color: C.white,
            fontFamily: NUNITO,
            fontWeight: 900,
            fontSize: 48,
            borderRadius: 999,
            padding: "22px 50px",
            boxShadow: "0 10px 0 #C9600F",
            transform: `scale(${cta})`,
          }}
        >
          Cuéntanos en comentarios <span style={{fontFamily: EMOJI}}>👇</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const DonTazonExcusas: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.coal}}>
      {BEATS.map((b) => (
        <Sequence key={b.from} from={b.from} durationInFrames={b.to - b.from}>
          <Shot b={b} />
          <Phrase b={b} />
        </Sequence>
      ))}
      <Dots />
      <Close />
      <Audio src={staticFile("assets/dt/sfx_DT_excusas.wav")} volume={0.45} />
      <Audio src={staticFile("assets/dt/voz_DT_excusas.wav")} volume={1} />
      {/* Música: se agrega aquí si se aprueba (assets/dt/musica_DT_excusas.mp3) */}
    </AbsoluteFill>
  );
};
