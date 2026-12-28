import React from "react";
import { Img } from "remotion";
import {
  COLORS,
  FONT_FAMILY,
  TIMELINE,
  assetUrl,
  partBox,
  spriteUrl,
} from "../data/assets";
import { applyEase, clamp01, lerp } from "../engine/math";
import {
  STROKE_DATA,
  evalFullPixelBrush,
  evalGrabbingPhysics,
  evalNotepadHorizontal,
  evalNotepadVertical,
} from "../engine/strokes";
import { SCREEN_H, SCREEN_W, WORLD } from "../engine/worldLayout";

interface WorldProps {
  t: number;
  camX: number;
  camY: number;
  zoom: number;
}

/** 视口裁剪工具：如果物体距离当前摄像机视野太远，直接跳过渲染，极大提升渲染速度！ */
function isVisibleX(wx: number, w: number, camX: number, zoom: number): boolean {
  const halfSpan = SCREEN_W / (2 * Math.max(0.4, zoom)) + 650;
  return wx + w >= camX - halfSpan && wx <= camX + halfSpan;
}

/**
 * 开场区：旋转四角星 + 撞星爆闪 + 打字机片名（写在方格纸上，随卷轴被带走）
 */
const IntroScene: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  if (!isVisibleX(-500, 1400, camX, zoom)) return null;

  const crashed = t >= 2.0;
  const burstP = clamp01((t - 2.0) / 0.55);

  const titleFull = "Gemini 娘 · 32 种动态像素鼠标指针";
  const subFull = "17 Windows 原生 + 15 Windhawk 扩展 · 128×128 零位移";
  const charsShown = t < 3.9 ? 0 : Math.min(titleFull.length, Math.floor((t - 3.9) * 26));
  const subOpacity = clamp01((t - 4.45) / 0.35);

  return (
    <>
      {/* 撞击前自转的 Gemini 四角星 */}
      {!crashed && (
        <Img
          src={assetUrl("配件_Gemini四角星")}
          style={{
            position: "absolute",
            left: WORLD.introStar.x,
            top: WORLD.introStar.y,
            width: 112,
            height: 112,
            transform: `translate(-50%, -50%) rotate(${t * 75}deg) scale(${1 + Math.sin(t * 4) * 0.08})`,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 0 18px rgba(128,224,255,0.75))",
          }}
        />
      )}

      {/* 2.0s 撞星像素爆闪与散开烟雾星环 */}
      {crashed && burstP < 1 && (
        <div
          style={{
            position: "absolute",
            left: WORLD.introStar.x,
            top: WORLD.introStar.y,
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 240,
              height: 240,
              borderRadius: "50%",
              border: `6px solid ${COLORS.accentGold}`,
              transform: `translate(-50%, -50%) scale(${0.2 + burstP * 1.4})`,
              opacity: 1 - burstP,
            }}
          />
          <Img
            src={assetUrl("符号_四角闪星_双颗")}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 160,
              height: 160,
              transform: `translate(-50%, -50%) scale(${0.5 + burstP * 1.3}) rotate(${burstP * 40}deg)`,
              opacity: 1 - burstP,
              imageRendering: "pixelated",
            }}
          />
        </div>
      )}

      {/* 打字机片名（也是方格纸上的元素，随着卷轴左移出画） */}
      {charsShown > 0 && (
        <div
          style={{
            position: "absolute",
            left: WORLD.introTitle.x,
            top: WORLD.introTitle.y,
            transform: "translate(-50%, -50%)",
            textAlign: "center",
            fontFamily: FONT_FAMILY,
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              fontSize: 44,
              color: COLORS.deepIndigo,
              textShadow: "3px 3px 0 #FFFFFF, 5px 5px 0 rgba(124,132,240,0.32)",
              letterSpacing: 2,
            }}
          >
            {titleFull.slice(0, charsShown)}
            {charsShown < titleFull.length && (
              <span style={{ color: COLORS.accentPink }}>▌</span>
            )}
          </div>
          <div
            style={{
              marginTop: 12,
              fontSize: 20,
              color: COLORS.mediumPeriwinkle,
              opacity: subOpacity,
              backgroundColor: "rgba(255,255,255,0.85)",
              border: `2px solid ${COLORS.deepIndigo}`,
              display: "inline-block",
              padding: "4px 16px",
            }}
          >
            {subFull}
          </div>
        </div>
      )}
    </>
  );
};

/**
 * 第一幕：开机对话框（Dialog · 01–06）
 * 严格分层渲染：空白底窗 + 问号/关闭按钮状态 + 15 格动态进度条 + 卡住闪烁 + 拒绝摇头 + More Info 发光
 */
