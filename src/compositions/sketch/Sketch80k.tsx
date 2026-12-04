import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  Easing,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {Audio, Video} from "@remotion/media";
import {loadFont} from "@remotion/fonts";
import {ANTON_WOFF2} from "../vlogFonts";
import {DMSANS_BOLD} from "./dmSans";

// Estilo 1 (Jorge): Anton + DM Sans, navy box subtitles, one gold accent per screen.
loadFont({family: "S1Anton", url: ANTON_WOFF2, format: "woff2"});
loadFont({family: "S1DMSans", url: DMSANS_BOLD, format: "truetype", weight: "700"});
const ANTON = "S1Anton";
const DMS = "S1DMSans";

const GREEN = "#1D9E75";
export const NAVY = "#0E2A3B";
const GOLD = "#F2C14E";
const WHITE = "#F7F4EE";

const FPS = 30;
const f = (s: number) => Math.round(s * FPS);
const A = (n: string) => staticFile(`assets/sketch12/${n}`);
const ease = Easing.bezier(0.16, 1, 0.3, 1); // fast start, soft stop, no bounce

export const BASE_SECONDS = 61.41;
const END_SECONDS = 3.2;
// Blooper (interrupción para la foto) inserted in B&W right after "no tienes que hacer eso".
export const SPLIT = 42.67; // base time where the blooper goes
const BL_FRAMES = 638; // blooper.mp4: llegada + petición, espera en x6, "les tomo otra", x6, regreso y remate
const BL = BL_FRAMES / 30;
/** base-timeline seconds → final-timeline seconds */
// The interruption now plays at the very end (after the closing card), so the
// main timeline is no longer shifted.
const T = (t: number) => t;
/** start of the B&W interruption, in seconds of the final timeline */
const BL_START = (Math.round(BASE_SECONDS * 30) + Math.round(END_SECONDS * 30)) / 30;
export const SKETCH80K_DURATION = Math.round(BASE_SECONDS * 30) + Math.round(END_SECONDS * 30) + BL_FRAMES;

// ---------------------------------------------------------------------------
// Edited timeline → source time (cuts at 1.07x). Used to follow the camera's
// own zoom with the punch-in crop.
// ---------------------------------------------------------------------------
const RATE = 1.07;
const MAP: [number, number, number][] = [
  [9.87, 12.16, 0],
  [12.88, 16.85, 2.14],
  [17.13, 18.6, 5.85],
  [19.12, 24.09, 7.22],
  [24.39, 26.16, 11.86],
  [26.47, 34.43, 13.52],
  [34.95, 46.05, 20.96],
  [46.29, 47.21, 31.33],
  [48.13, 53.74, 32.19],
  [54.39, 58.05, 37.43],
  [58.45, 60.4, 40.85],
  [125.76, 140.7, 42.67],
  [141.01, 146.11, 56.63],
];
const toSource = (t: number) => {
  let seg = MAP[0];
  for (const m of MAP) if (t >= m[2]) seg = m;
  return seg[0] + (t - seg[2]) * RATE;
};

// Crop keyframes in SOURCE time: [t, scale, cx, cy] — heads land ~y 700.
const CROP: [number, number, number, number][] = [
  [9.8, 2.3, 0.53, 0.663],
  [20, 2.3, 0.43, 0.601],
  [28, 2.0, 0.46, 0.521],
  [36, 1.7, 0.44, 0.546],
  [44, 1.4, 0.48, 0.574],
  [60.5, 1.35, 0.5, 0.576],
  [125.7, 1.3, 0.52, 0.472],
  [140, 1.3, 0.48, 0.532],
  [146.2, 1.3, 0.48, 0.532],
];
const cropAt = (src: number) => {
  let i = 0;
  while (i < CROP.length - 2 && src > CROP[i + 1][0]) i++;
  const [t0, s0, x0, y0] = CROP[i];
  const [t1, s1, x1, y1] = CROP[i + 1];
  // no interpolation across the big jump (60.5 → 125.7)
  const p = t1 - t0 > 30 ? (src >= t1 ? 1 : 0) : Math.max(0, Math.min(1, (src - t0) / (t1 - t0)));
  return {s: s0 + (s1 - s0) * p, cx: x0 + (x1 - x0) * p, cy: y0 + (y1 - y0) * p};
};

