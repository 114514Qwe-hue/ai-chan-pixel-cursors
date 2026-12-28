import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_FAMILY, FONT_URL, assetUrl, derivedUrl } from "./data/assets";
import { SOLO_CONFIG, SOLO_CURSORS, SoloCursorItem } from "./data/soloCatalog";

const { width: W, height: H, introSec, perCursorSec, outroSec, totalSec } =
  SOLO_CONFIG;

const CARD_SHORT_LABEL: Record<string, string> = {
  Diagonal1: "对角缩放 ↖↘",
  Diagonal2: "对角缩放 ↗↙",
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

function spriteUrl(state: string, frameIndex0to11: number): string {
  const idx = ((frameIndex0to11 % 12) + 12) % 12;
  return staticFile(`sprites/${state}/${state}_${String(idx).padStart(2, "0")}.png`);
}

/**
 * 硬边像素厚描边文字阴影生成（白字芯 + 彩色粗描边 + 硬立体下阴影，零模糊）
 */
function buildPixelStrokeShadow(strokeColor: string, r: number, depth = 6): string {
  const shadows: string[] = [];
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const dx = Math.round(Math.cos(a) * r);
    const dy = Math.round(Math.sin(a) * r);
    shadows.push(`${dx}px ${dy}px 0 ${strokeColor}`);
  }
  for (let ir = Math.max(1, r - 2); ir < r; ir += 2) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = Math.round(Math.cos(a) * ir);
      const dy = Math.round(Math.sin(a) * ir);
      shadows.push(`${dx}px ${dy}px 0 ${strokeColor}`);
    }
  }
  // 下方深色像素立体硬阴影
  for (let d = 1; d <= depth; d += 2) {
    shadows.push(`0 ${r + d}px 0 rgba(44,42,92,0.28)`);
  }
  return shadows.join(", ");
}

/**
 * 背景：浅色方格纸纹理缓慢对角呼吸漂移（对齐参考视频清爽手账感）
 */
