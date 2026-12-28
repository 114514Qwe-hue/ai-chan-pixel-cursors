export type EaseKind = "linear" | "inOut" | "out" | "in" | "outBack" | "snap";

export const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

export const clamp01 = (v: number): number => clamp(v, 0, 1);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const invLerp = (a: number, b: number, v: number): number =>
  a === b ? 0 : clamp01((v - a) / (b - a));

export function applyEase(x: number, kind: EaseKind = "inOut"): number {
  const t = clamp01(x);
  switch (kind) {
    case "linear":
      return t;
    case "inOut":
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    case "out":
      return 1 - Math.pow(1 - t, 3);
    case "in":
      return t * t * t;
    case "outBack": {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
    case "snap":
      return t >= 1 ? 1 : 0;
  }
}

export interface Keyframe {
  t: number;
  v: number;
  ease?: EaseKind;
}

export function evalTrack(keys: Keyframe[], t: number): number {
  if (keys.length === 0) return 0;
  if (t <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = (t - a.t) / Math.max(1e-6, b.t - a.t);
      const e = applyEase(p, b.ease ?? "inOut");
      return lerp(a.v, b.v, e);
    }
  }
  return last.v;
}

export interface PointKF {
  t: number;
  x: number;
  y: number;
  ease?: EaseKind;
}

export function evalPointTrack(keys: PointKF[], t: number): { x: number; y: number } {
  if (keys.length === 0) return { x: 0, y: 0 };
  if (t <= keys[0].t) return { x: keys[0].x, y: keys[0].y };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { x: last.x, y: last.y };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = (t - a.t) / Math.max(1e-6, b.t - a.t);
      const e = applyEase(p, b.ease ?? "inOut");
      return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) };
    }
  }
  return { x: last.x, y: last.y };
}
