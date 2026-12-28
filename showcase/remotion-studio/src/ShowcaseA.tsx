import React from "react";
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, FONT_URL, assetUrl } from "./data/assets";
import { evaluateDirector } from "./engine/director";
import { SCREEN_H, SCREEN_W, worldToScreen } from "./engine/worldLayout";
import { ForegroundParallaxLayer, GridPaperBackground } from "./components/GridPaperBackground";
import { WorldScenes } from "./components/WorldScenes";
import { LiveCursor } from "./components/LiveCursor";
import { HudSystem } from "./components/HudSystem";

/**
 * 速度线与倒带指示特效层（T4 传送门穿越 & 第六幕四向极速狂飙）
 */
const SpeedLinesOverlay: React.FC<{
  mode: "none" | "right" | "down" | "left" | "up" | "portal";
  intensity: number;
  t: number;
  rewindIndicator: boolean;
}> = ({ mode, intensity, t, rewindIndicator }) => {
  if (mode === "none" || intensity <= 0.01) return null;

  const isHorizontal = mode === "right" || mode === "left" || mode === "portal";
  const dirSign = mode === "left" ? 1 : -1;
  const vSign = mode === "up" ? 1 : -1;
  const lineColor =
    mode === "portal"
      ? COLORS.accentOrchid
      : mode === "up"
      ? "#FFFFFF"
      : mode === "left"
      ? COLORS.accentPink
      : COLORS.accentCyan;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", opacity: intensity * 0.85 }}>
      {Array.from({ length: 24 }, (_, i) => {
        if (isHorizontal) {
          const y = ((i * 79) % (SCREEN_H - 140)) + 70;
          const len = 180 + ((i * 97) % 320);
          const x = (((i * 311 + t * 2800 * dirSign) % (SCREEN_W + 500)) + (SCREEN_W + 500)) % (SCREEN_W + 500) - 250;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: len,
                height: i % 3 === 0 ? 6 : 3,
                backgroundColor: lineColor,
                opacity: 0.55,
              }}
            />
          );
        } else {
          const x = ((i * 113) % (SCREEN_W - 120)) + 60;
          const len = 160 + ((i * 83) % 280);
          const y = (((i * 257 + t * 2600 * vSign) % (SCREEN_H + 400)) + (SCREEN_H + 400)) % (SCREEN_H + 400) - 200;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: i % 3 === 0 ? 7 : 4,
                height: len,
                backgroundColor: lineColor,
                opacity: mode === "up" ? 0.85 : 0.55,
              }}
            />
          );
        }
      })}

      {/* PanLeft 倒带复古标识 */}
      {rewindIndicator && (
        <div
          style={{
            position: "absolute",
            left: 36,
            top: 84,
            backgroundColor: COLORS.accentPink,
            color: "#FFFFFF",
            border: `3px solid ${COLORS.deepIndigo}`,
            padding: "5px 16px",
            fontFamily: FONT_FAMILY,
            fontSize: 22,
            letterSpacing: 2,
            opacity: Math.floor(t * 8) % 2 === 0 ? 1 : 0.55,
          }}
        >
          ◀◀ REWIND · 倒带回放
        </div>
      )}
    </div>
  );
};

export const ShowcaseA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const d = evaluateDirector(t);
  const { sx: curSx, sy: curSy } = worldToScreen(d.curX, d.curY, d.camX, d.camY, d.zoom);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.baseCanvas, overflow: "hidden" }}>
      {/* 加载开源 Fusion Pixel 12px 简中像素字体 */}
      {FONT_URL && (
        <style>{`
          @font-face {
            font-family: 'FusionPixel12';
            src: url('${FONT_URL}') format('truetype');
            font-weight: normal;
            font-style: normal;
          }
        `}</style>
      )}

      {/* 原创 120 BPM Kawaii Future Bass（8-bit 风格）+ 全套音效母带 */}
      <Audio src={staticFile("audio/master_mix.wav")} />

      {/* 视差第 1 层 (0.6x)：四向无缝浅色方格纸长卷 */}
      <GridPaperBackground camX={d.camX} camY={d.camY} zoom={d.zoom} t={t} />

      {/* 视差第 2 层 (1.0x)：6 幕分层 Windows 组件 + T2 一笔画 + T3 选区 + 尾声 8x4 图鉴墙 */}
      <WorldScenes t={t} camX={d.camX} camY={d.camY} zoom={d.zoom} />

      {/* 中场骑金星特效（Normal 骑在金色星星上滑向右侧剪影） */}
      {d.rideGoldStar && (
        <Img
          src={assetUrl("小光标_金色星星")}
          style={{
            position: "absolute",
            left: curSx + 26,
            top: curSy + 78,
            width: 72 * d.zoom,
            height: 72 * d.zoom,
            transform: `translate(-50%, -50%) rotate(${t * 180}deg)`,
            imageRendering: "pixelated",
            filter: "drop-shadow(0 0 14px #FCDA78)",
          }}
        />
      )}

      {/* 主角：1x (128x128) 最近邻零位移实时动态像素指针 */}
      <LiveCursor
        state={d.cursorState}
        wx={d.curX}
        wy={d.curY}
        camX={d.camX}
        camY={d.camY}
        zoom={d.zoom}
        t={t}
        visible={d.cursorVisible}
        overrideImgUrl={d.useIntroArrow ? assetUrl("小光标_白色箭头") : undefined}
        overrideSize={76}
        baseScale={1}
        opacity={d.cursorOpacity}
      />

      {/* 视差第 4 层 (1.5x)：稀疏前景闪烁像素星尘 */}
      <ForegroundParallaxLayer camX={d.camX} camY={d.camY} zoom={d.zoom} t={t} />

      {/* 速度线与倒带特效 */}
      <SpeedLinesOverlay
        mode={d.speedLineMode}
        intensity={d.speedLineIntensity}
        t={t}
        rewindIndicator={d.rewindIndicator}
      />

      {/* 第一幕 Busy/Unavailable 四角暗角 vignette */}
      {d.vignetteOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at center, rgba(18,14,26,0) 46%, rgba(44,42,92,0.58) 100%)",
            opacity: d.vignetteOpacity,
            pointerEvents: "none",
          }}
        />
      )}

      {/* 三层进度 HUD + 上下花边 + 解锁闪星/飞星/名牌 + 4x 像素微距放大镜 */}
      <HudSystem
        t={t}
        camX={d.camX}
        camY={d.camY}
        zoom={d.zoom}
        curX={d.curX}
        curY={d.curY}
        curState={d.cursorState}
        topBorderOffsetY={d.topBorderOffsetY}
        bottomBorderOffsetY={d.bottomBorderOffsetY}
        hudOpacity={d.hudOpacity}
      />

      {/* PanUp 冲破天际白闪（全片唯一一次白闪） */}
      {d.whiteFlashOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "#FFFFFF",
            opacity: d.whiteFlashOpacity,
            pointerEvents: "none",
          }}
        />
      )}

      {/* 开场淡入 & 片尾淡出（全片唯二淡入淡出） */}
      {d.fadeOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: COLORS.baseCanvas,
            opacity: d.fadeOpacity,
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
};