const SoloGridBackground: React.FC<{ t: number }> = ({ t }) => {
  const tileSize = 240;
  const offX = ((t * 16) % tileSize + tileSize) % tileSize;
  const offY = ((t * 10) % tileSize + tileSize) % tileSize;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: COLORS.baseCanvas,
        backgroundImage: `url(${derivedUrl("grid_tile.png")})`,
        backgroundRepeat: "repeat",
        backgroundSize: `${tileSize}px ${tileSize}px`,
        backgroundPosition: `${offX}px ${offY}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 52% 49%, rgba(255,255,255,0.42) 0%, rgba(225,224,242,0.22) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};

/**
 * 顶部与底部无缝循环滚动的 Gemini 四角星波浪花边条
 * - 顶部：border_006（直边贴顶、波浪朝下），向左滚动
 * - 底部：border_003（直边贴底、波浪朝上），向右滚动
 */
const ScrollingLaceBorders: React.FC<{ t: number }> = ({ t }) => {
  const stripW = 2304;
  const stripH = 68;
  const speed = 42;
  const topShift = -((t * speed) % stripW);
  const botShift = ((t * speed) % stripW) - stripW;

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: W,
          height: stripH,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            width: stripW * 2,
            height: stripH,
            transform: `translateX(${topShift}px)`,
          }}
        >
          <Img
            src={assetUrl("花边_下边缘_无缝长条_32单元_超宽屏")}
            style={{ width: stripW, height: stripH, imageRendering: "pixelated", flexShrink: 0 }}
          />
          <Img
            src={assetUrl("花边_下边缘_无缝长条_32单元_超宽屏")}
            style={{ width: stripW, height: stripH, imageRendering: "pixelated", flexShrink: 0 }}
          />
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: W,
          height: stripH,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            width: stripW * 2,
            height: stripH,
            transform: `translateX(${botShift}px)`,
          }}
        >
          <Img
            src={assetUrl("花边_上边缘_无缝长条_32单元_超宽屏")}
            style={{ width: stripW, height: stripH, imageRendering: "pixelated", flexShrink: 0 }}
          />
          <Img
            src={assetUrl("花边_上边缘_无缝长条_32单元_超宽屏")}
            style={{ width: stripW, height: stripH, imageRendering: "pixelated", flexShrink: 0 }}
          />
        </div>
      </div>
    </>
  );
};

/**
 * 视觉包围盒精确居中的动态像素光标（整数倍最近邻缩放，零模糊、零偏心）
 */
const CenteredCursorSprite: React.FC<{
  item: SoloCursorItem;
  scale: number;
  frameIdx: number;
  style?: React.CSSProperties;
}> = ({ item, scale, frameIdx, style }) => {
  const size = 128 * scale;
  const left = -item.cx * scale;
  const top = -item.cy * scale;

  return (
    <div
      style={{
        position: "relative",
        width: 0,
        height: 0,
        ...style,
      }}
    >
      <Img
        src={spriteUrl(item.state, frameIdx)}
        style={{
          position: "absolute",
          left,
          top,
          width: size,
          height: size,
          maxWidth: "none",
          imageRendering: "pixelated",
          filter: "drop-shadow(0 4px 0 rgba(44,42,92,0.12))",
        }}
      />
    </div>
  );
};

/**
 * 32 全形态卡片总览墙（用于开场 0~6s 与结尾 102~106s）
 */
const OverviewGridScene: React.FC<{
  t: number;
  mode: "intro" | "outro";
  localT: number;
}> = ({ t, mode, localT }) => {
  const titlePop = mode === "intro" ? easeOutBack(clamp01(localT / 0.45)) : 1;
  const outroFade = mode === "outro" ? clamp01((outroSec - localT) / 0.75) : 1;
  const introExit = mode === "intro" ? clamp01((introSec - localT) / 0.3) : 1;
  const sceneOpacity = mode === "intro" ? introExit : outroFade;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: sceneOpacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        paddingTop: 80,
      }}
    >
      {/* 顶部大标题 */}
      <div
        style={{
          transform: `scale(${0.92 + 0.08 * titlePop})`,
          textAlign: "center",
          marginBottom: 14,
        }}
      >
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 54,
            lineHeight: 1.12,
            letterSpacing: 4,
            color: "#FFFFFF",
            textShadow: buildPixelStrokeShadow(
              mode === "outro" ? "#B45CE6" : "#5C5CC6",
              5,
              5
            ),
          }}
        >
          {mode === "intro"
            ? "Gemini娘  32种全动态鼠标指针"
            : "Gemini娘  32 / 32 全形态展示完成"}
        </div>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            marginTop: 10,
            padding: "4px 18px",
            backgroundColor: "rgba(255,255,255,0.92)",
            border: `3px solid ${COLORS.deepIndigo}`,
            borderRadius: 6,
            boxShadow: `0 3px 0 ${COLORS.secondarySurface}`,
            fontFamily: FONT_FAMILY,
            fontSize: 20,
            color: COLORS.deepIndigo,
            letterSpacing: 1,
          }}
        >
          <span style={{ color: "#5C5CC6" }}>● 标准 17 形态</span>
          <span style={{ color: COLORS.borderGrid }}>|</span>
          <span style={{ color: "#B45CE6" }}>● 扩展 15 形态</span>
          <span style={{ color: COLORS.borderGrid }}>|</span>
          <span>128×128 · 12–15FPS 像素动画</span>
        </div>
      </div>

      {/* 8 列 × 4 行 32 卡片网格 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(8, 196px)",
          gridTemplateRows: "repeat(4, 170px)",
          gap: "12px 16px",
          justifyContent: "center",
        }}
      >
        {SOLO_CURSORS.map((item, idx) => {
          const delay = mode === "intro" ? idx * 0.018 : 0;
          const p =
            mode === "intro" ? clamp01((localT - delay) / 0.32) : 1;
          const sc = mode === "intro" ? easeOutBack(p) : 1;
          const isExtra = item.group === "extra";
          const label =
            CARD_SHORT_LABEL[item.state] ?? item.cn.replace(/\n/g, "");

          return (
            <div
              key={item.state}
              style={{
                position: "relative",
                backgroundColor: "rgba(255,255,255,0.94)",
                border: `3px solid ${isExtra ? item.accent : COLORS.mediumPeriwinkle}`,
                borderRadius: 12,
                boxShadow: `0 4px 0 rgba(44,42,92,0.14)`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 6px 7px",
                transform: `scale(${sc})`,
                opacity: clamp01(p * 1.6),
                overflow: "hidden",
              }}
            >
              {/* 编号 */}
              <div
                style={{
                  position: "absolute",
                  left: 7,
                  top: 5,
                  fontFamily: FONT_FAMILY,
                  fontSize: 12,
                  color: isExtra ? item.accent : COLORS.lightIndigo,
                  lineHeight: 1,
                }}
              >
                {String(item.order).padStart(2, "0")}
              </div>
              {isExtra && (
                <div
                  style={{
                    position: "absolute",
                    right: 7,
                    top: 6,
                    width: 8,
                    height: 8,
                    backgroundColor: item.accent,
                    borderRadius: 1,
                  }}
                />
              )}

              {/* 动态像素光标（1:1 源像素锐利居中） */}
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "100%",
                  marginTop: 4,
                }}
              >
                <CenteredCursorSprite
                  item={item}
                  scale={1}
                  frameIdx={Math.floor(t * item.fps) % 12}
                />
              </div>

              {/* 中文标签 */}
              <div
                style={{
                  fontFamily: FONT_FAMILY,
                  fontSize: 18,
                  lineHeight: 1.1,
                  color: COLORS.deepIndigo,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 底部 32 颗星极简进度条（独立展示阶段常驻）
 */
const BottomProgressDots: React.FC<{ activeIndex: number }> = ({ activeIndex }) => {
  return (
    <div
      style={{
        position: "absolute",
        bottom: 84,
        left: 0,
        width: W,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 10,
        pointerEvents: "none",
      }}
    >
      {SOLO_CURSORS.map((item, idx) => {
        const isCurrent = idx === activeIndex;
        const isPast = idx < activeIndex;
        const color = item.group === "extra" ? item.accent : COLORS.mediumPeriwinkle;
        return (
          <div
            key={item.state}
            style={{
              width: isCurrent ? 30 : 12,
              height: 12,
              borderRadius: 2,
              backgroundColor: isCurrent
                ? color
                : isPast
                ? `${color}99`
                : "rgba(212,214,238,0.85)",
              border: isCurrent ? `2px solid ${COLORS.deepIndigo}` : "2px solid transparent",
              boxShadow: isCurrent ? `0 2px 0 rgba(44,42,92,0.22)` : "none",
              transition: "none",
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * 单品独立展示页（致敬参考视频的经典左字右图黄金分栏）
 */
const SoloCursorScene: React.FC<{
  item: SoloCursorItem;
  localT: number;
  index: number;
}> = ({ item, localT, index }) => {
  const animFrame = Math.floor(localT * item.fps) % 12;

  // 干脆利落的入场弹跳与极轻柔退场
  const enterP = clamp01(localT / 0.22);
  const exitP = clamp01((perCursorSec - localT) / 0.14);
  const enterScale = 0.88 + 0.12 * easeOutBack(enterP);
  const textSlideX = (1 - easeOutCubic(enterP)) * -32;
  const opacity = Math.min(clamp01(enterP * 2.5), exitP);

  const lines = item.cn.split("\n");
  const isMultiLine = lines.length > 1;
  const mainFontSize = isMultiLine
    ? 72
    : item.cn.length >= 6
    ? 78
    : 96;

  // 微弱装饰闪星呼吸
  const starTwinkle1 = 0.55 + 0.45 * Math.sin(localT * 6.0);
  const starTwinkle2 = 0.55 + 0.45 * Math.cos(localT * 5.2 + 1.1);

  return (
    <div style={{ position: "absolute", inset: 0, opacity }}>
      {/* 左侧信息区 */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 0,
          width: 780,
          height: H,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          paddingBottom: 22,
          transform: `translateX(${textSlideX}px)`,
        }}
      >
        {/* 编号 + 类别徽章 */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 26,
            padding: "7px 20px",
            backgroundColor: "#FFFFFF",
            border: `3px solid ${COLORS.deepIndigo}`,
            borderRadius: 8,
            boxShadow: `0 4px 0 ${item.accent}44`,
            fontFamily: FONT_FAMILY,
            fontSize: 24,
            lineHeight: 1,
          }}
        >
          <span style={{ color: item.accent, letterSpacing: 1 }}>
            {String(item.order).padStart(2, "0")} / 32
          </span>
          <span style={{ color: COLORS.borderGrid }}>·</span>
          <span
            style={{
              color: item.group === "extra" ? item.accent : COLORS.deepIndigo,
            }}
          >
            {item.group === "extra" ? "扩展指针" : "标准指针"}
          </span>
        </div>

        {/* 超大像素粗描边中文名 */}
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: mainFontSize,
            lineHeight: isMultiLine ? 1.24 : 1.12,
            letterSpacing: isMultiLine ? 4 : 6,
            color: "#FFFFFF",
            textAlign: "center",
            textShadow: buildPixelStrokeShadow(item.accent, 6, 6),
            whiteSpace: "pre-line",
          }}
        >
          {item.cn}
        </div>

        {/* 英文名与系统用途 */}
        <div
          style={{
            marginTop: 28,
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            padding: "8px 22px",
            backgroundColor: "rgba(255,255,255,0.88)",
            border: `3px solid ${item.accent}AA`,
            borderRadius: 6,
            fontFamily: FONT_FAMILY,
            fontSize: 26,
            color: COLORS.deepIndigo,
            letterSpacing: 1,
          }}
        >
          <span>{item.state}.ani</span>
          <span style={{ color: COLORS.borderGrid }}>|</span>
          <span style={{ color: item.accent, fontSize: 20 }}>{item.role}</span>
          <span style={{ color: COLORS.borderGrid }}>|</span>
          <span style={{ color: item.fps === 15 ? "#E0569C" : COLORS.mediumPeriwinkle, fontSize: 20 }}>
            {item.fps}FPS
          </span>
        </div>

        {/* 12 帧实时循环指示条 */}
        <div
          style={{
            marginTop: 28,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              fontFamily: FONT_FAMILY,
              fontSize: 18,
              color: COLORS.deepIndigo,
              opacity: 0.78,
              marginRight: 6,
            }}
          >
            FRAME
          </span>
          {Array.from({ length: 12 }, (_, fi) => {
            const active = fi === animFrame;
            return (
              <div
                key={fi}
                style={{
                  width: active ? 20 : 11,
                  height: 11,
                  backgroundColor: active
                    ? item.accent
                    : "rgba(212,214,238,0.92)",
                  border: active
                    ? `2px solid ${COLORS.deepIndigo}`
                    : "2px solid rgba(92,92,198,0.22)",
                  borderRadius: 2,
                }}
              />
            );
          })}
          <span
            style={{
              fontFamily: FONT_FAMILY,
              fontSize: 18,
              color: item.accent,
              marginLeft: 6,
              width: 62,
              textAlign: "left",
            }}
          >
            {String(animFrame + 1).padStart(2, "0")}/12
          </span>
        </div>
      </div>

      {/* 右侧超大光标展示舞台 */}
      <div
        style={{
          position: "absolute",
          left: 1340 - 360,
          top: 522 - 360,
          width: 720,
          height: 720,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${enterScale})`,
        }}
      >
        {/* 清爽半透明白底圆角舞台框（极低抢戏度，衬托高对比像素轮廓） */}
        <div
          style={{
            position: "absolute",
            inset: 22,
            backgroundColor: "rgba(255,255,255,0.72)",
            border: `4px dashed ${item.accent}66`,
            borderRadius: 28,
            boxShadow: `0 12px 0 rgba(92,92,198,0.08)`,
          }}
        />

        {/* 四角微装饰：像素闪星 */}
        <Img
          src={assetUrl("符号_四角闪星_双颗")}
          style={{
            position: "absolute",
            left: -2,
            top: 4,
            width: 52,
            height: 48,
            imageRendering: "pixelated",
            zIndex: 5,
            opacity: starTwinkle1,
            transform: `translateY(${Math.sin(localT * 3.5) * 4}px)`,
          }}
        />
        <Img
          src={assetUrl("符号_四角闪星_单颗")}
          style={{
            position: "absolute",
            right: 4,
            bottom: 8,
            width: 48,
            height: 44,
            imageRendering: "pixelated",
            zIndex: 5,
            opacity: starTwinkle2,
            transform: `translateY(${Math.cos(localT * 3.1) * 4}px)`,
          }}
        />

        {/* 5x 整数像素缩放主体，严格按 12 帧合并包围盒视觉居中 */}
        <CenteredCursorSprite
          item={item}
          scale={5}
          frameIdx={animFrame}
          style={{ zIndex: 2 }}
        />
      </div>

      {/* 底部 32 颗星进度指示 */}
      <BottomProgressDots activeIndex={index} />
    </div>
  );
};

