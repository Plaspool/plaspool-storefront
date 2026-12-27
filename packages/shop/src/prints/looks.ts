export type Trio = [number, number, number];

/** How a printed material catches the light. `lines` is how clearly its layers show. */
export interface Look {
  roughness: number;
  clearcoat: number;
  metalness: number;
  lines: number;
  /** How far it squashes when picked. */
  bounce: number;
}

const PLA: Look = { roughness: 0.48, clearcoat: 0, metalness: 0, lines: 0.42, bounce: 0.05 };

const LOOKS: [RegExp, Look][] = [
  [/silk|metal/i, { roughness: 0.25, clearcoat: 0.6, metalness: 0.55, lines: 0.35, bounce: 0.05 }],
  [/petg/i, { roughness: 0.14, clearcoat: 1, metalness: 0, lines: 0.3, bounce: 0.05 }],
  [/tpu|flex/i, { roughness: 0.62, clearcoat: 0.12, metalness: 0, lines: 0.3, bounce: 0.3 }],
  [/asa/i, { roughness: 0.95, clearcoat: 0, metalness: 0, lines: 0.4, bounce: 0.05 }],
  [/abs/i, { roughness: 0.7, clearcoat: 0.1, metalness: 0, lines: 0.28, bounce: 0.05 }],
];

export const lookOf = (material: string): Look => LOOKS.find(([name]) => name.test(material))?.[1] ?? PLA;

export const ABOUT_MATERIAL: Record<string, string> = {
  PLA: "Firm and neat. Good for most things.",
  PETG: "Shiny and tough. Fine with water.",
  ABS: "Strong. Handles heat well.",
  ASA: "Matte. Made for sun and rain.",
  TPU: "Bends and bounces like rubber.",
};

export const COLOURS: { name: string; hex: string }[] = [
  { name: "Black", hex: "#1d1d20" },
  { name: "White", hex: "#f4f3ef" },
  { name: "Grey", hex: "#8b8d93" },
  { name: "Red", hex: "#d0252c" },
  { name: "Orange", hex: "#f2741f" },
  { name: "Yellow", hex: "#f5c518" },
  { name: "Green", hex: "#2f9e4f" },
  { name: "Blue", hex: "#1f5fd0" },
  { name: "Purple", hex: "#6b3fb5" },
  { name: "Pink", hex: "#ee6fa3" },
  { name: "Brown", hex: "#70452b" },
  { name: "Clear", hex: "#dfe8ee" },
];

/** Shown until a colour is picked, or when we can't tell what was typed. */
const UNPICKED = "#5b54c9";
const UNKNOWN = "#b9b6c6";

/** The nearest screen colour to what somebody typed: "navy", "dark green" and "light sky blue" all work. */
export function shadeOf(colour: string, known?: string): { hex: string; clear: boolean } {
  const typed = colour.trim().toLowerCase();
  if (!typed) return { hex: UNPICKED, clear: false };
  const clear = /clear|transparent|see.?through|natural/.test(typed);
  if (known && !clear) return { hex: known, clear };
  const ours = (word: string) => COLOURS.find((c) => c.name.toLowerCase() === word)?.hex;
  if (clear) return { hex: ours("clear")!, clear };
  const words = typed.split(/[^a-z#0-9]+/).filter(Boolean);
  const css = (name: string) => (typeof CSS !== "undefined" && CSS.supports("color", name) ? name : undefined);
  const hex = ours(typed) ?? css(words.join("")) ?? words.map((w) => (ours(w) ? undefined : css(w))).find(Boolean) ?? words.map(ours).findLast(Boolean) ?? UNKNOWN;
  return { hex, clear };
}

export interface Familiar {
  name: string;
  upTo: number;
  /** Width, height and thickness in mm, standing up. */
  size: Trio;
  /** Rectangles on its face as fractions: left, bottom, width, height. */
  marks: [number, number, number, number][];
}

const FAMILIAR: Familiar[] = [
  {
    name: "a bank card",
    upTo: 110,
    size: [86, 54, 1],
    marks: [[0.1, 0.48, 0.16, 0.22], [0.1, 0.24, 0.8, 0.07], [0.1, 0.1, 0.4, 0.06]],
  },
  { name: "a phone", upTo: 240, size: [72, 150, 8], marks: [[0.05, 0.03, 0.9, 0.94]] },
  {
    name: "an A4 page",
    upTo: Infinity,
    size: [210, 297, 1],
    marks: [
      [0.12, 0.82, 0.45, 0.05],
      [0.12, 0.68, 0.76, 0.025],
      [0.12, 0.58, 0.76, 0.025],
      [0.12, 0.48, 0.76, 0.025],
      [0.12, 0.38, 0.76, 0.025],
      [0.12, 0.28, 0.5, 0.025],
    ],
  },
];

export const familiarTo = (mm: Trio): Familiar => FAMILIAR.find((f) => Math.max(...mm) <= f.upTo)!;

export function describeSize(mm: Trio): string {
  const { name, size } = familiarTo(mm);
  const ratio = Math.max(...mm) / Math.max(...size);
  if (ratio < 0.4) return `Much smaller than ${name}`;
  if (ratio < 0.85) return `Smaller than ${name}`;
  if (ratio <= 1.15) return `About as long as ${name}`;
  if (ratio < 1.8) return `A bit longer than ${name}`;
  if (ratio < 2.5) return `About twice as long as ${name}`;
  return `About ${Math.round(ratio)} times as long as ${name}`;
}

/** Length, width and height, in the same colours on the drawing and beside the boxes. */
export const SIDE_COLOURS: [string, string, string] = ["#f58a24", "#12a594", "#d6409f"];
