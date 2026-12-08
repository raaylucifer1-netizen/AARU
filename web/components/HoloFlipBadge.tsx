"use client";

import * as React from "react";
import { useEffect, useId, useRef, useState } from "react";

export interface HoloFlipBadgeStat {
  label: string;
  value: number;
}

export interface HoloFlipBadgeBackConfig {
  setName?: string;
  edition?: string;
  rarityLabel?: string;
  flavour?: string;
  illustrator?: string;
  logo?: string | { src?: string };
}

export interface HoloFlipBadgeAdvancedConfig {
  hover?: number;
  grain?: number;
  vignette?: number;
  autoPlay?: boolean;
  cycleMs?: number;
  holdMs?: number;
  flipStiffness?: number;
  flipDamping?: number;
  swingStiffness?: number;
  swingDamping?: number;
  swingKick?: number;
  idleSway?: number;
  restAngle?: number;
  tiltMax?: number;
  tiltStiffness?: number;
  tiltDamping?: number;
  perspective?: number;
  sheenOpacity?: number;
  glare?: number;
  lineY?: number;
  lineWidth?: number;
  lineSag?: number;
  stringLength?: number;
  wireColor?: string;
  cardRadius?: number;
  shadowOpacity?: number;
  skyTop?: string;
  skyBottom?: string;
  textColor?: string;
  mutedColor?: string;
  holoMint?: string;
  holoBlue?: string;
  holoPink?: string;
  holoYellow?: string;
}

export interface HoloFlipBadgeFontConfig {
  fontFamily?: string;
  variant?: string;
  fontWeight?: number;
  fontStyle?: string;
  fontSize?: number | string;
  lineHeight?: string;
  letterSpacing?: number | string;
  textAlign?: React.CSSProperties["textAlign"];
}

export interface HoloFlipBadgeProps {
  background?: string;
  cardColor?: string;
  holoTint?: string;
  cardName?: string;
  cardType?: string;
  logo?: string | { src?: string };
  rarity?: number;
  cardNumber?: string;
  stats?: HoloFlipBadgeStat[];
  image?: string | { src?: string };
  monogram?: string;
  artworkBg?: string;
  imageFit?: "cover" | "contain";
  imageSize?: number;
  offsetX?: number;
  offsetY?: number;
  size?: number;
  speed?: number;
  swing?: number;
  font?: HoloFlipBadgeFontConfig;
  back?: HoloFlipBadgeBackConfig;
  advanced?: HoloFlipBadgeAdvancedConfig;
  style?: React.CSSProperties;
  onCardDoubleClick?: () => void;
}

const ADVANCED_DEFAULTS: Required<HoloFlipBadgeAdvancedConfig> = {
  hover: 50,
  grain: 0,
  vignette: 0,
  autoPlay: true,
  cycleMs: 6500,
  holdMs: 1800,
  flipStiffness: 60,
  flipDamping: 16,
  swingStiffness: 48,
  swingDamping: 20,
  swingKick: 70,
  idleSway: 25,
  restAngle: 1,
  tiltMax: 12,
  tiltStiffness: 170,
  tiltDamping: 22,
  perspective: 1000,
  sheenOpacity: 45,
  glare: 35,
  lineY: 6,
  lineWidth: 78,
  lineSag: 10,
  stringLength: 28,
  wireColor: "#9A9DA0",
  cardRadius: 14,
  shadowOpacity: 22,
  skyTop: "#0B1230",
  skyBottom: "#2E4A6E",
  textColor: "#1E1B22",
  mutedColor: "#6A6670",
  holoMint: "#CFF1E3",
  holoBlue: "#C6DDF6",
  holoPink: "#EFC6E9",
  holoYellow: "#F1EEC0",
};

const BACK_DEFAULTS: Required<Omit<HoloFlipBadgeBackConfig, "logo">> = {
  setName: "AARU INDIA",
  edition: "EXECUTIVE PASS",
  rarityLabel: "Level-5 Root",
  flavour: "Founder clearance across 1.47 Crore Indian Consumer Personas.",
  illustrator: "AARU Studio",
};

const DEFAULT_STATS: HoloFlipBadgeStat[] = [
  { label: "Clearance", value: 100 },
  { label: "Security", value: 100 },
  { label: "Privilege", value: 100 },
];

const FONT = `"Inter", "Inter Display", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`;

const DEFAULT_FONT = {
  fontFamily: "Inter",
  variant: "Regular",
  fontWeight: 400,
  fontStyle: "normal",
  fontSize: 15,
  lineHeight: "1.45em",
  letterSpacing: "0em",
  textAlign: "center" as const,
};

const GRAIN_URL = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>")`;

const TAU = Math.PI * 2;
const HAIR = 2;
const WIRE_W = 1.4;

// Trading-card proportions (63 x 88)
const CARD_W = 260;
const CARD_H = 364;

