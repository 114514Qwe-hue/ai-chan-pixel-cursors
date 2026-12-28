import React from "react";
import { Img } from "remotion";
import { UNLOCK_BY_STATE, spriteUrl } from "../data/assets";
import { HOTSPOT, worldToScreen } from "../engine/worldLayout";

interface Props {
  state: string;
  wx: number;
  wy: number;
  camX: number;
  camY: number;
  zoom: number;
  t: number;
  visible?: boolean;
  /** 开场未变身前：可选用其他图片（例如小光标_白色箭头） */
  overrideImgUrl?: string;
  overrideSize?: number;
  /** 1x 基准比例（按用户选定的方案 A：主画布 1x = 128px 精致桌面比例） */
  baseScale?: number;
  opacity?: number;
}

/**
 * 实时 128×128 动态像素鼠标指针
 * 严格遵循通用规则：
 * - 固定热点 (32, 32) 零位移
 * - image-rendering: pixelated 最近邻无模糊
 * - 原生/常规扩展 12fps，Pan 四向 15fps
 */
export const LiveCursor: React.FC<Props> = ({
  state,
  wx,
  wy,
  camX,
  camY,
  zoom,
  t,
  visible = true,
  overrideImgUrl,
  overrideSize = 72,
  baseScale = 1,
  opacity = 1,
}) => {
  if (!visible || opacity <= 0.001) return null;

  const { sx, sy } = worldToScreen(wx, wy, camX, camY, zoom);

  if (overrideImgUrl) {
    return (
      <Img
        src={overrideImgUrl}
        style={{
          position: "absolute",
          left: Math.round(sx - 8),
          top: Math.round(sy - 8),
          width: overrideSize * zoom,
          height: overrideSize * zoom,
          imageRendering: "pixelated",
          opacity,
          pointerEvents: "none",
          filter: "drop-shadow(0 4px 6px rgba(44, 42, 92, 0.22))",
        }}
      />
    );
  }

  const info = UNLOCK_BY_STATE[state];
  const animFps = info?.fps ?? 12;
  const frameIdx = Math.floor(t * animFps) % 12;
  // 基准 1x（128px），在镜头推拉时跟随场景比例，常规 1.0x 严格 128x128 整像素
  const renderPx = 128 * baseScale * zoom;
  const hsPx = HOTSPOT * baseScale * zoom;

  return (
    <Img
      src={spriteUrl(state, frameIdx)}
      style={{
        position: "absolute",
        left: Math.round(sx - hsPx),
        top: Math.round(sy - hsPx),
        width: renderPx,
        height: renderPx,
        imageRendering: "pixelated",
        opacity,
        pointerEvents: "none",
        filter: "drop-shadow(0 5px 8px rgba(44, 42, 92, 0.22))",
      }}
    />
  );
};
