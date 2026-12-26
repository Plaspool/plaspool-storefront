/** Small drawings for the four steps, in the brand's own colours. */

const INK = "#231c50";
const MID = "#8f88c4";
const SOFT = "#dcd9ec";
const HOT = "#f58a24";

function Cube({ x, y, s, top = SOFT, left = MID, right = INK }: { x: number; y: number; s: number; top?: string; left?: string; right?: string }) {
  const h = s / 2;
  return (
    <g>
      <path d={`M${x} ${y - s}l${s} ${h}-${s} ${h}-${s}-${h}z`} fill={top} />
      <path d={`M${x - s} ${y - h}l${s} ${h}v${s}l-${s}-${h}z`} fill={left} />
      <path d={`M${x + s} ${y - h}l-${s} ${h}v${s}l${s}-${h}z`} fill={right} />
    </g>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" className="h-auto w-full max-w-[11rem]">
      <ellipse cx="80" cy="108" rx="58" ry="6" fill={SOFT} opacity="0.6" />
      {children}
    </svg>
  );
}

export function SendArt() {
  return (
    <Frame>
      <path d="M44 12h50l22 22v66a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6z" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <path d="M94 12v16a6 6 0 0 0 6 6h16" fill={SOFT} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <Cube x={77} y={68} s={20} />
      <circle cx="118" cy="92" r="16" fill={HOT} />
      <path d="M118 100V85m-6 6 6-6 6 6" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

export function PriceArt() {
  return (
    <Frame>
      <path d="M34 20h92a8 8 0 0 1 8 8v48a8 8 0 0 1-8 8H76l-20 18V84H34a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M46 66V38l18 28V38M41 48h28M41 56h28" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M82 45h34M82 59h22" stroke={MID} strokeWidth="5" strokeLinecap="round" />
      <circle cx="128" cy="84" r="15" fill={HOT} />
      <path d="m121 84 5 5 9-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

export function PrinterArt() {
  return (
    <Frame>
      <path d="M36 14h88v84H36z" fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M28 98h104v8H28z" fill={INK} />
      <path d="M36 36h88" stroke={MID} strokeWidth="5" />
      <path d="M70 28h20v16l-6 8h-8l-6-8z" fill={INK} />
      <path d="M80 52v7" stroke={HOT} strokeWidth="3" strokeLinecap="round" />
      <path d="M50 92h60" stroke={SOFT} strokeWidth="6" strokeLinecap="round" />
      <path d="M62 85h36M62 78h36M62 71h36M66 64h28" stroke={HOT} strokeWidth="5.5" strokeLinecap="round" />
    </Frame>
  );
}

export function DeliverArt() {
  return (
    <Frame>
      <Cube x={80} y={58} s={42} top="#f1c9a0" left="#e0a56c" right="#c98847" />
      <path d="m59 26.500 42 21v14l-10-5V52.500l-42-21z" fill="#fff" opacity="0.85" />
      <path d="M118 22c0 11-14 24-14 24S90 33 90 22a14 14 0 0 1 28 0z" fill={INK} />
      <circle cx="104" cy="22" r="5.500" fill="#fff" />
    </Frame>
  );
}