// Deterministic star field for default aurora backdrop
const STARS = (() => {
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: 46 }, () => ({
    x: rnd() * 236,
    y: rnd() * 110,
    r: 0.3 + rnd() * 0.8,
    o: 0.3 + rnd() * 0.6,
  }));
})();

/** Default aurora artwork behind or in place of a portrait. */
function AuroraArt({ id, top, bottom }: { id: string; top: string; bottom: string }) {
  return (
    <svg
      viewBox="0 0 236 170"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      style={{ display: "block", position: "absolute", inset: 0 }}
    >
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <linearGradient id={`${id}aur`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6FF2C2" stopOpacity="0" />
          <stop offset="0.25" stopColor="#6FF2C2" />
          <stop offset="0.6" stopColor="#5FB8FF" />
          <stop offset="1" stopColor="#B98CFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.22" stopColor="#D9FFF1" stopOpacity="0.9" />
          <stop offset="0.55" stopColor="#6FF2C2" stopOpacity="0.28" />
          <stop offset="1" stopColor="#6FF2C2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}tail`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#6FF2C2" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}blur`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <rect width="236" height="170" fill={`url(#${id}sky)`} />
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={s.o} />
      ))}
      <g filter={`url(#${id}blur)`}>
        <path
          d="M-10 62 C 40 18, 92 72, 140 34 S 220 26, 250 46"
          stroke={`url(#${id}aur)`}
          strokeWidth="20"
          fill="none"
          opacity="0.6"
        />
        <path
          d="M-10 88 C 52 52, 112 96, 172 62 S 232 66, 250 76"
          stroke={`url(#${id}aur)`}
          strokeWidth="12"
          fill="none"
          opacity="0.4"
        />
      </g>
      <path
        d="M0 130 L28 108 L52 122 L84 94 L112 118 L140 100 L170 124 L198 104 L236 126 L236 170 L0 170 Z"
        fill="#16213F"
      />
      <path
        d="M0 146 L36 128 L66 142 L104 120 L138 140 L176 126 L210 144 L236 134 L236 170 L0 170 Z"
        fill="#0C1328"
      />
      <path
        d="M152 72 C 128 86, 104 78, 74 100"
        stroke={`url(#${id}tail)`}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M152 72 C 132 94, 112 92, 92 112"
        stroke={`url(#${id}tail)`}
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="152" cy="72" r="34" fill={`url(#${id}glow)`} />
      <circle cx="152" cy="72" r="4.5" fill="#FFFFFF" />
      <path
        d="M184 52 l1.2 3.3 3.3 1.2 -3.3 1.2 -1.2 3.3 -1.2 -3.3 -3.3 -1.2 3.3 -1.2 Z"
        fill="#FFFFFF"
        opacity="0.85"
      />
      <path
        d="M120 46 l0.8 2.2 2.2 0.8 -2.2 0.8 -0.8 2.2 -0.8 -2.2 -2.2 -0.8 2.2 -0.8 Z"
        fill="#FFFFFF"
        opacity="0.6"
      />
    </svg>
  );
}

/** Diamond-star mark printed on the card type bar and back corner. */
function SetGlyph({ size, color }: { size: number; color: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: "block" }}>
      <path d="M12 2 L22 12 L12 22 L2 12 Z" stroke={color} strokeWidth="1.6" fill="none" strokeLinejoin="round" />
      <path d="M12 6.5 L13.3 10.7 L17.5 12 L13.3 13.3 L12 17.5 L10.7 13.3 L6.5 12 L10.7 10.7 Z" fill={color} />
    </svg>
  );
}

/** Large geometric emblem stamped onto the holographic foil back. */
function Emblem({ size, color }: { size: number; color: string }) {
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} style={{ display: "block" }}>
      <circle r="46" stroke={color} strokeWidth="0.8" fill="none" opacity="0.5" />
      <circle r="40" stroke={color} strokeWidth="0.6" fill="none" opacity="0.35" />
      {Array.from({ length: 36 }, (_, i) => (
        <line
          key={i}
          x1="0"
          y1={i % 3 === 0 ? -46 : -44}
          x2="0"
          y2="-40"
          stroke={color}
          strokeWidth="0.6"
          opacity="0.45"
          transform={`rotate(${i * 10})`}
        />
      ))}
      <path d="M0 -32 L32 0 L0 32 L-32 0 Z" stroke={color} strokeWidth="1.2" fill="none" strokeLinejoin="round" />
      <path d="M0 -24 L24 0 L0 24 L-24 0 Z" stroke={color} strokeWidth="0.6" fill="none" opacity="0.5" />
      <path d="M0 -18 L4.2 -4.2 L18 0 L4.2 4.2 L0 18 L-4.2 4.2 L-18 0 L-4.2 -4.2 Z" fill={color} />
    </svg>
  );
}

function measureZoom(el: HTMLElement, setZoom: (z: number) => void) {
  const w = el.offsetWidth;
  if (!(w > 0)) return;
  const z = Math.round(Math.max(0.2, Math.min(4, el.getBoundingClientRect().width / w)) * 1000) / 1000;
  setZoom(z);
}