const Act1Dialog: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  const box = WORLD.dialog;
  if (!isVisibleX(box.x, box.w, camX, zoom)) return null;

  const qBtn = partBox("Dialog_完整窗口", "Dialog_标题栏按钮_问号");
  const xBtn = partBox("Dialog_完整窗口", "Dialog_标题栏按钮_关闭X");
  const okBtn = partBox("Dialog_完整窗口", "Dialog_按钮_OK");
  const linkBtn = partBox("Dialog_完整窗口", "Dialog_链接_MoreInfo");

  // 拒绝关闭左右摇头（13.5–14.3s）
  let shakeX = 0;
  if (t >= 13.5 && t <= 14.3) {
    const p = (t - 13.5) / 0.8;
    shakeX = Math.sin(p * Math.PI * 5) * (1 - p) * 26;
  }

  // 问号按钮按下 & 冒出问号气泡（7.5–9.2s）
  const helpPressed = t >= 7.5 && t <= 7.85;
  const showHelpBubble = t >= 7.6 && t <= 9.3;
  const bubbleP = applyEase(clamp01((t - 7.6) / 0.25), "outBack");

  // 进度格逻辑（空槽在 (104, 188)，共 15 格，起点 x=128, 步长 52px, y=208）
  let filledBlocks = 0;
  let stallBlink = false;
  if (t >= 9.5 && t < 11.5) {
    filledBlocks = Math.min(7, Math.floor((t - 9.5) / 0.28) + 1);
  } else if (t >= 11.5 && t < 15.2) {
    filledBlocks = 7;
    stallBlink = Math.floor((t - 11.5) * 6) % 2 === 0;
  } else if (t >= 15.2) {
    filledBlocks = 15;
  }

  const denyFlash = t >= 13.5 && t <= 14.4 && Math.floor((t - 13.5) * 14) % 2 === 0;
  const linkGlow = t >= 15.2;

  return (
    <div
      style={{
        position: "absolute",
        left: box.x + shakeX,
        top: box.y,
        width: box.w,
        height: box.h,
      }}
    >
      {/* 空白底窗 */}
      <Img
        src={assetUrl("Dialog_空白底窗_无进度条无按钮")}
        style={{
          position: "absolute",
          inset: 0,
          width: box.w,
          height: box.h,
          imageRendering: "pixelated",
          filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
        }}
      />

      {/* 标题栏问号按钮 */}
      <Img
        src={assetUrl("Dialog_标题栏按钮_问号")}
        style={{
          position: "absolute",
          left: qBtn.x,
          top: qBtn.y + (helpPressed ? 4 : 0),
          width: qBtn.w,
          height: qBtn.h,
          imageRendering: "pixelated",
        }}
      />

      {/* 标题栏关闭按钮（13.5s 拒绝红闪） */}
      <Img
        src={assetUrl("Dialog_标题栏按钮_关闭X")}
        style={{
          position: "absolute",
          left: xBtn.x,
          top: xBtn.y,
          width: xBtn.w,
          height: xBtn.h,
          imageRendering: "pixelated",
          filter: denyFlash ? "sepia(1) saturate(6) hue-rotate(-40deg) brightness(1.2)" : "none",
        }}
      />

      {/* 进度条空槽 */}
      <Img
        src={assetUrl("Dialog_进度条_空槽")}
        style={{
          position: "absolute",
          left: 104,
          top: 188,
          width: 864,
          height: 104,
          imageRendering: "pixelated",
        }}
      />

      {/* 逐格填入的紫蓝/青蓝进度格 */}
      {Array.from({ length: filledBlocks }, (_, i) => (
        <Img
          key={i}
          src={assetUrl(i < 7 ? "Dialog_进度格_紫蓝" : "Dialog_进度格_青蓝")}
          style={{
            position: "absolute",
            left: 128 + i * 52,
            top: 208,
            width: 40,
            height: 60,
            imageRendering: "pixelated",
          }}
        />
      ))}
      {/* 卡住时第 8 格青蓝反复闪烁 */}
      {stallBlink && (
        <Img
          src={assetUrl("Dialog_进度格_青蓝")}
          style={{
            position: "absolute",
            left: 128 + 7 * 52,
            top: 208,
            width: 40,
            height: 60,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 0 10px #80E0FF)",
          }}
        />
      )}

      {/* OK 按钮 */}
      <Img
        src={assetUrl("Dialog_按钮_OK")}
        style={{
          position: "absolute",
          left: okBtn.x,
          top: okBtn.y,
          width: okBtn.w,
          height: okBtn.h,
          imageRendering: "pixelated",
        }}
      />

      {/* More Info 链接（填满后下划线发光） */}
      <Img
        src={assetUrl("Dialog_链接_MoreInfo")}
        style={{
          position: "absolute",
          left: linkBtn.x,
          top: linkBtn.y,
          width: linkBtn.w,
          height: linkBtn.h,
          imageRendering: "pixelated",
          filter: linkGlow
            ? `drop-shadow(0 0 ${8 + Math.sin(t * 14) * 5}px #80E0FF) brightness(1.12)`
            : "none",
        }}
      />

      {/* Help 问号小气泡 */}
      {showHelpBubble && (
        <div
          style={{
            position: "absolute",
            left: qBtn.x - 16,
            top: qBtn.y - 68,
            transform: `scale(${bubbleP})`,
            backgroundColor: COLORS.accentGold,
            color: COLORS.primaryInk,
            border: `3px solid ${COLORS.deepIndigo}`,
            padding: "4px 14px",
            fontFamily: FONT_FAMILY,
            fontSize: 18,
            boxShadow: "4px 4px 0 rgba(44,42,92,0.2)",
            whiteSpace: "nowrap",
          }}
        >
          ? 需要帮助吗喵~
        </div>
      )}
    </div>
  );
};

/**
 * 第二幕：书写台（Notepad 逐行/逐列真实打字 + Paint 全 4px 像素铅笔紧跟一笔画冲出画布直刷第三幕列宽线！）
 */
