import { staticFile } from "remotion";
import manifestRaw from "./assetsManifest.json";
import offsetsRaw from "./partOffsets.json";
import timelineRaw from "./timeline.json";

export interface ActInfo {
  id: number;
  name: string;
  en: string;
  start: number;
  end: number;
  color: string;
}

export interface UnlockInfo {
  order: number;
  state: string;
  cn: string;
  act: number;
  ext: boolean;
  fps: number;
  t: number;
  milestone?: string;
  milestone_after?: { t: number; text: string };
}

export interface TimelineData {
  bpm: number;
  beatSec: number;
  barSec: number;
  fps: number;
  durationSec: number;
  totalFrames: number;
  acts: ActInfo[];
  unlocks: UnlockInfo[];
  scrollSpeedKeyframes: [number, number][];
}

export const TIMELINE = timelineRaw as unknown as TimelineData;

const MANIFEST = manifestRaw as unknown as {
  fontPath: string;
  paths: Record<string, string>;
  sizes: Record<string, [number, number]>;
};

export interface PartBox {
  x: number;
  y: number;
  w: number;
  h: number;
  err: number;
}

export const PART_OFFSETS = offsetsRaw as Record<string, Record<string, PartBox>>;

export const COLORS = {
  baseCanvas: "#F5F4FB",
  secondarySurface: "#E1E0F2",
  cardHighlight: "#FFFFFF",
  borderGrid: "#D4D6EE",
  primaryInk: "#120E1A",
  deepIndigo: "#2C2A5C",
  mediumPeriwinkle: "#5C5CC6",
  lightIndigo: "#7C84F0",
  accentCyan: "#80E0FF",
  accentSky: "#5698FF",
  accentOrchid: "#E27EFF",
  accentGold: "#FCDA78",
  accentPink: "#FF5CA8",
} as const;

export const FONT_FAMILY = "'FusionPixel12', 'Microsoft YaHei', sans-serif";
export const FONT_URL = MANIFEST.fontPath ? staticFile(MANIFEST.fontPath) : "";

export function assetUrl(stem: string): string {
  const rel = MANIFEST.paths[stem];
  if (!rel) {
    throw new Error(`Missing asset in manifest: ${stem}`);
  }
  return staticFile(rel);
}

export function assetSize(stem: string): [number, number] {
  return MANIFEST.sizes[stem] ?? [100, 100];
}

export function derivedUrl(filename: string): string {
  return staticFile(`assets/derived/${filename}`);
}

export function spriteUrl(state: string, frameIndex0to11: number): string {
  const idx = ((frameIndex0to11 % 12) + 12) % 12;
  const padded = String(idx).padStart(2, "0");
  return staticFile(`sprites/${state}/${state}_${padded}.png`);
}

export function partBox(windowStem: string, partStem: string): PartBox {
  const win = PART_OFFSETS[windowStem];
  if (!win || !win[partStem]) {
    return { x: 0, y: 0, w: 0, h: 0, err: 999 };
  }
  return win[partStem];
}

export const ACT_BY_ID: Record<number, ActInfo> = Object.fromEntries(
  TIMELINE.acts.map((a) => [a.id, a])
);

export const UNLOCK_BY_STATE: Record<string, UnlockInfo> = Object.fromEntries(
  TIMELINE.unlocks.map((u) => [u.state, u])
);