const srcOf = (image?: string | { src?: string }) => (typeof image === "string" ? image : image?.src) || undefined;

function Logo({
  image,
  size,
  children,
}: {
  image?: string | { src?: string };
  size: number;
  children: React.ReactNode;
}) {
  const src = srcOf(image);
  const [failed, setFailed] = useState("");
  if (!src || src === failed) return <>{children}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailed(src)}
      style={{ display: "block", width: size, height: size, objectFit: "contain" }}
    />
  );
}

function MonogramArt({ text }: { text: string }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(circle at 50% 44%, #151722 0%, #09090d 70%, #050507 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg
        viewBox="0 0 320 240"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: "absolute", inset: 0, display: "block" }}
      >
        <circle cx="160" cy="120" r="98" stroke="rgba(255,255,255,0.08)" strokeWidth="1" fill="none" />
        <circle
          cx="160"
          cy="120"
          r="76"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
          strokeDasharray="2 6"
          fill="none"
        />
        <polygon
          points="160,48 222,84 222,156 160,192 98,156 98,84"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
          fill="none"
        />
        <circle cx="160" cy="120" r="54" stroke="rgba(255,255,255,0.10)" strokeWidth="1" fill="none" />
        <line x1="20" y1="120" x2="300" y2="120" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        <line x1="160" y1="10" x2="160" y2="230" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
      </svg>
      <span
        style={{
          position: "relative",
          zIndex: 1,
          fontFamily: FONT,
          fontSize: "clamp(16px, 14cqw, 26px)",
          fontWeight: 700,
          letterSpacing: "0.22em",
          paddingLeft: "0.22em",
          color: "#f5f5f7",
          textShadow: "0 2px 14px rgba(255,255,255,0.22)",
        }}
      >
        {text}
      </span>
    </div>
  );
}

/**
 * Interactive 3D hanging holographic trading-card badge with spring flip,
 * pendulum swing, pointer glare, and foil lattice back.
 */