const Act2Desk: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  const npd = WORLD.notepad;
  const pnt = WORLD.paint;
  const sht = WORLD.sheet;
  if (!isVisibleX(npd.x, sht.x + sht.w - npd.x, camX, zoom)) return null;

  const hText = partBox("Notepad_完整窗口", "Notepad_左栏_横排文字条");
  const vText = partBox("Notepad_完整窗口", "Notepad_右栏_竖排文字条");
  const pencilBtn = partBox("Paint_完整窗口", "Paint_工具按钮_铅笔");

  // 逐行横排打字 / 逐列竖排写字精确遮罩
  const npdH = evalNotepadHorizontal(t);
  const npdV = evalNotepadVertical(t);

  // Paint + T2 跨幕 + 列宽线全 4px 像素块一笔画（全程同色 #80E0FF、同 4px 像素阶梯、零矢量违和感！）
  const brush = evalFullPixelBrush(t);
  const showBrush = t >= 26.0;
  // 把三段已绘制的 4px 像素点拼成连续数组（画布内 + 跨方格纸 + 29.0s前垂直刷列线）
  const activeInner = STROKE_DATA.brushInner.slice(0, brush.innerCount);
  const activeBridge = STROKE_DATA.brushBridge.slice(0, brush.bridgeCount);

  return (
    <>
      {/* Notepad 窗口 */}
      <div style={{ position: "absolute", left: npd.x, top: npd.y, width: npd.w, height: npd.h }}>
        <Img
          src={assetUrl("Notepad_空白双栏底窗")}
          style={{
            position: "absolute",
            inset: 0,
            width: npd.w,
            height: npd.h,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
          }}
        />
        {/* 左栏横排文字：前 6 行默认呈现，20.55–22.25s 从容续写最后 3 行 */}
        <svg
          width={hText.w}
          height={hText.h}
          style={{ position: "absolute", left: hText.x, top: hText.y, overflow: "hidden" }}
        >
          <defs>
            <clipPath id="npd-h-clip">
              {STROKE_DATA.notepadHLines.map((line, i) => {
                const frac = npdH.lineReveal[i] ?? 0;
                if (frac <= 0) return null;
                const w = (line.x1 - line.x0 + 4) * frac;
                return (
                  <rect
                    key={i}
                    x={line.x0 - 2}
                    y={line.y0 - 4}
                    width={w}
                    height={line.y1 - line.y0 + 8}
                  />
                );
              })}
            </clipPath>
          </defs>
          <image
            href={assetUrl("Notepad_左栏_横排文字条")}
            width={hText.w}
            height={hText.h}
            clipPath="url(#npd-h-clip)"
            style={{ imageRendering: "pixelated" }}
          />
        </svg>
        {/* 右栏竖排文字：右侧已有手账默认呈现，22.65–24.85s 稳停慢写最后 3 列 */}
        <svg
          width={vText.w}
          height={vText.h}
          style={{ position: "absolute", left: vText.x, top: vText.y, overflow: "hidden" }}
        >
          <defs>
            <clipPath id="npd-v-clip">
              {STROKE_DATA.notepadVCols.map((col, i) => {
                const frac = npdV.colReveal[i] ?? 0;
                if (frac <= 0) return null;
                const h = (col.y1 - col.y0 + 4) * frac;
                return (
                  <rect
                    key={i}
                    x={col.x0 - 4}
                    y={col.y0 - 2}
                    width={col.x1 - col.x0 + 8}
                    height={h}
                  />
                );
              })}
            </clipPath>
          </defs>
          <image
            href={assetUrl("Notepad_右栏_竖排文字条")}
            width={vText.w}
            height={vText.h}
            clipPath="url(#npd-v-clip)"
            style={{ imageRendering: "pixelated" }}
          />
        </svg>
      </div>

      {/* Paint 窗口 */}
      <div style={{ position: "absolute", left: pnt.x, top: pnt.y, width: pnt.w, height: pnt.h }}>
        <Img
          src={assetUrl("Paint_空白画布底窗")}
          style={{
            position: "absolute",
            inset: 0,
            width: pnt.w,
            height: pnt.h,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
          }}
        />
        {/* 铅笔按钮选中高亮 */}
        {t >= 25.5 && (
          <Img
            src={assetUrl("Paint_工具按钮_铅笔")}
            style={{
              position: "absolute",
              left: pencilBtn.x,
              top: pencilBtn.y,
              width: pencilBtn.w,
              height: pencilBtn.h,
              imageRendering: "pixelated",
              filter: "drop-shadow(0 0 12px #80E0FF) brightness(1.12)",
            }}
          />
        )}
      </div>

      {/* 【全 4px 像素一笔画】Paint 画布内波浪涂鸦 -> 冲出画布横跨方格纸 -> 垂直刷满 Spreadsheet 列宽线！
          全程同一套 4px 像素方块笔刷、同一原画色 #80E0FF、零矢量平滑突变、铅笔尖 0.00px 紧跟！ */}
      {showBrush && (
        <svg
          style={{
            position: "absolute",
            left: pnt.x,
            top: -360,
            width: sht.x + sht.w - pnt.x + 120,
            height: 800,
            overflow: "visible",
            pointerEvents: "none",
            shapeRendering: "crispEdges",
            zIndex: 20,
          }}
        >
          {/* 画布内波浪像素涂鸦 -> 冲出画布至 Spreadsheet 左边框截断停止，不再画入表格内部！ */}
          {activeInner.map(([wx, wy], i) => (
            <rect
              key={`in-${i}`}
              x={wx - pnt.x - 6}
              y={wy + 360 - 6}
              width={12}
              height={12}
              fill={STROKE_DATA.doodleColor}
            />
          ))}
          {activeBridge.map(([wx, wy], i) => (
            <rect
              key={`br-${i}`}
              x={wx - pnt.x - 6}
              y={wy + 360 - 6}
              width={12}
              height={12}
              fill={STROKE_DATA.doodleColor}
            />
          ))}
        </svg>
      )}
    </>
  );
};

/**
 * 第三幕：数据表（Spreadsheet · 10–12）
 * B2 选中高亮 + 镜片白光闪过 + 列宽线被 ColResize 撑宽 + 第 2 行被 RowResize 拉高
 */