// Framing per stretch (edited time): who is speaking → closer shot on them.
// side: -1 = amigo (izquierda, chamarra), +1 = Jorge (derecha, camisa blanca), 0 = two-shot.
type Shot = {t: number; side: -1 | 0 | 1; close: number};
const SHOTS: Shot[] = [
  {t: 0, side: 0, close: 1},
  {t: 2.1, side: -1, close: 1.15},
  {t: 4.7, side: 1, close: 1.15},
  {t: 6.0, side: -1, close: 1.2},
  {t: 11.9, side: 1, close: 1.15},
  {t: 13.56, side: -1, close: 1.2},
  {t: 16.7, side: 1, close: 1.15},
  {t: 19.5, side: 0, close: 1},
  {t: 21.8, side: 1, close: 1.2},
  {t: 24.4, side: 0, close: 1.05},
  {t: 28.42, side: 1, close: 1.28}, // zoom de golpe: "Tú hiciste algo para estar más cómodo"
  {t: 31.34, side: 1, close: 1.4}, // zoom de golpe: "¿Cómo los vas a recuperar?"
  {t: 32.24, side: -1, close: 1.2},
  {t: 35.0, side: 0, close: 1.05},
  {t: 37.44, side: 1, close: 1.18},
  {t: 40.84, side: 0, close: 1.0},
  {t: 42.74, side: -1, close: 1.3}, // zoom de golpe: "¿Cómo puedo aprender a invertir?"
  {t: 44.24, side: 1, close: 1.15},
  {t: 47.8, side: 0, close: 1.0},
  {t: 51.0, side: 1, close: 1.18},
  {t: 54.3, side: 0, close: 1.05},
  {t: 56.74, side: -1, close: 1.15},
  {t: 57.84, side: 1, close: 1.2},
];
const HARD = new Set([28.42, 31.34, 42.74]);

const shotAt = (t: number) => {
  let i = 0;
  while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t) i++;
  return {shot: SHOTS[i], start: SHOTS[i].t, end: SHOTS[i + 1]?.t ?? BASE_SECONDS};
};