export const SoloShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = Math.min(frame / fps, totalSec - 0.001);

  const soloStart = introSec;
  const soloEnd = introSec + SOLO_CURSORS.length * perCursorSec;

  const isIntro = t < soloStart;
  const isOutro = t >= soloEnd;
  const soloIndex = Math.min(
    SOLO_CURSORS.length - 1,
    Math.max(0, Math.floor((t - soloStart) / perCursorSec))
  );
  const soloLocalT = t - (soloStart + soloIndex * perCursorSec);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.baseCanvas, overflow: "hidden" }}>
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

      {/* 专属重构配乐：《星光方格纸 · 星光展廊版》（106.00s，含 32 拍轻柔切换星铃） */}
      <Audio src={staticFile("audio/solo_master_mix.wav")} volume={0.94} />

      {/* 第 1 层：无缝方格纸底图 */}
      <SoloGridBackground t={t} />

      {/* 第 2 层：主内容区 */}
      {isIntro && <OverviewGridScene t={t} mode="intro" localT={t} />}
      {!isIntro && !isOutro && (
        <SoloCursorScene
          item={SOLO_CURSORS[soloIndex]}
          localT={soloLocalT}
          index={soloIndex}
        />
      )}
      {isOutro && (
        <OverviewGridScene t={t} mode="outro" localT={t - soloEnd} />
      )}

      {/* 第 3 层：顶部与底部无缝滚动 Gemini 星波浪花边 */}
      <ScrollingLaceBorders t={t} />
    </AbsoluteFill>
  );
};