export default function HoloFlipBadge(props: HoloFlipBadgeProps) {
  const {
    background = "transparent",
    cardColor = "#F2F1EC",
    holoTint = "#D8CBF3",
    cardName = "Aurora Wisp",
    cardType = "Co-Founder & Architect",
    logo,
    rarity = 5,
    cardNumber = "AARU-L5",
    stats = DEFAULT_STATS,
    image,
    monogram,
    artworkBg = ADVANCED_DEFAULTS.skyTop,
    imageFit = "cover",
    imageSize = 100,
    offsetX = 0,
    offsetY = 0,
    size = 90,
    speed = 50,
    swing = 50,
    font,
    style,
    onCardDoubleClick,
  } = props;

  const adv: Required<HoloFlipBadgeAdvancedConfig> = {
    ...ADVANCED_DEFAULTS,
    ...(props.advanced ?? {}),
  };
  const back = {
    ...BACK_DEFAULTS,
    ...(props.back ?? {}),
  };

  const propsRef = useRef(props);
  propsRef.current = props;

  const rootRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const glareFrontRef = useRef<HTMLDivElement>(null);
  const holoRef = useRef<HTMLDivElement>(null);
  const glareBackRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  const [box, setBox] = useState({ w: 340, h: 430 });
  const [zoom, setZoom] = useState(1);

  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");

  const imgSrc = srcOf(image);
  const [loadedSrc, setLoadedSrc] = useState("");
  const imgOk = !!imgSrc && loadedSrc === imgSrc;

  const cx = box.w / 2;
  const lineY = (box.h * adv.lineY) / 100;
  const sag = adv.lineSag;
  const beadY = lineY + sag;
  const room = Math.max(
    0.1,
    Math.min((box.h * 0.96 - beadY) / (adv.stringLength + 6 + CARD_H), (box.w * 0.9) / CARD_W),
  );
  const k = room * (Math.min(100, Math.max(20, Number.isFinite(size) ? size : 90)) / 100) * zoom;
  const px = (v: number) => v * k;

  const Wc = Math.round(px(CARD_W));
  const Hc = Math.round(px(CARD_H));
  const stringLen = px(adv.stringLength);
  const cardOffset = stringLen + px(6);
  const lineHalf = (box.w * adv.lineWidth) / 200;

  const layoutRef = useRef({ left: 0, top: 0, w: 0, h: 0 });
  layoutRef.current = {
    left: cx - Wc / zoom / 2,
    top: beadY + cardOffset / zoom,
    w: Wc / zoom,
    h: Hc / zoom,
  };
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const stRef = useRef({
    flip: 0,
    flipV: 0,
    flipT: 0,
    sw: 0,
    swV: 0,
    tx: 0,
    txV: 0,
    ty: 0,
    tyV: 0,
    over: 0,
    autoT: 0,
    idleT: 0,
    wasAuto: false,
    wasOver: false,
    front: true,
    last: -1,
    cursor: "",
    zoomCheck: 0,
  });
  const ptrRef = useRef({ x: -9999, y: -9999, vx: 0, inside: false, down: false, lastMove: -1e9 });

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
      measureZoom(el, setZoom);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const st = stRef.current;
    const ptr = ptrRef.current;
    const mq =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const inCard = (x: number, y: number, pad = 0) => {
      const L = layoutRef.current;
      return x >= L.left - pad && x <= L.left + L.w + pad && y >= L.top - pad && y <= L.top + L.h + pad;
    };
    const getAdv = () => ({ ...ADVANCED_DEFAULTS, ...(propsRef.current.advanced ?? {}) });
    const showingBack = () => Math.round(st.flipT / 180) % 2 !== 0;

    const replayStats = () => {
      const fills = statsRef.current?.querySelectorAll<HTMLElement>("[data-fill]");
      fills?.forEach((f, i) => {
        f.style.transition = "none";
        f.style.transform = "scaleX(0)";
        void f.offsetWidth;
        f.style.transition = `transform 900ms cubic-bezier(0.2, 0.8, 0.2, 1) ${120 + i * 90}ms`;
        f.style.transform = "";
      });
    };

    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const sx = r.width > 0 ? el.offsetWidth / r.width : 1;
      const sy = r.height > 0 ? el.offsetHeight / r.height : 1;
      return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      ptr.vx = p.x - ptr.x;
      ptr.x = p.x;
      ptr.y = p.y;
      ptr.inside = true;
      ptr.lastMove = performance.now();
    };
    const onDown = (e: PointerEvent) => {
      onMove(e);
      ptr.down = true;
      if (inCard(ptr.x, ptr.y)) {
        const a = getAdv();
        const p = propsRef.current;
        const L = layoutRef.current;
        const sign = ptr.x >= L.left + L.w / 2 ? 1 : -1;
        st.flipT += 180 * sign;
        st.swV += a.swingKick * ((p.swing ?? 50) / 50) * sign;
        if (mq?.matches) {
          st.flip = st.flipT;
          st.flipV = 0;
        }
      }
    };
    const onLeave = () => {
      ptr.inside = false;
      ptr.down = false;
    };
    const onUp = () => {
      ptr.down = false;
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    let raf = 0;
    let visible = true;
    const tick = (now: number) => {
      if (!visible) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
      const p = propsRef.current;
      const a = getAdv();
      let dt = st.last < 0 ? 0 : (now - st.last) / 1000;
      st.last = now;
      dt = Math.min(Math.max(dt, 0), 1 / 20);
      const sp = Math.max(0, p.speed ?? 50) / 50;
      const sdt = dt * sp;
      const hov = Math.max(0, a.hover) / 50;
      const swAmt = Math.max(0, p.swing ?? 50) / 50;
      const reduced = !!mq?.matches;
      const L = layoutRef.current;
      const ccx = L.left + L.w / 2;
      const ccy = L.top + L.h / 2;

      st.idleT += sdt;

      const pointerOverCard = ptr.inside && inCard(ptr.x, ptr.y, L.w * 0.04);
      const userActive = ptr.inside && (now - ptr.lastMove < 2500 || pointerOverCard || ptr.down);
      const auto = !userActive && a.autoPlay;

      let overT = 0;
      let u = 0;
      let v = 0;

      if (auto) {
        if (!st.wasAuto) st.autoT = 0;
        const hold = Math.max(0.2, a.holdMs / 1000);
        const e1 = 1.0;
        const e2 = e1 + 0.7 + hold;
        const T = Math.max(a.cycleMs / 1000, e2 + 1.4);
        let prev = st.autoT;
        st.autoT += sdt;
        if (st.autoT >= T) {
          st.autoT -= T;
          prev -= T;
        }
        const cross = (t: number) => prev < t && st.autoT >= t;
        if (cross(e1) && !showingBack()) {
          st.swV += a.swingKick * swAmt;
          st.flipT += 180;
        }
        if (cross(e2) && showingBack()) {
          st.swV -= a.swingKick * swAmt;
          st.flipT -= 180;
        }
        const s0 = e1 + 0.45;
        const s1 = e2 - 0.05;
        if (st.autoT > s0 && st.autoT < s1) {
          const f = (st.autoT - s0) / (s1 - s0);
          overT = Math.sin(Math.PI * f);
          u = -0.7 + 1.4 * f;
          v = -0.3 + 0.4 * Math.sin(Math.PI * f);
        }
      } else if (userActive && pointerOverCard) {
        overT = 1;
        u = Math.max(-1, Math.min(1, (ptr.x - ccx) / (L.w / 2)));
        v = Math.max(-1, Math.min(1, (ptr.y - ccy) / (L.h / 2)));
        if (!st.wasOver) {
          const sign = ptr.vx !== 0 ? Math.sign(ptr.vx) : Math.sign(u) || 1;
          st.swV += a.swingKick * 0.4 * hov * swAmt * sign;
        }
      }
      st.wasAuto = auto;
      st.wasOver = overT > 0.5;

      overT *= Math.min(1, hov);

      const idle = Math.max(0, a.idleSway) / 10;
      const t = st.idleT;
      const swayT =
        a.restAngle +
        idle * swAmt * (0.65 * Math.sin((t * TAU) / 3.3) + 0.35 * Math.sin((t * TAU) / 5.1 + 1.3));
      const yawI = idle * 1.6 * Math.sin((t * TAU) / 4.3 + 0.7);
      const pitchI = idle * 0.5 * Math.sin((t * TAU) / 3.7 + 2.1);
      const tyT = yawI + u * a.tiltMax * hov * overT;
      const txT = pitchI - v * a.tiltMax * hov * overT;

      const wrap = Math.round(st.flipT / 360) * 360;
      if (wrap !== 0) {
        st.flipT -= wrap;
        st.flip -= wrap;
      }

      if (reduced) {
        st.flip = st.flipT;
        st.flipV = 0;
        st.sw = a.restAngle;
        st.swV = 0;
        st.tx = 0;
        st.ty = 0;
        st.over += (overT - st.over) * (1 - Math.exp(-dt * 8));
      } else {
        const n = Math.max(1, Math.ceil(sdt / (1 / 240)));
        const h = sdt / n;
        const fk = a.flipStiffness;
        const fc = a.flipDamping;
        const sk = a.swingStiffness;
        const sc = a.swingDamping / 10;
        const tk = a.tiltStiffness;
        const tc = a.tiltDamping;
        for (let i = 0; i < n; i++) {
          st.flipV += (-fk * (st.flip - st.flipT) - fc * st.flipV) * h;
          st.flip += st.flipV * h;
          st.swV += (-sk * (st.sw - swayT) - sc * st.swV) * h;
          st.sw += st.swV * h;
          st.txV += (-tk * (st.tx - txT) - tc * st.txV) * h;
          st.tx += st.txV * h;
          st.tyV += (-tk * (st.ty - tyT) - tc * st.tyV) * h;
          st.ty += st.tyV * h;
        }
        st.over += (overT - st.over) * (1 - Math.exp(-sdt * 8));
      }

      const front = Math.cos(((st.flip + st.ty) * Math.PI) / 180) > 0;
      if (front && !st.front && !reduced) replayStats();
      st.front = front;

      if (++st.zoomCheck >= 30) {
        st.zoomCheck = 0;
        measureZoom(el, setZoom);
      }

      if (swingRef.current)
        swingRef.current.style.transform = `rotate(${st.sw.toFixed(3)}deg) scale(${1 / zoomRef.current})`;
      if (cardRef.current)
        cardRef.current.style.transform = `rotateX(${st.tx.toFixed(3)}deg) rotateY(${(st.flip + st.ty).toFixed(3)}deg)`;

      const nu = a.tiltMax > 0 ? st.ty / a.tiltMax : 0;
      const nv = a.tiltMax > 0 ? st.tx / a.tiltMax : 0;
      const fs = Math.sin((st.flip * Math.PI) / 180);
      const drift = 10 * Math.sin(t * 0.9) + 6 * Math.sin(t * 0.53 + 1.1);
      const pos = Math.max(0, Math.min(100, 50 + nu * 35 + fs * 30 + drift));
      const posY = Math.max(0, Math.min(100, 50 - nv * 25 + drift * 0.5));
      const gpos = Math.max(0, Math.min(100, 50 + nu * 45 + fs * 40));

      if (sheenRef.current) {
        sheenRef.current.style.opacity = String((st.over * a.sheenOpacity) / 100);
        sheenRef.current.style.backgroundPosition = `${pos}% ${posY}%`;
      }
      if (glareFrontRef.current) {
        glareFrontRef.current.style.opacity = String((st.over * a.glare) / 100);
        glareFrontRef.current.style.backgroundPosition = `${gpos}% ${posY}%`;
      }
      if (holoRef.current) holoRef.current.style.backgroundPosition = `${pos}% ${posY}%`;
      if (glareBackRef.current) {
        glareBackRef.current.style.opacity = String(((0.35 + 0.65 * st.over) * a.glare) / 100);
        glareBackRef.current.style.backgroundPosition = `${100 - gpos}% ${posY}%`;
      }

      const cur = ptr.inside && inCard(ptr.x, ptr.y) ? "pointer" : "default";
      if (cur !== st.cursor) {
        st.cursor = cur;
        el.style.cursor = cur;
      }
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        st.last = -1;
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(el);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  const statList: HoloFlipBadgeStat[] = (Array.isArray(stats) ? stats : DEFAULT_STATS)
    .slice(0, 4)
    .map((s) => ({
      label: String(s?.label ?? ""),
      value: Math.max(0, Math.min(100, Number(s?.value) || 0)),
    }));
  const stars = Math.max(0, Math.min(5, Math.round(Number(rarity) || 0)));
  const rowGap = statList.length > 3 ? 17 : 20;
  const barH = Math.max(HAIR, Math.round(px(4)));

  const f = { ...DEFAULT_FONT, ...(font ?? {}) };
  const typeScale = Math.max(0.5, Math.min(2, (parseFloat(String(f.fontSize)) || 15) / 15));
  const fontW = Number(f.fontWeight) || 400;
  const weight = (lift: number) => Math.min(900, fontW + lift);
  const ls = typeof f.letterSpacing === "number" ? `${f.letterSpacing}px` : String(f.letterSpacing || "0em");
  const track = (own: string) => (parseFloat(ls) ? `calc(${own} + ${ls})` : own);
  const family = f.fontFamily ? `${f.fontFamily}, ${FONT}` : FONT;

  const txt = (fs: number, color: string, extra: React.CSSProperties = {}): React.CSSProperties => ({
    position: "absolute",
    fontFamily: family,
    fontSize: px(fs * typeScale),
    fontWeight: fontW,
    fontStyle: f.fontStyle,
    letterSpacing: track("0em"),
    lineHeight: 1.15,
    color,
    whiteSpace: "nowrap",
    margin: 0,
    ...extra,
  });
  const caps: React.CSSProperties = {
    textTransform: "uppercase",
    letterSpacing: track("0.1em"),
    fontWeight: weight(200),
  };
  const nums: React.CSSProperties = { fontVariantNumeric: "tabular-nums" };

  const artPin = `${50 + Math.max(-50, Math.min(50, offsetX))}% ${50 - Math.max(-250, Math.min(250, Number(offsetY) || 0)) / 5}%`;

  const holoGradient = `linear-gradient(125deg, ${adv.holoPink} 0%, ${adv.holoBlue} 18%, ${adv.holoMint} 34%, #FFFFFF 48%, ${adv.holoYellow} 60%, ${holoTint} 78%, ${adv.holoPink} 100%)`;
  const glareGradient = `linear-gradient(115deg, rgba(255,255,255,0) 38%, rgba(255,255,255,0.8) 50%, rgba(255,255,255,0) 62%)`;
  const radius = px(adv.cardRadius);
  const shadow = `0 ${px(12)}px ${px(30)}px rgba(0,0,0,${adv.shadowOpacity / 100}), inset 0 0 0 ${HAIR}px rgba(255,255,255,0.28)`;

  const faceBase: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: radius,
    overflow: "hidden",
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
    boxShadow: shadow,
  };
  const rule = (top: number): React.CSSProperties => ({
    position: "absolute",
    left: px(16),
    right: px(16),
    top: px(top),
    height: HAIR,
    background: "rgba(0,0,0,0.05)",
  });

  const keyInset = Math.round(px(6));
  const keyRadius = Math.max(0, radius - keyInset);
  const latticePath = (() => {
    const w = Wc - 2 * keyInset;
    const h = Hc - 2 * keyInset;
    const step = Math.max(4, px(12)) * Math.SQRT2;
    let d = "";
    for (let c = step / 2; c < w + h; c += step) {
      d += `M${c.toFixed(2)} 0 L${(c - h).toFixed(2)} ${h}`;
      d += `M${(w - c).toFixed(2)} 0 L${(w - c + h).toFixed(2)} ${h}`;
    }
    return d;
  })();
  const keyline: React.CSSProperties = {
    position: "absolute",
    inset: keyInset,
    borderRadius: keyRadius,
    boxShadow: `inset 0 0 0 ${HAIR}px rgba(0,0,0,0.06)`,
    pointerEvents: "none",
  };

  const x0 = cx - lineHalf;
  const x1 = cx + lineHalf;
  const cordPath = `M ${x0} ${lineY} Q ${cx} ${lineY + 2 * sag} ${x1} ${lineY}`;
  const wireW = Math.max(HAIR, WIRE_W * zoom);
  const wireA = Math.min(1, Math.max(1, WIRE_W * zoom) / wireW);

  return (
    <div
      ref={rootRef}
      onDoubleClick={onCardDoubleClick}
      title="Click badge to flip • Double-click to open Founder Vault"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        ...style,
        background,
        overflow: "visible",
        isolation: "isolate",
        userSelect: "none",
        touchAction: "manipulation",
      }}
    >
      {/* Cord across the top with centre bead */}
      <svg
        width={box.w * zoom}
        height={box.h * zoom}
        viewBox={`0 0 ${box.w} ${box.h}`}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          pointerEvents: "none",
          transformOrigin: "0 0",
          transform: zoom === 1 ? undefined : `scale(${1 / zoom})`,
        }}
      >
        <path
          d={cordPath}
          stroke={adv.wireColor}
          strokeWidth={wireW / zoom}
          strokeOpacity={wireA}
          fill="none"
          strokeLinecap="round"
        />
        <circle cx={x0} cy={lineY} r={2.5} fill={adv.wireColor} />
        <circle cx={x1} cy={lineY} r={2.5} fill={adv.wireColor} />
        <circle cx={cx} cy={beadY} r={3.2} fill={adv.wireColor} />
      </svg>

      {/* Swings from the bead: string, clip, and 3D card */}
      <div
        ref={swingRef}
        style={{
          position: "absolute",
          left: cx,
          top: beadY,
          width: 0,
          height: 0,
          transformOrigin: "0 0",
          transform: `rotate(${adv.restAngle}deg) scale(${1 / zoom})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -wireW / 2,
            top: 0,
            width: wireW,
            height: cardOffset + px(30),
            background: adv.wireColor,
            opacity: wireA,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -Wc / 2,
            top: cardOffset,
            width: Wc,
            height: Hc,
            perspective: adv.perspective * zoom,
          }}
        >
          <div
            ref={cardRef}
            style={{
              position: "absolute",
              inset: 0,
              transformStyle: "preserve-3d",
              transformOrigin: "50% 50%",
            }}
          >
            {/* Front: artwork, name, type and stats */}
            <div style={{ ...faceBase, background: cardColor }}>
              <div style={keyline} />
              <div
                style={txt(15, adv.textColor, {
                  left: px(16),
                  top: px(17),
                  maxWidth: px(165),
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  fontWeight: weight(200),
                  letterSpacing: track("-0.01em"),
                })}
              >
                {cardName}
              </div>
              <div
                style={{
                  position: "absolute",
                  right: px(16),
                  top: px(19),
                  display: "flex",
                  gap: px(2),
                }}
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <svg key={i} viewBox="0 0 12 12" width={px(9)} height={px(9)} style={{ display: "block" }}>
                    <path
                      d="M6 0.8 L7.5 4.2 L11.2 4.6 L8.4 7.1 L9.2 10.8 L6 8.9 L2.8 10.8 L3.6 7.1 L0.8 4.6 L4.5 4.2 Z"
                      fill={i < stars ? adv.textColor : "rgba(0,0,0,0.12)"}
                    />
                  </svg>
                ))}
              </div>
              <div
                style={{
                  position: "absolute",
                  left: px(14),
                  top: px(40),
                  width: px(232),
                  height: px(174),
                  borderRadius: px(8),
                  overflow: "hidden",
                  background: artworkBg,
                  boxShadow: `inset 0 0 0 ${HAIR}px rgba(0,0,0,0.075)`,
                }}
              >
                {!(imgSrc && imgOk) &&
                  (monogram ? (
                    <MonogramArt text={monogram} />
                  ) : (
                    <AuroraArt id={uid} top={artworkBg} bottom={adv.skyBottom} />
                  ))}
                {imgSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imgSrc}
                    alt={cardName}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    ref={(el) => {
                      if (el && el.complete && el.naturalWidth > 0) setLoadedSrc(imgSrc);
                    }}
                    onLoad={() => setLoadedSrc(imgSrc)}
                    onError={() => setLoadedSrc("")}
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: imageFit === "cover" ? "cover" : "contain",
                      objectPosition: imageFit === "cover" ? artPin : "50% 50%",
                      transformOrigin: artPin,
                      transform: `scale(${Math.max(20, Math.min(300, imageSize)) / 100})`,
                      opacity: imgOk ? 1 : 0,
                      display: "block",
                    }}
                  />
                )}
              </div>
              <div
                style={{
                  position: "absolute",
                  left: px(14),
                  top: px(222),
                  width: px(232),
                  height: px(22),
                  borderRadius: px(6),
                  background: "rgba(0,0,0,0.05)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: `0 ${px(8)}px`,
                  boxSizing: "border-box",
                }}
              >
                <span style={{ ...txt(7.5, adv.textColor, caps), position: "static" }}>{cardType}</span>
                <Logo image={logo} size={px(14)}>
                  <SetGlyph size={px(10)} color={adv.textColor} />
                </Logo>
              </div>
              <div ref={statsRef}>
                {statList.map((s, i) => (
                  <React.Fragment key={i}>
                    <div style={txt(7, adv.mutedColor, { left: px(16), top: px(258 + i * rowGap), ...caps })}>
                      {s.label}
                    </div>
                    <div
                      style={{
                        position: "absolute",
                        left: Math.round(px(74)),
                        top: Math.round(px(262 + i * rowGap) - barH / 2),
                        width: Math.round(px(140)),
                        height: barH,
                        borderRadius: barH / 2,
                        background: "rgba(0,0,0,0.08)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        data-fill=""
                        style={{
                          width: `${s.value}%`,
                          height: "100%",
                          borderRadius: barH / 2,
                          background: adv.textColor,
                          transformOrigin: "0 50%",
                        }}
                      />
                    </div>
                    <div
                      style={txt(8.5, adv.textColor, {
                        right: px(16),
                        top: px(256.5 + i * rowGap),
                        fontWeight: weight(200),
                        ...nums,
                      })}
                    >
                      {s.value}
                    </div>
                  </React.Fragment>
                ))}
              </div>
              <div style={rule(326)} />
              <div style={txt(7, adv.textColor, { left: px(16), top: px(337), ...caps, ...nums })}>
                {cardNumber}
              </div>
              {back.illustrator && (
                <div style={txt(7, adv.mutedColor, { right: px(16), top: px(337) })}>
                  {back.illustrator}
                </div>
              )}
              <div
                ref={sheenRef}
                style={{
                  position: "absolute",
                  inset: 0,
                  background: holoGradient,
                  backgroundSize: "250% 250%",
                  mixBlendMode: "multiply",
                  opacity: 0,
                  pointerEvents: "none",
                }}
              />
              <div
                ref={glareFrontRef}
                style={{
                  position: "absolute",
                  inset: 0,
                  background: glareGradient,
                  backgroundSize: "250% 250%",
                  opacity: 0,
                  pointerEvents: "none",
                }}
              />
            </div>

            {/* Back: holographic foil with set emblem, rarity pill, and flavour text */}
            <div style={{ ...faceBase, transform: "rotateY(180deg)", background: adv.holoMint }}>
              <div
                ref={holoRef}
                style={{
                  position: "absolute",
                  inset: 0,
                  background: holoGradient,
                  backgroundSize: "250% 250%",
                  backgroundPosition: "50% 50%",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.06) 100%)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: keyInset,
                  borderRadius: keyRadius,
                  overflow: "hidden",
                }}
              >
                <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
                  <path d={latticePath} stroke="rgba(0,0,0,0.07)" strokeWidth={1} fill="none" />
                </svg>
              </div>
              <div style={keyline} />
              <div style={txt(7, adv.textColor, { left: px(16), top: px(18), ...caps })}>{back.setName}</div>
              <div style={txt(7, adv.mutedColor, { right: px(16), top: px(18), ...caps })}>{back.edition}</div>
              <div style={{ position: "absolute", left: px(130 - 54), top: px(60) }}>
                <Logo image={srcOf(back.logo) ? back.logo : logo} size={px(108)}>
                  <div style={{ opacity: 0.85 }}>
                    <Emblem size={px(108)} color={adv.textColor} />
                  </div>
                </Logo>
              </div>
              {back.rarityLabel && (
                <div
                  style={txt(7.5, adv.textColor, {
                    left: "50%",
                    top: px(190),
                    transform: "translateX(-50%)",
                    padding: `${px(5)}px ${px(10)}px`,
                    borderRadius: 999,
                    boxShadow: `inset 0 0 0 ${HAIR}px rgba(0,0,0,0.11)`,
                    background: "rgba(255,255,255,0.35)",
                    ...caps,
                  })}
                >
                  ✦ {back.rarityLabel} ✦
                </div>
              )}
              <div
                style={txt(10, adv.textColor, {
                  left: px(30),
                  top: px(228),
                  width: px(200),
                  whiteSpace: "normal",
                  lineHeight: f.lineHeight,
                  textAlign: f.textAlign,
                  fontStyle: "italic",
                })}
              >
                {back.flavour ? `“${back.flavour}”` : null}
              </div>
              <div style={rule(306)} />
              <div
                style={txt(16, adv.textColor, {
                  left: px(16),
                  top: px(318),
                  fontWeight: weight(100),
                  letterSpacing: track("-0.01em"),
                  ...nums,
                })}
              >
                {cardNumber}
              </div>
              <div style={txt(6.5, adv.mutedColor, { left: px(16), top: px(340), ...caps })}>Card No.</div>
              <div style={{ position: "absolute", right: px(16), top: px(320) }}>
                <Logo image={logo} size={px(24)}>
                  <SetGlyph size={px(24)} color={adv.textColor} />
                </Logo>
              </div>
              <div
                ref={glareBackRef}
                style={{
                  position: "absolute",
                  inset: 0,
                  background: glareGradient,
                  backgroundSize: "250% 250%",
                  opacity: (0.35 * adv.glare) / 100,
                  pointerEvents: "none",
                }}
              />
            </div>

            {/* Metal clip gripping the top edge of the card */}
            {["", "rotateY(180deg) "].map((turn) => (
              <div
                key={turn}
                style={{
                  position: "absolute",
                  left: Wc / 2 - px(9),
                  top: -px(9),
                  width: px(18),
                  height: px(14),
                  borderRadius: `${px(9)}px ${px(9)}px ${px(3)}px ${px(3)}px`,
                  background: "linear-gradient(180deg, #D9DCDF 0%, #9EA3A8 100%)",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.7)",
                  transform: `${turn}translateZ(0.5px)`,
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: px(4),
                    width: px(5),
                    height: px(5),
                    marginLeft: -px(2.5),
                    borderRadius: "50%",
                    background: "#7C8186",
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {adv.grain > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: GRAIN_URL,
            opacity: (adv.grain / 100) * 0.5,
            mixBlendMode: "overlay",
            pointerEvents: "none",
          }}
        />
      )}
      {adv.vignette > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${adv.vignette / 100}) 100%)`,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