const Act3Sheet: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  const sht = WORLD.sheet;
  if (!isVisibleX(sht.x, sht.w, camX, zoom)) return null;

  const b2 = partBox("Spreadsheet_完整窗口", "Spreadsheet_选中单元格高亮块_B2");
  const colLine = partBox("Spreadsheet_完整窗口", "Spreadsheet_列宽拖拽高亮线_青色");

  // 28.55s 青色一笔画一头扎到 Spreadsheet 左边框的瞬间，表格内 B/C 列宽线平滑自上而下亮起！
  const lineInserted = t >= 28.55;
  const colLineReveal = clamp01((t - 28.55) / 0.45);
  const b2Active = t >= 29.5;
  const colStretch = applyEase(clamp01((t - 31.6) / 1.2), "inOut") * 74;
  const rowStretch = applyEase(clamp01((t - 33.6) / 1.2), "inOut") * 58;
  const glintP = clamp01((t - 29.55) / 0.45);

  return (
    <div style={{ position: "absolute", left: sht.x, top: sht.y, width: sht.w, height: sht.h }}>
      <Img
        src={assetUrl("Spreadsheet_纯净空表格底窗")}
        style={{
          position: "absolute",
          inset: 0,
          width: sht.w,
          height: sht.h,
          imageRendering: "pixelated",
          filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
        }}
      />

      {/* B2 选中高亮块（随 ColResize/RowResize 真的动态变宽变高！） */}
      {b2Active && (
        <div
          style={{
            position: "absolute",
            left: b2.x,
            top: b2.y,
            width: b2.w + colStretch,
            height: b2.h + rowStretch,
            backgroundColor: "rgba(128, 224, 255, 0.28)",
            border: `4px solid ${COLORS.accentSky}`,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          {/* 推眼镜白光斜掠 */}
          {glintP < 1 && (
            <div
              style={{
                position: "absolute",
                left: lerp(-120, 380, glintP),
                top: -40,
                width: 48,
                height: 260,
                background: "rgba(255,255,255,0.85)",
                transform: "rotate(24deg)",
              }}
            />
          )}
        </div>
      )}

      {/* 青色列宽高亮线（一笔画抵左边框后自上而下清脆点亮！） */}
      {lineInserted && (
        <Img
          src={assetUrl("Spreadsheet_列宽拖拽高亮线_青色")}
          style={{
            position: "absolute",
            left: colLine.x + colStretch,
            top: colLine.y,
            width: colLine.w,
            height: colLine.h,
            imageRendering: "pixelated",
            clipPath: `inset(0 0 ${(1 - colLineReveal) * 100}% 0)`,
            filter: "drop-shadow(0 0 10px #80E0FF)",
          }}
        />
      )}

      {/* 行高拖拽高亮横线 */}
      {t >= 33.4 && (
        <div
          style={{
            position: "absolute",
            left: 24,
            top: b2.y + b2.h + rowStretch,
            width: sht.w - 48,
            height: 8,
            backgroundColor: COLORS.accentCyan,
            boxShadow: "0 0 12px #80E0FF",
          }}
        />
      )}
    </div>
  );
};

/**
 * 第四幕：窗口工坊（缩放窗 歪8°入画 -> Move拖正 -> 8手柄弹出 -> 四向踩点拉伸 -> 变形框选窗 -> T3 虚线选区冲出窗口框住文件管理器！）
 */
const Act4Craft: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  const rsz = WORLD.resizeWin;
  const flm = WORLD.fileMgr;
  if (!isVisibleX(rsz.x - 120, flm.x + flm.w - rsz.x + 200, camX, zoom)) return null;

  // 中场剪影上色（38.5–40.5s 从灰色关卡剪影变彩色）
  const colorizeP = clamp01((t - 38.6) / 1.4);
  const silFilter =
    colorizeP < 1
      ? `grayscale(${1 - colorizeP}) brightness(${0.92 + 0.08 * colorizeP}) opacity(${0.58 + 0.42 * colorizeP})`
      : "none";

  // 歪 8° 入画 -> 41.5–43.0s 被 Move 拖正
  const tiltDeg = lerp(-8, 0, applyEase(clamp01((t - 41.5) / 1.3), "outBack"));

  // 四拍踩点拉伸变化量
  const dh1 = applyEase(clamp01((t - 44.0) / 0.7), "outBack") * 84;   // Vertical 拉高
  const dw2 = applyEase(clamp01((t - 45.0) / 0.7), "outBack") * 100;  // Horizontal 拉宽
  const d3 = applyEase(clamp01((t - 46.0) / 0.7), "outBack");         // Diagonal1 右下再扩
  const d4 = applyEase(clamp01((t - 47.0) / 0.7), "outBack");         // Diagonal2 左下再扩

  const curLeft = rsz.x - d4 * 64;
  const curTop = rsz.y;
  const curW = rsz.w + dw2 + d3 * 64 + d4 * 64;
  const curH = rsz.h + dh1 + d3 * 48 + d4 * 36;

  // 43.0–43.8s 8个手柄哒哒依次弹出
  const handlesVisible = t >= 43.0 && t < 48.6 ? Math.min(8, Math.floor((t - 43.0) / 0.09) + 1) : 0;
  // 48.2–48.9s 平滑交叉淡化为框选窗
  const morphToMarquee = clamp01((t - 48.2) / 0.65);

  // 框选虚线选区：49.0–51.0 框内拉出 -> 51.0–54.6 冲出窗口一路向右框住文件管理器 -> 55.4 消散
  const showMarquee = t >= 49.0 && t <= 55.8;
  const mInnerP = applyEase(clamp01((t - 49.0) / 1.8), "inOut");
  const mBridgeP = applyEase(clamp01((t - 51.0) / 3.6), "inOut");
  const mFadeOut = t > 55.2 ? 1 - clamp01((t - 55.2) / 0.5) : 1;

  const mqLeft = lerp(rsz.x + 88, flm.x - 10, mBridgeP);
  const mqTop = lerp(rsz.y + 162, flm.y - 10, mBridgeP);
  const mqRight =
    t < 51.0
      ? lerp(rsz.x + 120, rsz.x + 690, mInnerP)
      : lerp(rsz.x + 690, flm.x + flm.w + 10, mBridgeP);
  const mqBottom =
    t < 51.0
      ? lerp(rsz.y + 190, rsz.y + 530, mInnerP)
      : lerp(rsz.y + 530, flm.y + flm.h + 10, mBridgeP);

  const handlePositions = [
    [0, 0], [0.5, 0], [1, 0], [1, 0.5],
    [1, 1], [0.5, 1], [0, 1], [0, 0.5],
  ];

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: curLeft,
          top: curTop,
          width: curW,
          height: curH,
          transform: `rotate(${tiltDeg}deg)`,
          transformOrigin: "center center",
          filter: silFilter,
        }}
      >
        {/* 缩放窗主体 */}
        <Img
          src={assetUrl("缩放窗_纯净窗口主体_无手柄")}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            imageRendering: "pixelated",
            opacity: 1 - morphToMarquee,
            filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
          }}
        />
        {/* 变形后的框选窗底窗 */}
        {morphToMarquee > 0 && (
          <Img
            src={assetUrl("框选窗_纯净空底窗")}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              imageRendering: "pixelated",
              opacity: morphToMarquee,
              filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
            }}
          />
        )}
        {/* 8 个拖拽手柄哒哒依次弹出 */}
        {handlePositions.slice(0, handlesVisible).map(([rx, ry], i) => (
          <Img
            key={i}
            src={assetUrl("缩放窗_拖拽手柄_单个")}
            style={{
              position: "absolute",
              left: rx * curW - 14,
              top: ry * curH - 14,
              width: 28,
              height: 28,
              imageRendering: "pixelated",
            }}
          />
        ))}
        {/* Precision 旋转深蓝准星锁定 */}
        {t >= 48.8 && t <= 51.2 && (
          <Img
            src={assetUrl("符号_准星_深蓝")}
            style={{
              position: "absolute",
              left: 90,
              top: 165,
              width: 68,
              height: 68,
              transform: `translate(-50%, -50%) rotate(${(t - 48.8) * 120}deg)`,
              imageRendering: "pixelated",
            }}
          />
        )}
      </div>

      {/* 跨幕虚线选区框（T3：冲出框选窗一路吸附到文件管理器四周！） */}
      {showMarquee && (
        <div
          style={{
            position: "absolute",
            left: mqLeft,
            top: mqTop,
            width: Math.max(24, mqRight - mqLeft),
            height: Math.max(24, mqBottom - mqTop),
            border: `4px dashed ${COLORS.mediumPeriwinkle}`,
            backgroundColor: "rgba(128, 224, 255, 0.14)",
            opacity: mFadeOut,
            boxSizing: "border-box",
            pointerEvents: "none",
          }}
        >
          {handlePositions.map(([rx, ry], i) => (
            <Img
              key={i}
              src={assetUrl("框选窗_手柄_单个")}
              style={{
                position: "absolute",
                left: `calc(${rx * 100}% - 12px)`,
                top: `calc(${ry * 100}% - 12px)`,
                width: 24,
                height: 24,
                imageRendering: "pixelated",
              }}
            />
          ))}
        </div>
      )}
    </>
  );
};

