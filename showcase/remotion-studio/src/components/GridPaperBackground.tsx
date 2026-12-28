import React from "react";
import { Img } from "remotion";
import { COLORS, assetUrl, derivedUrl } from "../data/assets";
import { SCREEN_H, SCREEN_W } from "../engine/worldLayout";

interface Props {
  camX: number;
  camY: number;
  zoom: number;
  t: number;
}

/**
 * 视差第 1 层（0.6x）：四向无缝无限延伸的浅色方格纸主底图（直接采样自 2K 定稿原图纯净方格纹理）
 * 即使在 0.7x 拉远、PanDown 俯冲、PanUp 冲破天际时也保持绝对无缝！
 */
export const GridPaperBackground: React.FC<Props> = ({ camX, camY, zoom }) => {
  const tileSize = 340 * zoom;
  // 0.6x 视差偏移
  const offX = ((-camX * 0.6 * zoom) % tileSize + tileSize) % tileSize;
  const offY = ((-camY * 0.6 * zoom) % tileSize + tileSize) % tileSize;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: COLORS.baseCanvas,
        backgroundImage: `url(${derivedUrl("grid_tile.png")})`,
        backgroundRepeat: "repeat",
        backgroundSize: `${tileSize}px ${tileSize}px`,
        backgroundPosition: `${offX + SCREEN_W / 2}px ${offY + SCREEN_H / 2}px`,
        overflow: "hidden",
      }}
    >
      {/* 极轻微柔和纸张边角暖白光感，强化精致手账质感 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 48%, rgba(255,255,255,0.22) 0%, rgba(225,224,242,0.18) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};

/**
 * 视差第 4 层（1.5x）：前景稀疏漂浮的像素小闪星与微符号（绝不抢戏，增强长卷纵深空间感）
 */
const FOREGROUND_MOTES = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  wx: -400 + i * 640 + ((i * 197) % 240),
  wy: -420 + ((i * 313) % 840),
  kind: i % 3 === 0 ? "符号_四角闪星_单颗" : i % 3 === 1 ? "小光标_金色星星" : "符号_四角闪星_双颗",
  scale: i % 2 === 0 ? 0.55 : 0.42,
  phase: i * 1.17,
}));

export const ForegroundParallaxLayer: React.FC<Props> = ({ camX, camY, zoom, t }) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {FOREGROUND_MOTES.map((m) => {
        const sx = (m.wx - camX * 1.5) * zoom + SCREEN_W / 2;
        const sy = (m.wy - camY * 1.5) * zoom + SCREEN_H / 2 + Math.sin(t * 2.2 + m.phase) * 8;
        if (sx < -120 || sx > SCREEN_W + 120 || sy < -120 || sy > SCREEN_H + 120) {
          return null;
        }
        const twinkle = 0.28 + 0.34 * (0.5 + 0.5 * Math.sin(t * 4.5 + m.phase));
        return (
          <Img
            key={m.id}
            src={assetUrl(m.kind)}
            style={{
              position: "absolute",
              left: sx,
              top: sy,
              transform: `translate(-50%, -50%) scale(${m.scale * zoom})`,
              imageRendering: "pixelated",
              opacity: twinkle,
            }}
          />
        );
      })}
    </div>
  );
};
