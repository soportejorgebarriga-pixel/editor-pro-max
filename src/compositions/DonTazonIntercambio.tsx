import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {continueRender, delayRender} from "remotion";
import {DT_CAPTIONS as captions} from "./DonTazonIntercambioCaptions";

// Fuentes de marca servidas localmente (Fredoka títulos, Nunito Sans resto)
const FREDOKA = "DT Fredoka";
const NUNITO = "DT Nunito Sans";
const useBrandFonts = () => {
  const [handle] = React.useState(() => delayRender("fuentes Don Tazón"));
  React.useEffect(() => {
    const faces = [
      new FontFace(FREDOKA, `url(${staticFile("assets/dt/Fredoka.woff2")}) format("woff2")`, {weight: "300 700"}),
      new FontFace(NUNITO, `url(${staticFile("assets/dt/NunitoSans.woff2")}) format("woff2")`, {weight: "200 1000"}),
    ];
    Promise.all(faces.map((f) => f.load()))
      .then((loaded) => {
        loaded.forEach((f) => document.fonts.add(f));
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);
};

// Paleta oficial Don Tazón
const C = {
  orange: "#F57E24",
  blue: "#41AACE",
  light: "#E4EDF6",
  slate: "#445D7A",
  coal: "#1F2630",
  white: "#FFFFFF",
};

const FPS = 30;
const s = (sec: number) => Math.round(sec * FPS);

// ---------- Plan de clips (fuente, segundo de inicio, frames en timeline) ----------
type Clip = {src: string; at: number; from: number; to: number};
const CLIPS: Clip[] = [
  {src: "v62", at: 0.0, from: 0, to: 142}, // taza blanca lisa = "cualquier cosa"
  {src: "v61", at: 0.0, from: 142, to: 210}, // anaqueles
  {src: "v63", at: 4.5, from: 210, to: 278}, // anaquel navideño
  {src: "v67", at: 15.5, from: 278, to: 335}, // termo en mano
  {src: "v64", at: 2.0, from: 335, to: 392}, // taza de colores
  {src: "v69", at: 21.5, from: 392, to: 442}, // tazas de personajes
  {src: "v76", at: 4.4, from: 442, to: 492}, // taza de anime
  {src: "v71", at: 13.2, from: 492, to: 543}, // taza robot
  {src: "v74", at: 4.5, from: 543, to: 593}, // tarro dragón
  {src: "v70", at: 1.5, from: 593, to: 643}, // botella calavera de vidrio
  {src: "v66", at: 23.5, from: 643, to: 692}, // taza calavera
  {src: "v65", at: 0.0, from: 692, to: 768}, // fachada "AQUÍ ES"
];
const END_CARD = 768;
export const DT_INTERCAMBIO_FRAMES = 900;

// ---------- Tarjeta de video ----------

const VideoCard: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= END_CARD) return null;
  return (
    <AbsoluteFill style={{background: C.coal}}>
      {CLIPS.map((c) => (
        <Sequence key={c.src + c.from} from={c.from} durationInFrames={c.to - c.from}>
          <ClipInner clip={c} />
        </Sequence>
      ))}
      {/* degradados suaves para legibilidad de títulos y subtítulos */}
      <AbsoluteFill style={{background: "linear-gradient(180deg, rgba(31,38,48,0.45) 0%, rgba(31,38,48,0) 30%, rgba(31,38,48,0) 62%, rgba(31,38,48,0.5) 100%)"}} />
    </AbsoluteFill>
  );
};

const ClipInner: React.FC<{clip: Clip}> = ({clip}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const len = clip.to - clip.from;
  const punch = spring({frame: f, fps, config: {damping: 13, stiffness: 180}});
  const scale = interpolate(punch, [0, 1], [1.12, 1]) * interpolate(f, [0, len], [1, 1.06]);
  const flash = interpolate(f, [0, 4], [0.55, 0], {extrapolateRight: "clamp"});
  return (
    <AbsoluteFill>
      <OffthreadVideo
        src={staticFile(`assets/dt/${clip.src}.mp4`)}
        startFrom={s(clip.at)}
        muted
        style={{width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})`}}
      />
      <AbsoluteFill style={{background: C.white, opacity: clip.from === 0 ? 0 : flash}} />
    </AbsoluteFill>
  );
};

// ---------- Fondo ----------
const Doodle: React.FC<{type: "heart" | "star" | "gift"; x: number; y: number; size: number; delay: number; color: string}> = ({
  type,
  x,
  y,
  size,
  delay,
  color,
}) => {
  const f = useCurrentFrame();
  const bob = Math.sin((f + delay * 10) / 22) * 10;
  const rot = Math.sin((f + delay * 7) / 30) * 8;
  const paths: Record<string, React.ReactNode> = {
    heart: <path d="M50 85 C20 62 8 45 14 30 C20 15 40 12 50 30 C60 12 80 15 86 30 C92 45 80 62 50 85 Z" />,
    star: <path d="M50 10 L61 38 L91 40 L67 58 L75 88 L50 71 L25 88 L33 58 L9 40 L39 38 Z" />,
    gift: (
      <>
        <rect x="16" y="40" width="68" height="48" rx="6" />
        <rect x="10" y="28" width="80" height="14" rx="5" />
        <path d="M50 28 V88 M50 28 C40 10 22 14 30 26 M50 28 C60 10 78 14 70 26" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{position: "absolute", left: x, top: y + bob, transform: `rotate(${rot}deg)`, opacity: 0.55}}
      fill="none"
      stroke={color}
      strokeWidth={6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[type]}
    </svg>
  );
};

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const wave = Math.sin(f / 25) * 18;
  return (
    <AbsoluteFill style={{background: C.light}}>
      <svg width={1080} height={1920} style={{position: "absolute"}}>
        <path
          d={`M0 1560 C 260 ${1500 + wave}, 520 ${1640 - wave}, 1080 ${1540 + wave} L1080 1920 L0 1920 Z`}
          fill={C.blue}
          opacity={0.18}
        />
        <path d={`M0 0 L1080 0 L1080 170 C 760 ${230 + wave}, 340 ${120 - wave}, 0 200 Z`} fill={C.white} opacity={0.7} />
      </svg>
      <Doodle type="heart" x={30} y={250} size={70} delay={0} color={C.blue} />
      <Doodle type="star" x={960} y={330} size={60} delay={3} color={C.orange} />
      <Doodle type="gift" x={30} y={1720} size={90} delay={5} color={C.slate} />
      <Doodle type="star" x={940} y={1740} size={70} delay={8} color={C.blue} />
    </AbsoluteFill>
  );
};

// ---------- Títulos superiores ----------
const Title: React.FC<{
  from: number;
  to: number;
  badge?: string;
  line1: string;
  line2?: string;
}> = ({from, to, badge, line1, line2}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from || frame >= to) return null;
  const f = frame - from + (from === 0 ? 10 : 0);
  const p = spring({frame: f, fps, config: {damping: 12, stiffness: 160}});
  const p2 = spring({frame: f - 6, fps, config: {damping: 12, stiffness: 160}});
  const out = interpolate(frame, [to - 5, to], [1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return (
    <div
      style={{
        position: "absolute",
        top: 250,
        left: 60,
        right: 60,
        height: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 26,
        opacity: out,
      }}
    >
      {badge && (
        <div
          style={{
            width: 118,
            height: 118,
            flexShrink: 0,
            borderRadius: "50%",
            background: C.orange,
            color: C.white,
            fontFamily: FREDOKA,
            fontWeight: 700,
            fontSize: 82,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 10px 0 #C9600F",
            transform: `scale(${p}) rotate(${interpolate(p, [0, 1], [-90, -6])}deg)`,
          }}
        >
          {badge}
        </div>
      )}
      <div
        style={{
          textAlign: badge ? "left" : "center",
          background: "rgba(255,255,255,0.95)",
          borderRadius: 36,
          padding: "18px 34px",
          boxShadow: "0 14px 34px rgba(31,38,48,0.3)",
          transform: `scale(${interpolate(p, [0, 1], [0.8, 1])})`,
        }}
      >
        <div
          style={{
            fontFamily: FREDOKA,
            fontWeight: 700,
            fontSize: 62,
            lineHeight: 1.02,
            color: C.coal,
            transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
            opacity: p,
          }}
        >
          {line1}
        </div>
        {line2 && (
          <div
            style={{
              fontFamily: FREDOKA,
              fontWeight: 700,
              fontSize: 62,
              lineHeight: 1.05,
              color: C.orange,
              transform: `translateY(${interpolate(p2, [0, 1], [40, 0])}px)`,
              opacity: Math.max(0, p2),
            }}
          >
            {line2}
          </div>
        )}
      </div>
    </div>
  );
};

// ---------- Íconos ----------
const Icon: React.FC<{name: "cup" | "termo" | "star" | "spark" | "heart" | "chat"; size: number; color: string}> = ({
  name,
  size,
  color,
}) => {
  const p: Record<string, React.ReactNode> = {
    cup: (
      <>
        <path d="M18 38 H70 V62 C70 78 58 88 44 88 C30 88 18 78 18 62 Z" />
        <path d="M70 46 C86 44 88 68 70 68" />
        <path d="M34 14 C28 22 40 24 34 32 M50 14 C44 22 56 24 50 32" />
      </>
    ),
    termo: (
      <>
        <rect x="32" y="26" width="36" height="64" rx="10" />
        <rect x="36" y="10" width="28" height="16" rx="4" />
        <path d="M32 46 H68" />
      </>
    ),
    star: <path d="M50 10 L61 38 L91 40 L67 58 L75 88 L50 71 L25 88 L33 58 L9 40 L39 38 Z" />,
    spark: <path d="M50 8 C54 36 64 46 92 50 C64 54 54 64 50 92 C46 64 36 54 8 50 C36 46 46 36 50 8 Z" />,
    heart: <path d="M50 85 C20 62 8 45 14 30 C20 15 40 12 50 30 C60 12 80 15 86 30 C92 45 80 62 50 85 Z" />,
    chat: (
      <>
        <path d="M50 12 C26 12 10 28 10 48 C10 58 14 66 20 72 L16 90 L36 82 C40 83 45 84 50 84 C74 84 90 68 90 48 C90 28 74 12 50 12 Z" />
        <path d="M34 42 C36 54 46 62 60 64 L66 58 L58 52 L54 56 C48 54 44 50 42 44 L46 40 L40 32 Z" fill="currentColor" stroke="none" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" style={{color}}>
      {p[name]}
    </svg>
  );
};

// ---------- Sticker sobre la tarjeta ----------
const Sticker: React.FC<{from: number; to: number; text: string; icons: Array<"cup" | "termo" | "star" | "spark" | "heart">; y?: number; tilt?: number}> = ({
  from,
  to,
  text,
  icons,
  y = 500,
  tilt = -4,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from || frame >= to) return null;
  const p = spring({frame: frame - from, fps, config: {damping: 10, stiffness: 170}});
  const out = interpolate(frame, [to - 5, to], [1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return (
    <div style={{position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: out}}>
      <div
        style={{
          background: C.white,
          borderRadius: 999,
          padding: "18px 40px",
          display: "flex",
          alignItems: "center",
          gap: 16,
          boxShadow: "0 14px 30px rgba(31,38,48,0.28)",
          border: `5px solid ${C.blue}`,
          transform: `scale(${p}) rotate(${tilt}deg)`,
        }}
      >
        {icons.map((i, k) => (
          <Icon key={k} name={i} size={64} color={C.blue} />
        ))}
        <span style={{fontFamily: FREDOKA, fontWeight: 700, fontSize: 56, color: C.coal}}>{text}</span>
      </div>
    </div>
  );
};

// ---------- Sello del gancho ----------
const Stamp: React.FC<{from: number; to: number}> = ({from, to}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from || frame >= to) return null;
  const p = spring({frame: frame - from, fps, config: {damping: 9, stiffness: 220}});
  const out = interpolate(frame, [to - 5, to], [1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return (
    <AbsoluteFill style={{alignItems: "center", top: 820, height: 420, opacity: out}}>
      <div
        style={{
          transform: `scale(${interpolate(p, [0, 1], [2.2, 1])}) rotate(-8deg)`,
          opacity: Math.min(1, p * 1.5),
          border: `12px solid ${C.orange}`,
          borderRadius: 30,
          padding: "16px 36px",
          background: "rgba(255,255,255,0.93)",
          textAlign: "center",
          boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
        }}
      >
        <div style={{fontFamily: FREDOKA, fontWeight: 700, fontSize: 70, color: C.coal, lineHeight: 1}}>NO COMPRES</div>
        <div style={{fontFamily: FREDOKA, fontWeight: 700, fontSize: 70, color: C.orange, lineHeight: 1.05}}>CUALQUIER COSA</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Subtítulos (voz en off) ----------
type Cap = {text: string; startMs: number; endMs: number; line: number};
const KEY = new Set(["cualquier", "secreto", "gusta", "café", "taza", "termo", "universo", "curiosas", "decorativo", "Tazón", "gastar", "videojuego"]);

const pages: Cap[][] = (() => {
  const out: Cap[][] = [];
  let cur: Cap[] = [];
  (captions as Cap[]).forEach((c, i, arr) => {
    cur.push(c);
    const next = arr[i + 1];
    const brk = !next || next.line !== c.line || cur.length >= 3 || (next.startMs - c.endMs > 250 && cur.length >= 2);
    if (brk) {
      out.push(cur);
      cur = [];
    }
  });
  return out;
})();

const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const ms = (frame / FPS) * 1000;
  if (frame >= END_CARD) return null;
  const page = pages.find((p, i) => {
    const end = pages[i + 1] ? Math.min(pages[i + 1][0].startMs, p[p.length - 1].endMs + 400) : p[p.length - 1].endMs + 400;
    return ms >= p[0].startMs - 40 && ms < end;
  });
  if (!page) return null;
  return (
    <div style={{position: "absolute", top: 1360, left: 80, right: 200, display: "flex", justifyContent: "center", flexWrap: "nowrap", gap: 18}}>
      {page.filter((w) => ms >= w.startMs - 40).map((w, i) => {
        const active = true;
        const isKey = KEY.has(w.text);
        const pop = interpolate(ms, [w.startMs - 40, w.startMs + 80], [0.85, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
        return (
          <span
            key={i}
            style={{
              fontFamily: NUNITO,
              fontWeight: 900,
              fontSize: 70,
              color: isKey ? C.orange : C.white,
              WebkitTextStroke: `10px ${C.coal}`,
              paintOrder: "stroke fill",
              opacity: active ? 1 : 0,
              transform: `scale(${active ? pop : 0.85}) translateY(${active ? 0 : 12}px)`,
              display: "inline-block",
              textShadow: "0 6px 14px rgba(0,0,0,0.35)",
              whiteSpace: "nowrap",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

// ---------- Cortinilla final ----------
const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - END_CARD;
  if (f < 0) return null;
  const wipe = interpolate(f, [0, 10], [0, 1], {extrapolateRight: "clamp"});
  const logo = spring({frame: f - 4, fps, config: {damping: 10, stiffness: 120}});
  const txt = spring({frame: f - 12, fps, config: {damping: 14, stiffness: 140}});
  const btn = spring({frame: f - 20, fps, config: {damping: 9, stiffness: 160}});
  const follow = spring({frame: f - 30, fps, config: {damping: 12, stiffness: 160}});
  const pulse = 1 + Math.max(0, Math.sin((f - 30) / 6)) * 0.04 * (f > 30 ? 1 : 0);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{clipPath: `circle(${wipe * 120}% at 50% 50%)`}}>
        <Background />
      </AbsoluteFill>
      <AbsoluteFill style={{alignItems: "center"}}>
        {/* Logo: archivo original, sin alteraciones; aire > 15 % */}
        <div style={{marginTop: 300, padding: 70, transform: `scale(${logo})`}}>
          <Img src={staticFile("assets/dt/logo_dontazon.png")} style={{width: 560, height: 560, display: "block"}} />
        </div>
        <div
          style={{
            fontFamily: FREDOKA,
            fontWeight: 700,
            fontSize: 70,
            color: C.coal,
            textAlign: "center",
            lineHeight: 1.08,
            marginTop: -10,
            opacity: txt,
            transform: `translateY(${interpolate(txt, [0, 1], [30, 0])}px)`,
          }}
        >
          Dinos tu presupuesto
          <br />
          <span style={{color: C.orange}}>y qué le gusta</span>
        </div>
        <div
          style={{
            marginTop: 50,
            background: C.orange,
            borderRadius: 999,
            padding: "26px 56px",
            display: "flex",
            alignItems: "center",
            gap: 18,
            boxShadow: "0 12px 0 #C9600F",
            transform: `scale(${btn * pulse})`,
          }}
        >
          <Icon name="chat" size={66} color={C.white} />
          <span style={{fontFamily: NUNITO, fontWeight: 900, fontSize: 50, color: C.white}}>Escríbenos por WhatsApp</span>
        </div>
        <div
          style={{
            marginTop: 46,
            display: "flex",
            alignItems: "center",
            gap: 18,
            opacity: follow,
            transform: `translateY(${interpolate(follow, [0, 1], [20, 0])}px)`,
          }}
        >
          <span style={{fontFamily: NUNITO, fontWeight: 800, fontSize: 36, color: C.slate}}>Morelia, Michoacán</span>
          <span
            style={{
              fontFamily: NUNITO,
              fontWeight: 800,
              fontSize: 32,
              color: C.white,
              background: C.blue,
              borderRadius: 14,
              padding: "8px 26px",
            }}
          >
            Seguir
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- Composición ----------
export const DonTazonIntercambio: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.light}}>
      <VideoCard />

      {/* Gancho */}
      <Title from={0} to={142} line1="¿Te tocó alguien" line2="que casi no conoces?" />
      <Stamp from={s(3.1)} to={142} />

      {/* El secreto */}
      <Title from={142} to={278} line1="El secreto para ganar" line2="cualquier intercambio" />
      <Sticker from={s(7.6)} to={278} text="Piensa en lo que le gusta" icons={["heart"]} y={500} />

      {/* 1. Café */}
      <Title from={278} to={392} badge="1" line1="¿Le encanta el café?" line2="Taza o termo" />
      <Sticker from={s(11.4)} to={392} text="Original" icons={["cup", "termo"]} y={500} tilt={4} />

      {/* 2. Personajes */}
      <Title from={392} to={543} badge="2" line1="¿Fan de una peli" line2="o videojuego?" />
      <Sticker from={s(16.5)} to={543} text="Algo de su universo" icons={["star"]} y={500} />

      {/* 3. Curioso */}
      <Title from={543} to={692} badge="3" line1="¿Le gusta" line2="lo curioso?" />
      <Sticker from={s(20.2)} to={692} text="Que no ha visto en ningún lado" icons={["spark"]} y={500} tilt={3} />

      {/* Cierre */}
      <Title from={692} to={END_CARD} line1="Dinos cuánto quieres gastar" line2="y te ayudamos" />

      <Subtitles />
      <EndCard />

      <Audio src={staticFile("assets/dt/voz_DT_intercambio.wav")} />
      <Audio src={staticFile("assets/dt/sfx_DT_intercambio.wav")} volume={0.5} />
    </AbsoluteFill>
  );
};