const Footage: React.FC<{offset?: number}> = ({offset = 0}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS + offset;
  const src = toSource(t);
  const c = cropAt(src);
  const {shot, start, end} = shotAt(t);
  const local = t - start;
  // zoom de golpe (0.14 s) on the marked lines, otherwise a cut; plus slow push-in
  const punch = HARD.has(start) ? interpolate(local, [0, 0.14], [1 / 1.22, 1], {extrapolateRight: "clamp", easing: ease}) : 1;
  const slow = 1 + 0.06 * Math.min(1, local / Math.max(1, end - start));
  const scale = c.s * shot.close * punch * slow;
  const cx = c.cx + shot.side * 0.055 * (shot.close > 1 ? 1 : 0);
  const blur = HARD.has(start) ? interpolate(local, [0, 0.14], [6, 0], {extrapolateRight: "clamp"}) : 0;
  // translate so (cx, cy) lands at frame centre
  const tx = (0.5 - cx) * 100;
  const ty = (0.5 - c.cy) * 100;
  return (
    <AbsoluteFill style={{overflow: "hidden", backgroundColor: "black"}}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale}) translate(${tx}%, ${ty}%)`,
          transformOrigin: "50% 50%",
          filter: `contrast(1.06) saturate(1.1)${blur ? ` blur(${blur}px)` : ""}`,
        }}
      >
        <Video src={A("base.mp4")} muted trimBefore={f(offset)} style={{width: "100%", height: "100%", objectFit: "cover"}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Interrupción (blooper): wide shot in black & white so the couple asking for the photo is visible. */
const FF: [number, number][] = [
  [7.757, 9.274],
  [11.517, 13.133],
];
const Blooper: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame / FPS;
  const scale = 1.06 * (1 + 0.03 * (local / BL));
  const ty = (0.5 - 0.56) * 100;
  const ff = FF.find(([x, y]) => local >= x && local < y);
  const label = interpolate(local, [0.25, 0.6, 7.4, 7.75], [0, 1, 1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const labelX = interpolate(local, [0.25, 0.6], [-40, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  return (
    <AbsoluteFill style={{overflow: "hidden", backgroundColor: "black"}}>
      <AbsoluteFill style={{transform: `scale(${scale}) translate(0%, ${ty}%)`, filter: "grayscale(1) contrast(1.18) brightness(1.03)"}}>
        <Video src={A("blooper.mp4")} muted style={{width: "100%", height: "100%", objectFit: "cover"}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)"}} />
      {/* rótulo: por qué los interrumpen */}
      <div style={{position: "absolute", left: 80, top: 270, display: "flex", gap: 20, opacity: label, transform: `translateX(${labelX}px)`}}>
        <div style={{width: 10, background: GREEN, borderRadius: 5}} />
        <div>
          <div style={{fontFamily: ANTON, fontSize: 86, color: WHITE, lineHeight: 1.02, textShadow: "0 4px 18px rgba(0,0,0,0.6)"}}>PAUSA: NOS PIDIERON</div>
          <div style={{fontFamily: ANTON, fontSize: 86, color: WHITE, lineHeight: 1.02, textShadow: "0 4px 18px rgba(0,0,0,0.6)"}}>TOMARLES UNA FOTO</div>
        </div>
      </div>
      {/* cámara rápida */}
      {ff ? (
        <div style={{position: "absolute", left: 80, top: 270, fontFamily: ANTON, fontSize: 96, color: WHITE, textShadow: "0 4px 18px rgba(0,0,0,0.6)", opacity: 0.5 + 0.5 * Math.abs(Math.sin(local * 6))}}>
          ▶▶ X6
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const FadeOut: React.FC<{frames: number; dur: number}> = ({frames, dur}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [dur - frames, dur - 1], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return <AbsoluteFill style={{backgroundColor: "black", opacity: o}} />;
};

const BLOOPER_LINES = (): Line[] => [
  L(0.1, "¡Tenemos que hacer", [0.1, 0.63, 0.84]),
  L(1.19, "una pausa!", [1.19, 1.41], "pausa!"),
  L(2.9, "¡Les tomamos la foto!", [2.9, 3.1, 3.4, 3.55], "foto!"),
  L(5.5, "No, no, no", [5.5, 6.0, 6.9]),
  L(9.4, "Les voy a tomar otra", [9.4, 9.6, 9.75, 9.85, 10.1]),
  L(10.4, "para que salgan las dos", [10.4, 10.55, 10.7, 10.95, 11.1], "dos"),
  L(14.9, "No, no, de nada", [14.9, 15.2, 15.6, 15.8]),
  L(16.4, "¡Cuídense!", [16.4]),
  L(17.4, "Eh, bueno…", [17.4, 17.7]),
  L(19.1, "Son cosas que pasan", [19.1, 19.3, 19.6, 19.8]),
  L(20.0, "en Guate", [20.0, 20.2], "Guate"),
].map((l) => ({...l, t: l.t + BL_START, ws: l.ws.map((w) => ({...w, t: w.t + BL_START}))}));

// ---------------------------------------------------------------------------
// Subtitles (Estilo 1): phrase groups of words, DM Sans 68 in a navy box,
// keyword in Anton 88 that lights gold when spoken. Max 760 px, one line.
// ---------------------------------------------------------------------------
type W = {w: string; t: number; key?: boolean};
const words = (s: string, times: number[], keys: string[] = []): W[] =>
  s.split(" ").map((w, i) => ({w, t: times[i], key: keys.includes(w)}));

// Each line: [start, words with times]. Times from the word-level transcript of the edited cut.
type Line = {t: number; ws: W[]; noGold?: boolean};
const L = (t: number, text: string, times: number[], key?: string, noGold?: boolean): Line => ({
  t,
  ws: words(text, times, key ? [key] : []),
  noGold,
});

const LINES: Line[] = [
  L(0.03, "Te iba a preguntar", [0.03, 0.06, 0.15, 0.22], undefined, true),
  L(0.46, "qué hiciste con los", [0.46, 0.58, 0.79, 0.88], undefined, true),
  L(0.97, "$80,000 que me dijiste", [0.97, 1.59, 1.69, 1.78], "$80,000", true),
  L(2.1, "Pues invertirlos,", [2.1, 2.34], undefined, true),
  L(3.13, "los invertí en el negocio", [3.13, 3.31, 3.8, 3.91, 4.03], "negocio"),
  L(4.7, "¿En serio? ¿Qué hiciste?", [4.7, 4.8, 5.06, 5.23]),
  L(6.0, "Compré una computadora,", [6.0, 6.42, 6.6], "computadora,"),
  L(7.47, "una silla gamer", [7.47, 7.65, 8.06], "gamer"),
  L(8.51, "para estar cómodo ahí", [8.51, 8.72, 9.0, 9.46], "cómodo"),
  L(9.74, "trabajando y además", [9.74, 10.4, 10.47]),
  L(10.81, "remodelé la oficina", [10.81, 11.26, 11.36], "oficina"),
  L(11.9, "¿Pero y eso cuándo", [11.9, 12.05, 12.08, 12.19]),
  L(12.48, "te va a generar dinero?", [12.48, 12.51, 12.58, 12.61, 13.18], "dinero?"),
  L(13.56, "No, pues hay que invertir", [13.56, 13.7, 13.85, 13.96, 14.07], "invertir"),
  L(14.5, "Acuérdate que para", [14.5, 14.96, 15.1]),
  L(15.29, "crecer hay que invertir", [15.29, 15.57, 15.71, 15.85], "crecer"),
  L(16.7, "O sea, está bien invertir,", [16.7, 16.84, 16.88, 17.12, 17.31]),
  L(17.81, "pero solamente en", [17.81, 18.06, 18.52]),
  L(18.61, "comodidades o cosas", [18.61, 19.19, 19.24], "comodidades"),
  L(19.53, "estéticas no te va a", [19.53, 20.0, 20.12, 20.24, 20.36], "estéticas"),
  L(20.45, "funcionar para todos", [20.45, 20.98, 21.23]),
  L(21.8, "Tienes que invertir", [21.8, 22.18, 22.3]),
  L(22.79, "en cosas que le van a", [22.79, 22.86, 23.26, 23.31, 23.38, 23.5]),
  L(23.58, "generar mayor utilidad", [23.58, 23.86, 24.44], "utilidad"),
  L(25.0, "a tu negocio,", [25.0, 25.05, 25.27]),
  L(25.65, "mayor venta,", [25.65, 25.94], "venta,"),
  L(26.32, "mayor ganancia", [26.32, 26.6], "ganancia"),
  L(27.02, "o reducir los gastos", [27.02, 27.14, 27.46, 27.62], "gastos"),
  L(28.42, "Tú hiciste algo para", [28.42, 28.46, 28.74, 28.9]),
  L(29.06, "estar más cómodo,", [29.06, 29.26, 29.47], "cómodo,"),
  L(29.77, "pero eso no va a generar", [29.77, 29.86, 29.94, 30.04, 30.14, 30.16]),
  L(30.43, "más ventas a tu negocio", [30.43, 30.57, 30.74, 30.86, 30.87], "ventas"),
  L(31.34, "¿Cómo los vas a recuperar?", [31.34, 31.57, 31.7, 31.77, 31.8], "recuperar?"),
  L(32.24, "No, pues es que", [32.24, 32.54, 32.84, 32.99]),
  L(33.21, "si yo estoy cómodo", [33.21, 33.36, 33.51, 33.88], "cómodo"),
  L(34.51, "y veo que a mi negocio", [34.51, 34.54, 34.84, 35.04, 35.04, 35.17]),
  L(35.64, "le invierto, pues", [35.64, 35.78, 36.34]),
  L(36.48, "siento que estoy creciendo", [36.48, 36.7, 36.81, 36.99], "creciendo"),
  L(37.44, "Cuando te sobra dinero,", [37.44, 37.92, 38.02, 38.38], "sobra"),
  L(38.98, "cuando ya generaste", [38.98, 39.14, 39.2]),
  L(39.54, "una utilidad excedente,", [39.54, 39.6, 39.84], "excedente,"),
  L(40.43, "está bien", [40.43, 40.65]),
  L(40.84, "Pero si no, no tienes", [40.84, 41.07, 41.18, 41.4, 41.51]),
  L(41.86, "que hacer eso", [41.86, 42.04, 42.32]),
  L(42.74, "¿Cómo puedo aprender", [42.74, 43.1, 43.34], "aprender"),
  L(43.66, "a invertir?", [43.66, 43.7]),
  L(44.24, "Bueno, si quieres", [44.24, 44.49, 44.56]),
  L(44.82, "aprender a invertir,", [44.82, 45.14, 45.17]),
  L(45.68, "te invito a que seas", [45.68, 45.71, 45.85, 45.96, 45.96]),
  L(46.17, "parte de Tribu", [46.17, 46.34, 46.44], "Tribu", true),
  L(46.7, "Finanzas en Acción,", [46.7, 47.12, 47.3], undefined, true),
  L(47.78, "una membresía", [47.78, 47.83], "membresía", true),
  L(48.63, "en la cual los vamos", [48.46, 48.53, 48.63, 48.83, 49.02]),
  L(49.34, "guiando", [49.34]),
  L(51.02, "para que estén ahí", [51.02, 51.13, 51.31, 51.46]),
  L(51.77, "junto con retos,", [51.77, 51.94, 52.12]),
  L(52.65, "premios y muchísima", [52.65, 53.04, 53.26]),
  L(53.6, "información para que", [53.6, 54.28, 54.41]),
  L(54.5, "tengan claridad", [54.5, 54.72], "claridad"),
  L(55.04, "para hacer ese tipo", [55.04, 55.23, 55.47, 55.61]),
  L(55.8, "de cosas. ¿Te unes?", [55.8, 55.89, 56.38, 56.45], "unes?"),
  L(56.74, "Me interesa, sí", [56.74, 56.86, 57.46], "interesa,"),
  L(57.84, "Te voy a dar 7 días gratis", [57.84, 57.94, 58.05, 58.09, 58.23, 58.35, 58.56], "gratis", true),
  L(58.91, "También si tú comentas", [58.91, 59.17, 59.3, 59.43], undefined, true),
  L(59.72, "la palabra TRIBU", [59.72, 59.88, 60.23], "TRIBU", true),
  L(60.71, "¡7 días gratis!", [60.82, 60.96, 61.2], undefined, true),
];
// Lines where a graphic already holds the gold accent use noGold above.

const Subtitle: React.FC<{line: Line}> = ({line}) => {
  const frame = useCurrentFrame();
  const local = frame / FPS; // lives in a Sequence that starts at line.t
  const t = local + line.t;
  const y = interpolate(local, [0, 0.16], [16, 0], {extrapolateRight: "clamp", easing: ease});
  const op = interpolate(local, [0, 0.09], [0, 1], {extrapolateRight: "clamp"});
  const sc = interpolate(local, [0, 0.16], [0.94, 1], {extrapolateRight: "clamp", easing: ease});
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 480,
          top: 1330,
          transform: `translate(-50%, -100%) translateY(${y}px) scale(${sc})`,
          opacity: op,
          background: "rgba(14,42,59,0.85)",
          borderRadius: 20,
          padding: "14px 30px 16px",
          whiteSpace: "nowrap",
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        {line.ws.map((w, i) => {
          if (w.key) {
            const on = !line.noGold && t >= w.t;
            return (
              <span
                key={i}
                style={{
                  fontFamily: ANTON,
                  fontSize: 88,
                  lineHeight: 1.12,
                  textTransform: "uppercase",
                  color: on ? GOLD : WHITE,
                  transition: "none",
                }}
              >
                {w.w}
              </span>
            );
          }
          return (
            <span key={i} style={{fontFamily: DMS, fontWeight: 700, fontSize: 68, lineHeight: 1.25, color: WHITE}}>
              {w.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Graphics (one at a time, 240–640 px band, never on faces)
// ---------------------------------------------------------------------------
const Rise: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, children, style}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [f(at), f(at) + 10], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  return (
    <div style={{overflow: "hidden", ...style}}>
      <div style={{transform: `translateY(${(1 - p) * 105}%)`}}>{children}</div>
    </div>
  );
};

const useOut = (dur: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [dur - 8, dur], [1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
};

const Glass: React.FC<{children: React.ReactNode; width?: number; dur: number}> = ({children, width = 720, dur}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 10], [0, 1], {extrapolateRight: "clamp", easing: ease});
  const out = useOut(dur);
  return (
    <div
      style={{
        position: "absolute",
        left: 480 - width / 2,
        top: 240,
        width,
        opacity: p * out,
        transform: `translateY(${(1 - p) * 30}px)`,
        background: "rgba(14,42,59,0.72)",
        backdropFilter: "blur(14px)",
        border: "2px solid rgba(247,244,238,0.25)",
        borderRadius: 26,
        padding: "20px 30px 22px",
        boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
      }}
    >
      {children}
    </div>
  );
};

/** Gancho 2 — cifra impactante. */
const HookTitle: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const n = Math.round(80000 * interpolate(t, [0.05, 0.85], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease}));
  const out = interpolate(t, [2.85, 3.1], [1, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const bar = interpolate(t, [1.0, 1.5], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: "absolute", left: 60, top: 250, width: 820}}>
        <div style={{fontFamily: ANTON, fontSize: 150, lineHeight: 1, color: GOLD, textShadow: "0 6px 24px rgba(0,0,0,0.45)"}}>
          ${n.toLocaleString("en-US")}
        </div>
        <Rise at={1.0}>
          <div style={{fontFamily: ANTON, fontSize: 92, lineHeight: 1.05, color: WHITE, textShadow: "0 6px 24px rgba(0,0,0,0.45)"}}>
            “INVERTIDOS”…
          </div>
        </Rise>
        <Rise at={1.35}>
          <div style={{fontFamily: ANTON, fontSize: 92, lineHeight: 1.05, color: WHITE, textShadow: "0 6px 24px rgba(0,0,0,0.45)"}}>
            ¿Y VENDE LO MISMO?
          </div>
        </Rise>
        <div style={{marginTop: 16, height: 10, width: 300 * bar, background: GREEN, borderRadius: 5}} />
      </div>
    </AbsoluteFill>
  );
};

const Check: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [f(at), f(at) + 8], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  return (
    <svg width={46} height={46} viewBox="0 0 52 52" style={{flexShrink: 0}}>
      <circle cx={26} cy={26} r={24} fill={GREEN} opacity={p} />
      <path d="M14 27 L22 35 L38 18" fill="none" stroke={WHITE} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} strokeDashoffset={40 * (1 - p)} />
    </svg>
  );
};

const Cross: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [f(at), f(at) + 8], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  return (
    <svg width={46} height={46} viewBox="0 0 52 52" style={{flexShrink: 0}}>
      <circle cx={26} cy={26} r={23} fill="rgba(247,244,238,0.12)" stroke={WHITE} strokeWidth={3} opacity={p} />
      <path d="M17 17 L35 35 M35 17 L17 35" fill="none" stroke={WHITE} strokeWidth={6} strokeLinecap="round" strokeDasharray={26} strokeDashoffset={26 * (1 - p)} />
    </svg>
  );
};

/** List card that grows with each item. Items: [at (local s), label, value?]. */
const ListCard: React.FC<{title?: string; items: [number, string, string?][]; dur: number; checks?: boolean; cross?: boolean; total?: [number, string]}> = ({
  title,
  items,
  dur,
  checks = true,
  cross = false,
  total,
}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <Glass dur={dur}>
      {title ? (
        <div style={{fontFamily: DMS, fontWeight: 700, fontSize: 38, lineHeight: 1.3, color: WHITE, opacity: 0.85, marginBottom: 8}}>{title}</div>
      ) : null}
      {items.map(([at, label, value], i) =>
        t >= at - 0.02 ? (
          <Rise key={i} at={at} style={{marginTop: i ? 6 : 0}}>
            <div style={{display: "flex", alignItems: "center", gap: 16}}>
              {checks ? (cross ? <Cross at={at} /> : <Check at={at} />) : null}
              <div style={{fontFamily: ANTON, fontSize: 54, color: WHITE, flex: 1, lineHeight: 1.25}}>{label}</div>
              {value ? <div style={{fontFamily: ANTON, fontSize: 54, color: WHITE, lineHeight: 1.25}}>{value}</div> : null}
            </div>
          </Rise>
        ) : null
      )}
      {total && t >= total[0] ? (
        <Rise at={total[0]} style={{marginTop: 14}}>
          <div style={{borderTop: `4px solid ${GREEN}`, marginTop: 4, paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center"}}>
            <div style={{fontFamily: ANTON, fontSize: 54, color: WHITE, lineHeight: 1.25}}>TOTAL</div>
            <div style={{fontFamily: ANTON, fontSize: 66, color: GOLD, lineHeight: 1.2}}>{total[1]}</div>
          </div>
        </Rise>
      ) : null}
    </Glass>
  );
};

/** Ventas antes vs después: same height → "LO MISMO". */
const SalesBars: React.FC<{dur: number}> = ({dur}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const h1 = interpolate(t, [0.1, 0.6], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  const h2 = interpolate(t, [0.6, 1.1], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  const eq = interpolate(t, [1.6, 1.9], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  const Bar = ({p, label, color}: {p: number; label: string; color: string}) => (
    <div style={{display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: 200}}>
      <div style={{height: 150, display: "flex", alignItems: "flex-end"}}>
        <div style={{width: 120, height: 140 * p, background: color, borderRadius: "12px 12px 0 0"}} />
      </div>
      <div style={{fontFamily: DMS, fontWeight: 700, fontSize: 36, lineHeight: 1.3, color: WHITE}}>{label}</div>
    </div>
  );
  return (
    <Glass dur={dur} width={640}>
      <div style={{fontFamily: ANTON, fontSize: 54, lineHeight: 1.25, color: WHITE, marginBottom: 4}}>VENTAS DEL NEGOCIO</div>
      <div style={{display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 50}}>
        <Bar p={h1} label="Antes" color="rgba(247,244,238,0.55)" />
        <Bar p={h2} label="Después" color={GREEN} />
      </div>
      <div style={{textAlign: "center", marginTop: 6, opacity: eq, fontFamily: ANTON, fontSize: 64, lineHeight: 1.2, color: GOLD}}>= LO MISMO</div>
    </Glass>
  );
};

/** Crédito: barra verde vertical + nombre saliendo de detrás. */
const Credit: React.FC<{name: string; role: string; dur: number}> = ({name, role, dur}) => {
  const frame = useCurrentFrame();
  const bar = interpolate(frame, [0, 8], [0, 1], {extrapolateRight: "clamp", easing: ease});
  const x = interpolate(frame, [4, 16], [-100, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  const out = useOut(dur);
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: "absolute", left: 80, top: 300, display: "flex", gap: 22}}>
        <div style={{width: 10, height: 230 * bar, background: GREEN, borderRadius: 5}} />
        <div style={{overflow: "hidden"}}>
          <div style={{transform: `translateX(${x}%)`}}>
            {name.split("|").map((n, i) => (
              <div key={i} style={{fontFamily: ANTON, fontSize: 84, color: WHITE, lineHeight: 1.05, textShadow: "0 4px 18px rgba(0,0,0,0.5)"}}>{n}</div>
            ))}
            <div style={{fontFamily: DMS, fontWeight: 700, fontSize: 44, color: WHITE, textShadow: "0 4px 18px rgba(0,0,0,0.5)"}}>{role}</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** End card: blurred frame + navy layer + question + green pill pointing to comments. */
const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 12], [0, 1], {extrapolateRight: "clamp", easing: ease});
  const pill = interpolate(frame, [8, 20], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease});
  const nudge = Math.sin(frame / 5) * 8;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{filter: "blur(18px) contrast(1.06) saturate(1.1)", transform: "scale(1.5)"}}>
        <Video src={A("base.mp4")} muted trimBefore={f(BASE_SECONDS - 0.5)} style={{width: "100%", height: "100%", objectFit: "cover"}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: "rgba(14,42,59,0.72)", opacity: p}} />
      <div style={{position: "absolute", left: 80, top: 470, width: 780, opacity: p}}>
        <Rise at={0}>
          <div style={{fontFamily: ANTON, fontSize: 118, color: WHITE, lineHeight: 1.02}}>¿QUIERES APRENDER</div>
        </Rise>
        <Rise at={0.12}>
          <div style={{fontFamily: ANTON, fontSize: 118, color: WHITE, lineHeight: 1.02}}>
            A <span style={{color: GOLD}}>INVERTIR</span> BIEN?
          </div>
        </Rise>
        <div style={{marginTop: 18, height: 10, width: 300 * p, background: GREEN, borderRadius: 5}} />
        <div style={{marginTop: 34, fontFamily: DMS, fontWeight: 700, fontSize: 48, color: WHITE}}>7 días gratis en la Tribu</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 130,
          top: 1120,
          opacity: pill,
          transform: `translateX(${(1 - pill) * -60 + nudge}px)`,
          display: "flex",
          alignItems: "center",
          gap: 18,
          background: GREEN,
          borderRadius: 999,
          padding: "22px 40px",
        }}
      >
        <span style={{fontFamily: DMS, fontWeight: 700, fontSize: 52, color: WHITE}}>Comenta</span>
        <span style={{fontFamily: ANTON, fontSize: 64, color: WHITE}}>TRIBU</span>
        <svg width={70} height={50} viewBox="0 0 70 50">
          <path d="M4 25 H58 M42 8 L60 25 L42 42" fill="none" stroke={WHITE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

// Graphic schedule (edited seconds). One at a time.
type G = {at: number; dur: number; el: (dur: number) => React.ReactNode};
const GRAPHICS: G[] = [
  {at: 0, dur: 3.1, el: () => <HookTitle />},
  {
    at: 6.0,
    dur: 5.9,
    el: (d) => (
      <ListCard
        dur={d}
        checks={false}
        items={[
          [0.42, "COMPUTADORA", "$35,000"],
          [1.65, "SILLA GAMER", "$12,000"],
          [4.81, "OFICINA", "$33,000"],
        ]}
        total={[5.2, "$80,000"]}
      />
    ),
  },
  {at: 12.0, dur: 4.6, el: (d) => <SalesBars dur={d} />},
  {at: 17.8, dur: 3.9, el: (d) => <ListCard dur={d} cross title="Eso no es invertir:" items={[[0.8, "SOLO COMODIDADES"], [1.6, "COSAS ESTÉTICAS"]]} />},
  {
    at: 21.8,
    dur: 6.6,
    el: (d) => (
      <ListCard
        dur={d}
        title="Invierte en lo que te da:"
        items={[
          [2.64, "MÁS UTILIDAD"],
          [4.14, "MÁS VENTAS"],
          [4.8, "MÁS GANANCIA"],
          [5.66, "MENOS GASTOS"],
        ]}
      />
    ),
  },
  {
    at: 37.44,
    dur: 3.4,
    el: (d) => <ListCard dur={d} title="Comodidades, sí… pero:" items={[[0.0, "CUANDO TE SOBRA"], [2.1, "CON UTILIDAD EXTRA"]]} />,
  },
  {at: 46.17, dur: 3.2, el: (d) => <Credit dur={d} name="TRIBU FINANZAS|EN ACCIÓN" role="Membresía de Jorge Barriga" />},
  {
    at: 51.77,
    dur: 3.3,
    el: (d) => <ListCard dur={d} items={[[0.17, "RETOS"], [0.88, "PREMIOS"], [1.83, "CLARIDAD"]]} />,
  },
];

// Subtle SFX (always below the voice).
const SFX: [number, string, number][] = [
  [0.02, "hit.wav", 0.35],
  [0.05, "tick.wav", 0.25],
  [1.0, "whoosh.wav", 0.18],
  [6.0, "pop.wav", 0.25],
  [6.42, "tick.wav", 0.2],
  [7.65, "tick.wav", 0.2],
  [10.81, "tick.wav", 0.2],
  [11.2, "ding.wav", 0.22],
  [12.0, "whoosh.wav", 0.16],
  [13.6, "pop.wav", 0.22],
  [18.8, "whoosh.wav", 0.15],
  [24.44, "pop.wav", 0.2],
  [25.94, "pop.wav", 0.2],
  [26.6, "pop.wav", 0.2],
  [27.46, "pop.wav", 0.2],
  [28.42, "hit.wav", 0.3],
  [31.34, "hit.wav", 0.3],
  [37.44, "pop.wav", 0.2],
  [42.74, "hit.wav", 0.3],
  [46.17, "whoosh.wav", 0.16],
  [51.94, "pop.wav", 0.2],
  [52.65, "pop.wav", 0.2],
  [54.6, "pop.wav", 0.2],
  [BASE_SECONDS, "whoosh.wav", 0.25],
  [BASE_SECONDS + 0.3, "hit.wav", 0.3],
];

export const Sketch80k: React.FC = () => {
  const baseFrames = f(BASE_SECONDS);
  const endAt = baseFrames; // closing card starts here
  const blStart = baseFrames + f(END_SECONDS);
  const total = blStart + BL_FRAMES;
  const lines: Line[] = [
    ...LINES.map((l) => ({...l, t: T(l.t), ws: l.ws.map((w) => ({...w, t: T(w.t)}))})),
    ...BLOOPER_LINES(),
  ].sort((a, b) => a.t - b.t);
  return (
    <AbsoluteFill style={{backgroundColor: "black"}}>
      {/* video principal (sin cortes por la interrupción) */}
      <Sequence durationInFrames={baseFrames} name="Video">
        <Footage />
      </Sequence>
      <Sequence durationInFrames={baseFrames} layout="none">
        <Audio src={A("base_voz.wav")} />
      </Sequence>

      {/* interrupción en blanco y negro, al final */}
      <Sequence from={blStart} durationInFrames={BL_FRAMES} name="Interrupción B/N">
        <Blooper />
        <Audio src={A("blooper.wav")} />
        <FadeOut frames={12} dur={BL_FRAMES} />
      </Sequence>

      {GRAPHICS.map((g, i) => (
        <Sequence key={i} from={f(T(g.at))} durationInFrames={f(g.dur)} name={`G${i}`} layout="none">
          {g.el(f(g.dur))}
        </Sequence>
      ))}

      {lines.map((l, i) => {
        const start = f(l.t);
        const next = lines[i + 1];
        // base lines never run into the closing card; interruption lines run to the end
        const end = l.t < BL_START ? Math.min(next && next.t < BL_START ? f(next.t) : baseFrames, baseFrames) : next ? f(next.t) : total;
        return (
          <Sequence key={`s${i}`} from={start} durationInFrames={Math.max(1, end - start)} layout="none">
            <Subtitle line={l} />
          </Sequence>
        );
      })}

      {SFX.map(([t, s, v], i) => (
        <Sequence key={`x${i}`} from={f(T(t))} layout="none">
          <Audio src={A(`sfx/${s}`)} volume={v} />
        </Sequence>
      ))}
      {FF.flatMap(([x, y], k) =>
        Array.from({length: Math.floor((y - x) / 0.12)}).map((_, j) => (
          <Sequence key={`ff${k}-${j}`} from={blStart + f(x + j * 0.12)} layout="none">
            <Audio src={A("sfx/tick.wav")} volume={0.12} />
          </Sequence>
        ))
      )}
      {/* small accent on the cut into the interruption */}
      <Sequence from={blStart} layout="none">
        <Audio src={A("sfx/tick.wav")} volume={0.25} />
      </Sequence>

      <Sequence from={endAt} durationInFrames={f(END_SECONDS)} name="Cierre">
        <EndCard />
      </Sequence>
    </AbsoluteFill>
  );
};