/**
 * 第五幕：文件管理器 + 传送门 T4 + 联系人卡与金色图钉（19–23）
 */
const Act5FilesAndCard: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  const flm = WORLD.fileMgr;
  const ctc = WORLD.contactCard;
  if (!isVisibleX(flm.x - 100, ctc.x + ctc.w - flm.x + 260, camX, zoom)) return null;

  const colorizeP = clamp01((t - 39.2) / 1.4);
  const silFilter =
    colorizeP < 1
      ? `grayscale(${1 - colorizeP}) brightness(${0.92 + 0.08 * colorizeP}) opacity(${0.55 + 0.45 * colorizeP})`
      : "none";

  const fPurple = partBox("文件管理器_完整窗口", "文件管理器_文件夹_紫蓝");
  const fYellow = partBox("文件管理器_完整窗口", "文件管理器_文件夹_黄色");
  const fAlias = partBox("文件管理器_完整窗口", "文件管理器_文件_带快捷方式箭头");

  const cCard = partBox("联系人卡_完整组合", "联系人卡_独立卡片_无图钉");
  const cAvatar = partBox("联系人卡_完整组合", "联系人卡_独立头像图标");
  const cPin = partBox("联系人卡_完整组合", "联系人卡_独立图钉_金色");

  // 19 Alternate 紫蓝文件夹盖子微微上翘
  const purpleTilt = t >= 55.5 && t <= 57.2 ? -9 * Math.sin(clamp01((t - 55.5) / 1.7) * Math.PI) : 0;

  // 20 Copy 黄色文件夹拖出分身 + Ctrl 键帽弹出
  const copyP = applyEase(clamp01((t - 57.6) / 1.6), "outBack");
  const showCtrl = t >= 57.4 && t <= 59.8;

  // 21 Alias 传送门展开 (60.4–63.6s) + 出口传送门 (63.4–64.6s)
  const portalInScale =
    t >= 60.4 && t <= 63.6
      ? applyEase(clamp01((t - 60.4) / 0.4), "outBack") * (1 - clamp01((t - 63.1) / 0.45))
      : 0;
  const portalOutScale =
    t >= 63.4 && t <= 64.6
      ? applyEase(clamp01((t - 63.4) / 0.3), "outBack") * (1 - clamp01((t - 64.15) / 0.4))
      : 0;

  // 22 Person 头像弹跳两下 (64.7–65.7s)
  const avatarBounce =
    t >= 64.7 && t <= 65.7
      ? -Math.abs(Math.sin(((t - 64.7) / 0.5) * Math.PI)) * 22
      : 0;

  // 23 Pin 金色图钉从上方掉进来扎进卡片右上角 (66.4–67.0s)
  const pinDropP = applyEase(clamp01((t - 66.4) / 0.6), "out");
  const pinVisible = t >= 66.35;
  const pinY = lerp(-240, cPin.y, pinDropP);
  const cardWobble =
    t >= 66.95 && t <= 67.6
      ? Math.sin((t - 66.95) * 26) * (1 - clamp01((t - 66.95) / 0.65)) * 5
      : 0;

  return (
    <>
      {/* 文件管理器 */}
      <div
        style={{
          position: "absolute",
          left: flm.x,
          top: flm.y,
          width: flm.w,
          height: flm.h,
          filter: silFilter,
        }}
      >
        <Img
          src={assetUrl("文件管理器_纯净空底窗")}
          style={{
            position: "absolute",
            inset: 0,
            width: flm.w,
            height: flm.h,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
          }}
        />
        {/* 黄色文件夹原件 */}
        <Img
          src={assetUrl("文件管理器_文件夹_黄色")}
          style={{
            position: "absolute",
            left: fYellow.x,
            top: fYellow.y,
            width: fYellow.w,
            height: fYellow.h,
            imageRendering: "pixelated",
          }}
        />
        {/* 黄色文件夹复制分身（一分为二「啵」！） */}
        {copyP > 0 && (
          <Img
            src={assetUrl("文件管理器_文件夹_黄色")}
            style={{
              position: "absolute",
              left: fYellow.x + copyP * 96,
              top: fYellow.y + copyP * 44,
              width: fYellow.w,
              height: fYellow.h,
              imageRendering: "pixelated",
              opacity: 0.88,
              filter: "drop-shadow(0 0 14px #E27EFF)",
            }}
          />
        )}
        {/* 紫蓝文件夹 */}
        <Img
          src={assetUrl("文件管理器_文件夹_紫蓝")}
          style={{
            position: "absolute",
            left: fPurple.x,
            top: fPurple.y + purpleTilt * 0.8,
            width: fPurple.w,
            height: fPurple.h,
            transform: `rotate(${purpleTilt}deg)`,
            imageRendering: "pixelated",
          }}
        />
        {/* 旋转传送门平滑光效（位于快捷方式背后） */}
        {portalInScale > 0 && (
          <Img
            src={assetUrl("特效_旋转传送门环_平滑透明光效")}
            style={{
              position: "absolute",
              left: fAlias.x + fAlias.w / 2,
              top: fAlias.y + fAlias.h / 2,
              width: 340,
              height: 340,
              transform: `translate(-50%, -50%) scale(${portalInScale}) rotate(${t * 140}deg)`,
            }}
          />
        )}
        {/* 带快捷方式箭头文件 */}
        <Img
          src={assetUrl("文件管理器_文件_带快捷方式箭头")}
          style={{
            position: "absolute",
            left: fAlias.x,
            top: fAlias.y,
            width: fAlias.w,
            height: fAlias.h,
            imageRendering: "pixelated",
          }}
        />
        {/* 像素机械键帽 Ctrl 被按下 */}
        {showCtrl && (
          <div
            style={{
              position: "absolute",
              left: 36,
              bottom: 32,
              backgroundColor: COLORS.accentOrchid,
              color: "#FFFFFF",
              border: `3px solid ${COLORS.deepIndigo}`,
              boxShadow: "0 3px 0 #2C2A5C",
              padding: "6px 18px",
              fontFamily: FONT_FAMILY,
              fontSize: 20,
              transform: "translateY(3px)",
            }}
          >
            Ctrl + 拖拽复制
          </div>
        )}
      </div>

      {/* 联系人卡 + 出口传送门 + 掉落金色图钉 */}
      <div
        style={{
          position: "absolute",
          left: ctc.x,
          top: ctc.y,
          width: ctc.w,
          height: ctc.h,
          transform: `rotate(${cardWobble}deg)`,
          transformOrigin: "78% 18%",
          filter: silFilter,
        }}
      >
        {/* 出口传送门光效 */}
        {portalOutScale > 0 && (
          <Img
            src={assetUrl("特效_旋转传送门环_平滑透明光效")}
            style={{
              position: "absolute",
              left: cAvatar.x + cAvatar.w / 2,
              top: cAvatar.y + cAvatar.h / 2 - 40,
              width: 320,
              height: 320,
              transform: `translate(-50%, -50%) scale(${portalOutScale}) rotate(${-t * 160}deg)`,
            }}
          />
        )}
        <Img
          src={assetUrl("联系人卡_独立卡片_无图钉")}
          style={{
            position: "absolute",
            left: cCard.x,
            top: cCard.y,
            width: cCard.w,
            height: cCard.h,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
          }}
        />
        <Img
          src={assetUrl("联系人卡_独立头像图标")}
          style={{
            position: "absolute",
            left: cAvatar.x,
            top: cAvatar.y + avatarBounce,
            width: cAvatar.w,
            height: cAvatar.h,
            imageRendering: "pixelated",
          }}
        />
        {pinVisible && (
          <Img
            src={assetUrl("联系人卡_独立图钉_金色")}
            style={{
              position: "absolute",
              left: cPin.x,
              top: pinY,
              width: cPin.w,
              height: cPin.h,
              imageRendering: "pixelated",
            }}
          />
        )}
      </div>
    </>
  );
};

