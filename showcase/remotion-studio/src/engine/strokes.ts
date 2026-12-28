import strokeDataRaw from "../data/strokePaths.json";
import { applyEase, clamp01, lerp } from "./math";
import { WORLD } from "./worldLayout";

export interface HLine {
  y0: number;
  y1: number;
  x0: number;
  x1: number;
}

export interface VCol {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const STROKE_DATA = strokeDataRaw as unknown as {
  doodleColor: string;
  doodleTrail: [number, number][];
  notepadHLines: HLine[];
  notepadVCols: VCol[];
  brushInner: [number, number][];
  brushBridge: [number, number][];
  brushCol: [number, number][];
};

// Notepad 相对偏移（来自 partOffsets.json 0.00 误差）
const NPD_H_OX = 64;
const NPD_H_OY = 224;
const NPD_V_OX = 592;
const NPD_V_OY = 216;

/**
 * 计算 Notepad 左栏横排打字进度与光标精确世界坐标（20.55 – 22.25s）
 * 前 6 行作为已有手账内容默认呈现，Gemini 娘从容续写最后 3 行（每行 ~0.56s，清晰不鬼畜！）
 */
export function evalNotepadHorizontal(t: number): {
  active: boolean;
  lineReveal: number[]; // 每行 0..1 显现比例
  cursorWorld: { x: number; y: number };
} {
  const lines = STROKE_DATA.notepadHLines;
  const PRE_FILLED = Math.max(0, lines.length - 3); // 前 6 行已有，仅续写最后 3 行
  const activeLines = lines.slice(PRE_FILLED);
  const widths = activeLines.map((l) => Math.max(20, l.x1 - l.x0));
  const totalW = widths.reduce((a, b) => a + b, 0);
  const p = clamp01((t - 20.55) / 1.70);
  let budget = p * totalW;

  const lineReveal: number[] = lines.map((_, idx) => (idx < PRE_FILLED ? 1 : 0));
  const firstActive = activeLines[0] ?? lines[0];
  let cx = WORLD.notepad.x + NPD_H_OX + firstActive.x0;
  let cy = WORLD.notepad.y + NPD_H_OY + (firstActive.y0 + firstActive.y1) / 2;

  for (let k = 0; k < activeLines.length; k++) {
    const idx = PRE_FILLED + k;
    const l = activeLines[k];
    const w = widths[k];
    if (budget <= 0) {
      lineReveal[idx] = 0;
    } else if (budget >= w) {
      lineReveal[idx] = 1;
      budget -= w;
      cx = WORLD.notepad.x + NPD_H_OX + l.x1;
      cy = WORLD.notepad.y + NPD_H_OY + (l.y0 + l.y1) / 2;
    } else {
      const frac = budget / w;
      lineReveal[idx] = frac;
      cx = WORLD.notepad.x + NPD_H_OX + lerp(l.x0, l.x1, frac);
      cy = WORLD.notepad.y + NPD_H_OY + (l.y0 + l.y1) / 2;
      budget = 0;
    }
  }

  return {
    active: t >= 20.55 && t <= 22.25,
    lineReveal,
    cursorWorld: { x: cx, y: cy },
  };
}

/**
 * 计算 Notepad 右栏竖排写字进度（22.65 – 24.85s）
 * 右侧 7 列作为已有竖排手账默认呈现，歪头猫娘从容慢写最后 3 列（每列 ~0.73s，镜头稳停清晰可见！）
 */
export function evalNotepadVertical(t: number): {
  active: boolean;
  colReveal: number[]; // 按原数组索引对应的 0..1 显现比例
  cursorWorld: { x: number; y: number };
} {
  const cols = STROKE_DATA.notepadVCols;
  // 竖排阅读/书写习惯：从最右一列往左写
  const order = cols.map((_, i) => i).reverse();
  const PRE_FILLED_COUNT = Math.max(0, order.length - 3); // 先保留最右 8 列已有，慢写最后 3 列
  const activeOrder = order.slice(PRE_FILLED_COUNT);

  const heights = activeOrder.map((idx) => Math.max(20, cols[idx].y1 - cols[idx].y0));
  const totalH = heights.reduce((a, b) => a + b, 0);
  const p = clamp01((t - 22.65) / 2.20);
  let budget = p * totalH;

  const colReveal = new Array(cols.length).fill(0);
  for (let k = 0; k < PRE_FILLED_COUNT; k++) {
    colReveal[order[k]] = 1;
  }

  const firstCol = cols[activeOrder[0] ?? order[0]];
  let cx = WORLD.notepad.x + NPD_V_OX + (firstCol.x0 + firstCol.x1) / 2;
  let cy = WORLD.notepad.y + NPD_V_OY + firstCol.y0;

  for (let k = 0; k < activeOrder.length; k++) {
    const idx = activeOrder[k];
    const c = cols[idx];
    const h = heights[k];
    if (budget <= 0) {
      colReveal[idx] = 0;
    } else if (budget >= h) {
      colReveal[idx] = 1;
      budget -= h;
      cx = WORLD.notepad.x + NPD_V_OX + (c.x0 + c.x1) / 2;
      cy = WORLD.notepad.y + NPD_V_OY + c.y1;
    } else {
      const frac = budget / h;
      colReveal[idx] = frac;
      cx = WORLD.notepad.x + NPD_V_OX + (c.x0 + c.x1) / 2;
      cy = WORLD.notepad.y + NPD_V_OY + lerp(c.y0, c.y1, frac);
      budget = 0;
    }
  }

  return {
    active: t >= 22.65 && t <= 24.85,
    colReveal,
    cursorWorld: { x: cx, y: cy },
  };
}

/**
 * Paint 涂鸦 + T2 一笔画跨幕至 Spreadsheet 左边框截断停止
 * - 画布内波浪涂鸦：26.00 – 27.25s
 * - 冲出画布跨过方格纸至 Spreadsheet 左边框截断：27.25 – 28.55s
 */
export function evalFullPixelBrush(t: number): {
  active: boolean;
  innerCount: number;
  bridgeCount: number;
  colCount: number;
  tipWorld: { x: number; y: number };
} {
  const inner = STROKE_DATA.brushInner;
  const bridge = STROKE_DATA.brushBridge;

  const p1 = clamp01((t - 26.0) / 1.25);
  const p2 = clamp01((t - 27.25) / 1.30);

  const innerCount = Math.round(inner.length * p1);
  const bridgeCount = Math.round(bridge.length * p2);

  let tip = inner[0];
  if (bridgeCount > 0) {
    tip = bridge[Math.min(bridge.length - 1, bridgeCount - 1)];
  } else if (innerCount > 0) {
    tip = inner[Math.min(inner.length - 1, innerCount - 1)];
  }

  return {
    active: t >= 26.0 && t <= 28.55,
    innerCount,
    bridgeCount,
    colCount: 0,
    tipWorld: { x: tip[0], y: tip[1] },
  };
}

/**
 * 第六幕 25 Grabbing 精确物理拖拽状态（画面与光标共享同一真源！）：
 * - 70.50–71.45s：真抓山水画内部向左上拖动 (-160px, -36px)，71.45–71.75s 边界轻回弹 (+18px)
 * - 72.05–72.80s：第一下死抠方格纸世界点 (VWR.x + 690) 硬拽长卷 +260px
 * - 73.15–73.90s：第二下死抠方格纸世界点 (VWR.x + 960) 再硬拽长卷 +260px
 */
export function evalGrabbingPhysics(t: number): {
  paintingDx: number;
  paintingDy: number;
  camExtraX: number;
  paperGripActive: boolean;
  paperGripPoint: { x: number; y: number };
  cursorOverride: { x: number; y: number } | null;
} {
  const VWR = WORLD.viewer;

  // 1) 山水画内部真实平移
  let paintingDx = 0;
  let paintingDy = 0;
  if (t >= 70.5) {
    const dragP = applyEase(clamp01((t - 70.5) / 0.92), "inOut");
    const bounceP = applyEase(clamp01((t - 71.42) / 0.30), "out");
    paintingDx = -156 * dragP + 16 * bounceP;
    paintingDy = -36 * dragP + 6 * bounceP;
  }

  // 2) 两次死抠方格纸硬拽长卷的摄像机附加偏移
  const tug1 = applyEase(clamp01((t - 72.05) / 0.72), "inOut");
  const tug2 = applyEase(clamp01((t - 73.15) / 0.72), "inOut");
  const camExtraX = tug1 * 260 + tug2 * 260;

  // 3) 光标严格物理锁定坐标
  let cursorOverride: { x: number; y: number } | null = null;
  let paperGripActive = false;
  let paperGripPoint = { x: VWR.x + 690, y: VWR.y + 295 };

  if (t >= 70.5 && t < 71.75) {
    // 爪子死死按在山水画上的同一点随画一起移动！
    cursorOverride = {
      x: VWR.x + 415 + paintingDx,
      y: VWR.y + 295 + paintingDy,
    };
  } else if (t >= 71.75 && t < 72.05) {
    // 松开山水画，伸手移向右侧方格纸抓点 1
    const p = applyEase(clamp01((t - 71.75) / 0.30), "inOut");
    cursorOverride = {
      x: lerp(VWR.x + 415 + paintingDx, VWR.x + 690, p),
      y: lerp(VWR.y + 295 + paintingDy, VWR.y + 295, p),
    };
  } else if (t >= 72.05 && t < 72.80) {
    // 第一下：世界坐标死死钉在纸面 (VWR.x + 690) 不动！纸和窗口跟着她一起往左硬拽！
    cursorOverride = { x: VWR.x + 690, y: VWR.y + 295 };
    paperGripActive = true;
    paperGripPoint = { x: VWR.x + 690, y: VWR.y + 295 };
  } else if (t >= 72.80 && t < 73.15) {
    // 松手快速向右移到纸面新抓点 2
    const p = applyEase(clamp01((t - 72.80) / 0.35), "inOut");
    cursorOverride = {
      x: lerp(VWR.x + 690, VWR.x + 960, p),
      y: VWR.y + 295 - Math.sin(p * Math.PI) * 28,
    };
  } else if (t >= 73.15 && t < 73.92) {
    // 第二下：世界坐标再次死死钉在纸面 (VWR.x + 960) 不动！再硬拽 260px！
    cursorOverride = { x: VWR.x + 960, y: VWR.y + 295 };
    paperGripActive = true;
    paperGripPoint = { x: VWR.x + 960, y: VWR.y + 295 };
  } else if (t >= 73.92 && t < 74.50) {
    // 松手飞回看图器左下角「放大加号」按钮衔接 26 ZoomIn
    const p = applyEase(clamp01((t - 73.92) / 0.58), "inOut");
    cursorOverride = {
      x: lerp(VWR.x + 960, VWR.x + 68, p),
      y: lerp(VWR.y + 295, VWR.y + 530, p),
    };
  }

  return {
    paintingDx,
    paintingDy,
    camExtraX,
    paperGripActive,
    paperGripPoint,
    cursorOverride,
  };
}