/**
 * 第六幕：看图器（山水画 + Grabbing 抓纸波纹）+ 骨架屏浏览器 + 中键滚轮四向高亮（24–32）
 */
const Act6HyperPan: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  const vwr = WORLD.viewer;
  const brw = WORLD.browser;
  if (!isVisibleX(vwr.x - 100, brw.x + brw.w - vwr.x + 200, camX, zoom)) return null;

  const painting = partBox("看图器_完整窗口", "看图器_山水画内容");
  const btnPlus = partBox("看图器_完整窗口", "看图器_按钮_放大加号");
  const btnMinus = partBox("看图器_完整窗口", "看图器_按钮_缩小减号");

  const skel = partBox("浏览器_完整窗口", "浏览器_骨架屏内容层");
  const hScroll = partBox("浏览器_完整窗口", "浏览器_横向滚动条_滑块");
  const vScroll = partBox("浏览器_完整窗口", "浏览器_竖向滚动条_滑块");

  const mwCenter = partBox("中键滚轮_完整组合", "中键滚轮_中心圆球");
  const mwUp = partBox("中键滚轮_完整组合", "中键滚轮_箭头_上");
  const mwDown = partBox("中键滚轮_完整组合", "中键滚轮_箭头_下");
  const mwLeft = partBox("中键滚轮_完整组合", "中键滚轮_箭头_左");
  const mwRight = partBox("中键滚轮_完整组合", "中键滚轮_箭头_右");

  const plusLit = t >= 74.4 && t <= 76.2;
  const minusLit = t >= 76.4 && t <= 77.6;

  // 浏览器横向滚动条与骨架屏在 PanRight 期间狂滑
  const panRightShift = t >= 80.0 && t <= 82.6 ? applyEase(clamp01((t - 80.0) / 2.4), "inOut") * 220 : 0;

  // 中键滚轮显示与四向箭头高亮
  const showWheel = t >= 78.0 && t <= 91.2;
  const litDir =
    t >= 88.5 ? "up" : t >= 85.5 ? "left" : t >= 82.5 ? "down" : t >= 80.0 ? "right" : "center";

  // 25 Grabbing 精确物理拖拽状态（第一下真抓山水画移动，第二三下世界钉点硬拽整张方格纸！）
  const grabPhys = evalGrabbingPhysics(t);
  const grabHover = t >= 68.5 && t < 70.5;
  const grabActiveInside = t >= 70.5 && t < 71.75;

  return (
    <>
      {/* 看图器 */}
      <div style={{ position: "absolute", left: vwr.x, top: vwr.y, width: vwr.w, height: vwr.h }}>
        <Img
          src={assetUrl("看图器_空画框底窗")}
          style={{
            position: "absolute",
            inset: 0,
            width: vwr.w,
            height: vwr.h,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
          }}
        />
        {/* 画框视口裁剪：山水画略微放大 1.38x，留足可拖动余量，被猫娘真抓着向左上丝滑拖动！ */}
        <div
          style={{
            position: "absolute",
            left: painting.x,
            top: painting.y,
            width: painting.w,
            height: painting.h,
            overflow: "hidden",
            boxShadow: grabActiveInside
              ? `inset 0 0 0 4px ${COLORS.accentOrchid}`
              : grabHover
              ? `inset 0 0 0 3px rgba(128,224,255,0.85)`
              : "none",
          }}
        >
          <Img
            src={assetUrl("看图器_山水画内容")}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: Math.round(painting.w * 1.42),
              height: Math.round(painting.h * 1.42),
              transform: `translate(${Math.round(grabPhys.paintingDx)}px, ${Math.round(grabPhys.paintingDy)}px)`,
              imageRendering: "pixelated",
            }}
          />
          {/* 悬停 Grab 时浮现柔和可拖拽四向角标提示 */}
          {grabHover && (
            <div
              style={{
                position: "absolute",
                right: 12,
                bottom: 10,
                backgroundColor: "rgba(255,255,255,0.88)",
                border: `2px solid ${COLORS.deepIndigo}`,
                padding: "2px 10px",
                fontFamily: FONT_FAMILY,
                fontSize: 13,
                color: COLORS.deepIndigo,
              }}
            >
              ✥ 按住拖动画布
            </div>
          )}
        </div>
        <Img
          src={assetUrl("看图器_按钮_放大加号")}
          style={{
            position: "absolute",
            left: btnPlus.x,
            top: btnPlus.y,
            width: btnPlus.w,
            height: btnPlus.h,
            imageRendering: "pixelated",
            filter: plusLit ? "drop-shadow(0 0 12px #FCDA78) brightness(1.25)" : "none",
          }}
        />
        <Img
          src={assetUrl("看图器_按钮_缩小减号")}
          style={{
            position: "absolute",
            left: btnMinus.x,
            top: btnMinus.y,
            width: btnMinus.w,
            height: btnMinus.h,
            imageRendering: "pixelated",
            filter: minusLit ? "drop-shadow(0 0 12px #80E0FF) brightness(1.25)" : "none",
          }}
        />
      </div>

      {/* 世界坐标钉死抓点特效：当猫娘死抠方格纸硬拽整张长卷时，在纸面抓点弹出抓痕涟漪 + 元幽默气泡！ */}
      {grabPhys.paperGripActive && (
        <div
          style={{
            position: "absolute",
            left: grabPhys.paperGripPoint.x,
            top: grabPhys.paperGripPoint.y,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 84,
              height: 84,
              borderRadius: "50%",
              border: `4px dashed ${COLORS.accentOrchid}`,
              transform: `translate(-50%, -50%) scale(${0.85 + Math.sin(t * 22) * 0.14})`,
              backgroundColor: "rgba(226, 126, 255, 0.12)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 24,
              top: -78,
              backgroundColor: COLORS.accentGold,
              color: COLORS.primaryInk,
              border: `3px solid ${COLORS.deepIndigo}`,
              boxShadow: "4px 4px 0 rgba(44,42,92,0.2)",
              padding: "4px 12px",
              fontFamily: FONT_FAMILY,
              fontSize: 16,
              whiteSpace: "nowrap",
            }}
          >
            抓住整张方格纸了？！
          </div>
        </div>
      )}

      {/* 骨架屏浏览器 + 中键滚轮 */}
      <div style={{ position: "absolute", left: brw.x, top: brw.y, width: brw.w, height: brw.h }}>
        <Img
          src={assetUrl("浏览器_纯净空框架底窗")}
          style={{
            position: "absolute",
            inset: 0,
            width: brw.w,
            height: brw.h,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 14px 24px rgba(44,42,92,0.16))",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: skel.x,
            top: skel.y,
            width: skel.w,
            height: skel.h,
            overflow: "hidden",
          }}
        >
          <Img
            src={assetUrl("浏览器_骨架屏内容层")}
            style={{
              width: skel.w,
              height: skel.h,
              transform: `translateX(${-panRightShift}px)`,
              imageRendering: "pixelated",
            }}
          />
        </div>
        <Img
          src={assetUrl("浏览器_横向滚动条_滑块")}
          style={{
            position: "absolute",
            left: hScroll.x + panRightShift * 0.9,
            top: hScroll.y,
            width: hScroll.w,
            height: hScroll.h,
            imageRendering: "pixelated",
          }}
        />
        <Img
          src={assetUrl("浏览器_竖向滚动条_滑块")}
          style={{
            position: "absolute",
            left: vScroll.x,
            top: vScroll.y,
            width: vScroll.w,
            height: vScroll.h,
            imageRendering: "pixelated",
          }}
        />

        {/* 中键滚轮图标组（位于浏览器正中热点下方） */}
        {showWheel && (
          <div
            style={{
              position: "absolute",
              left: 362,
              top: 256,
              width: 100,
              height: 124,
              transform: "scale(1.25)",
            }}
          >
            <Img
              src={assetUrl("中键滚轮_中心圆球")}
              style={{
                position: "absolute",
                left: mwCenter.x,
                top: mwCenter.y,
                width: mwCenter.w,
                height: mwCenter.h,
                imageRendering: "pixelated",
                filter: litDir === "center" ? "drop-shadow(0 0 12px #FCDA78)" : "none",
              }}
            />
            {[
              { key: "up", box: mwUp, name: "中键滚轮_箭头_上" },
              { key: "down", box: mwDown, name: "中键滚轮_箭头_下" },
              { key: "left", box: mwLeft, name: "中键滚轮_箭头_左" },
              { key: "right", box: mwRight, name: "中键滚轮_箭头_右" },
            ].map((arr) => (
              <Img
                key={arr.key}
                src={assetUrl(arr.name)}
                style={{
                  position: "absolute",
                  left: arr.box.x,
                  top: arr.box.y,
                  width: arr.box.w,
                  height: arr.box.h,
                  imageRendering: "pixelated",
                  opacity: litDir === arr.key ? 1 : 0.42,
                  filter:
                    litDir === arr.key
                      ? "drop-shadow(0 0 12px #FF5CA8) brightness(1.3)"
                      : "none",
                }}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

/**
 * 尾声：8×4 全 32 态实时动画图鉴墙 + 5 张技术卡片 + 点击 GET 小窗淡出（01:34–01:46）
 */
const FinaleScene: React.FC<WorldProps> = ({ t, camX, zoom }) => {
  // 严格在 91.2s 白闪切入尾声前不渲染，彻底杜绝 PanRight/PanDown 期间提前剧透图鉴墙！
  if (t < 91.2) return null;
  if (!isVisibleX(WORLD.finaleWall.x - 1000, 5200, camX, zoom)) return null;

  const cols = 8;
  const cellW = 204;
  const cellH = 196;
  const gapX = 16;
  const gapY = 16;
  const wallW = cols * cellW + (cols - 1) * gapX;
  const wallH = 4 * cellH + 3 * gapY;

  const techCards = [
    { k: "CANVAS", v: "128 × 128 统一像素画布", color: COLORS.lightIndigo },
    { k: "HOTSPOT", v: "热点 (32, 32) · 切换 0px 位移", color: COLORS.accentSky },
    { k: "32 STATES", v: "Win11 原生 17 + Windhawk 扩展 15", color: COLORS.accentOrchid },
    { k: "SHARPNESS", v: "Windhawk 1:1 最近邻无模糊", color: COLORS.accentCyan },
    { k: "COLOR", v: "SDR / HDR 独立双版本调色", color: COLORS.accentGold },
  ];

  const getPressed = t >= 103.5;

  return (
    <>
      {/* 8×4 全景动态图鉴墙 */}
      <div
        style={{
          position: "absolute",
          left: WORLD.finaleWall.x - wallW / 2,
          top: -wallH / 2 + 12,
          width: wallW,
          height: wallH,
          fontFamily: FONT_FAMILY,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: -54,
            textAlign: "center",
            fontSize: 30,
            color: COLORS.deepIndigo,
            letterSpacing: 2,
          }}
        >
          ✦ GEMINI 娘 · 32 种形态全图鉴墙 ✦
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, ${cellW}px)`,
            gap: `${gapY}px ${gapX}px`,
          }}
        >
          {TIMELINE.unlocks.map((u) => {
            const borderC = u.act <= 3 ? COLORS.lightIndigo : COLORS.mediumPeriwinkle;
            const frameIdx = Math.floor(t * u.fps) % 12;
            return (
              <div
                key={u.order}
                style={{
                  position: "relative",
                  width: cellW,
                  height: cellH,
                  backgroundColor: COLORS.cardHighlight,
                  border: `3px solid ${borderC}`,
                  boxShadow: "4px 4px 0 rgba(44,42,92,0.14)",
                  boxSizing: "border-box",
                  overflow: "hidden",
                }}
              >
                {/* 迷你像素标题栏 */}
                <div
                  style={{
                    height: 24,
                    backgroundColor: borderC,
                    color: "#FFFFFF",
                    fontSize: 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0 7px",
                  }}
                >
                  <span>#{String(u.order).padStart(2, "0")}</span>
                  <span>{u.state}</span>
                </div>
                {/* 15 个扩展形态右上角紫粉角标 */}
                {u.ext && (
                  <div
                    style={{
                      position: "absolute",
                      right: 6,
                      top: 30,
                      backgroundColor: COLORS.accentOrchid,
                      color: "#FFFFFF",
                      fontSize: 11,
                      padding: "1px 6px",
                      border: `2px solid ${COLORS.deepIndigo}`,
                    }}
                  >
                    EXT
                  </div>
                )}
                {/* 1:1 真实 128x128 动态帧 */}
                <Img
                  src={spriteUrl(u.state, frameIdx)}
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: 30,
                    transform: "translateX(-50%)",
                    width: 128,
                    height: 128,
                    imageRendering: "pixelated",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 6,
                    textAlign: "center",
                    fontSize: 14,
                    color: COLORS.primaryInk,
                  }}
                >
                  {u.cn}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5 张技术亮点像素卡片（稳停正中 3.3 秒 + 依次弹性入场，观众清晰读完每一条！） */}
      <div
        style={{
          position: "absolute",
          left: WORLD.techCardsStart.x,
          top: -310,
          width: 840,
          display: "flex",
          flexDirection: "column",
          gap: 22,
          fontFamily: FONT_FAMILY,
        }}
      >
        <div
          style={{
            textAlign: "center",
            fontSize: 30,
            color: COLORS.deepIndigo,
            letterSpacing: 3,
            marginBottom: 4,
          }}
        >
          ✦ 工艺与特性一览 ✦
        </div>
        {techCards.map((c, idx) => {
          const cardPop = applyEase(clamp01((t - (98.55 + idx * 0.14)) / 0.35), "outBack");
          return (
            <div
              key={idx}
              style={{
                backgroundColor: COLORS.cardHighlight,
                border: `4px solid ${COLORS.deepIndigo}`,
                boxShadow: "6px 6px 0 rgba(44,42,92,0.18)",
                display: "flex",
                alignItems: "center",
                overflow: "hidden",
                transform: `translateY(${(1 - cardPop) * 24}px) scale(${0.92 + 0.08 * cardPop})`,
                opacity: clamp01(cardPop * 1.4),
              }}
            >
              <div
                style={{
                  width: 175,
                  padding: "18px 14px",
                  backgroundColor: c.color,
                  color:
                    c.color === COLORS.accentGold || c.color === COLORS.accentCyan
                      ? COLORS.primaryInk
                      : "#FFFFFF",
                  fontSize: 20,
                  textAlign: "center",
                  borderRight: `3px solid ${COLORS.deepIndigo}`,
                  flexShrink: 0,
                }}
              >
                {c.k}
              </div>
              <div style={{ padding: "18px 26px", fontSize: 27, color: COLORS.deepIndigo }}>
                {c.v}
              </div>
            </div>
          );
        })}
      </div>

      {/* 片尾终幕 GET 小窗 */}
      <div
        style={{
          position: "absolute",
          left: WORLD.getDialog.x,
          top: WORLD.getDialog.y,
          width: 640,
          height: 380,
          backgroundColor: COLORS.cardHighlight,
          border: `5px solid ${COLORS.deepIndigo}`,
          boxShadow: "10px 10px 0 rgba(44,42,92,0.22)",
          fontFamily: FONT_FAMILY,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            height: 46,
            backgroundColor: COLORS.lightIndigo,
            borderBottom: `4px solid ${COLORS.deepIndigo}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 16px",
            color: "#FFFFFF",
            fontSize: 20,
          }}
        >
          <span>Gemini-chan Cursor Pack v32</span>
          <span>? ×</span>
        </div>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 22,
          }}
        >
          <div style={{ fontSize: 28, color: COLORS.deepIndigo }}>
            32 种猫猫动态像素指针 · 全部就绪！
          </div>
          <div style={{ fontSize: 18, color: COLORS.mediumPeriwinkle }}>
            一键安装 · 开源免费 · B 站简介 / 置顶评论自取
          </div>
          <div
            style={{
              marginTop: 6,
              padding: "14px 64px",
              backgroundColor: getPressed ? COLORS.accentGold : COLORS.accentCyan,
              color: COLORS.primaryInk,
              border: `4px solid ${COLORS.deepIndigo}`,
              boxShadow: getPressed ? "2px 2px 0 #2C2A5C" : "6px 6px 0 #2C2A5C",
              transform: getPressed ? "translate(4px, 4px)" : "none",
              fontSize: 30,
              letterSpacing: 4,
            }}
          >
            GET ✦
          </div>
        </div>
      </div>
    </>
  );
};

export const WorldScenes: React.FC<WorldProps> = (props) => {
  const { camX, camY, zoom } = props;
  // 统一世界变换：所有场景元素共享同一个绝对世界坐标系！
  return (
    <div
      style={{
        position: "absolute",
        left: SCREEN_W / 2,
        top: SCREEN_H / 2,
        transform: `scale(${zoom}) translate(${-camX}px, ${-camY}px)`,
        transformOrigin: "0 0",
      }}
    >
      <IntroScene {...props} />
      <Act1Dialog {...props} />
      <Act2Desk {...props} />
      <Act3Sheet {...props} />
      <Act4Craft {...props} />
      <Act5FilesAndCard {...props} />
      <Act6HyperPan {...props} />
      <FinaleScene {...props} />
    </div>
  );
};
