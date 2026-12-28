import React from "react";
import { Img } from "remotion";
import {
  ACT_BY_ID,
  COLORS,
  FONT_FAMILY,
  TIMELINE,
  UnlockInfo,
  assetUrl,
} from "../data/assets";
import { applyEase, clamp01, lerp } from "../engine/math";
import { SCREEN_H, SCREEN_W, worldToScreen } from "../engine/worldLayout";

interface HudProps {
  t: number;
  camX: number;
  camY: number;
  zoom: number;
  curX: number;
  curY: number;
  curState: string;
  /** PanDown 时下花边冲入并被穿过，PanUp 时上花边被向上冲破 */
  topBorderOffsetY: number;
  bottomBorderOffsetY: number;
  /** 尾声淡出前是否隐藏 HUD */
  hudOpacity: number;
}

const PIXEL_BORDER = `3px solid ${COLORS.deepIndigo}`;

/**
 * 顶部 32 星进度花边（锁定在屏幕上方不随镜头滚）
 * 严格对应通用规则 4.1：
 * - 初始 32 颗 Gemini 星全部灰着 (#D4D6EE)
 * - 每解锁一态点亮对应格为该幕主色 + 4 帧像素闪烁
 * - 第 16 颗星变金闪三下；32/32 全亮后化作金色流光向左奔流
 */
const TopStarProgressBorder: React.FC<{
  t: number;
  offsetY: number;
}> = ({ t, offsetY }) => {
  const unitW = SCREEN_W / 32; // 精确 60px × 32 = 1920px
  const allComplete = t >= 91.0;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: offsetY,
        width: SCREEN_W,
        height: 62,
        display: "flex",
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {TIMELINE.unlocks.map((u, idx) => {
        const unlocked = t >= u.t;
        const dt = t - u.t;
        const isFirstSlow = u.order === 1;
        const flyDur = isFirstSlow ? 0.85 : 0.48;
        const lit = unlocked && dt >= flyDur * 0.72;
        const litDt = dt - flyDur * 0.72;

        // 点亮瞬间 4 帧像素闪烁（@60fps 约 0.26s 内闪 2 次）
        const flash4 =
          lit && litDt >= 0 && litDt < 0.28
            ? Math.floor(litDt * 24) % 2 === 0
            : false;

        // 第 16 颗星（过半！）金色闪三下
        const isHalfStar = u.order === 16;
        const halfFlash =
          isHalfStar && lit && litDt >= 0 && litDt < 0.75
            ? Math.floor(litDt * 12) % 2 === 0
            : false;

        // 32/32 金色流光向左奔流
        const goldWave = allComplete
          ? 0.55 + 0.45 * Math.sin((t - 91.0) * 10.0 + idx * 0.48)
          : 0;

        const actColor = ACT_BY_ID[u.act]?.color ?? COLORS.lightIndigo;
        const starGlowColor = allComplete
          ? COLORS.accentGold
          : isHalfStar
          ? COLORS.accentGold
          : actColor;

        return (
          <div
            key={u.order}
            style={{
              position: "relative",
              width: unitW,
              height: 58,
              flexShrink: 0,
            }}
          >
            {/* 像素波浪花边底（垂直翻转使直线贴顶、波浪向下垂挂） */}
            <Img
              src={assetUrl("花边_上边缘_单循环单元_18x17")}
              style={{
                width: unitW,
                height: 56,
                transform: "scaleY(-1)",
                imageRendering: "pixelated",
                filter: !lit
                  ? "grayscale(1) brightness(1.18) contrast(0.75) opacity(0.62)"
                  : allComplete
                  ? `sepia(0.85) saturate(2.8) hue-rotate(8deg) brightness(${1.05 + goldWave * 0.35})`
                  : flash4 || halfFlash
                  ? "brightness(1.75) saturate(1.5)"
                  : "none",
              }}
            />
            {/* 中心像素四角星高亮覆层，精确按幕主色点亮 */}
            {lit && (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: 23,
                  width: 14,
                  height: 14,
                  transform: `translate(-50%, -50%) scale(${flash4 || halfFlash ? 1.5 : 1})`,
                  borderRadius: 2,
                  background: starGlowColor,
                  boxShadow: `0 0 ${flash4 || allComplete ? 14 : 7}px ${starGlowColor}`,
                  clipPath:
                    "polygon(50% 0%, 64% 36%, 100% 50%, 64% 64%, 50% 100%, 36% 64%, 0% 50%, 36% 36%)",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

/**
 * 底部持续反向慢滚花边（1.2x 视差 + 持续滚动，与顶部静止计分板形成一动一静对比）
 */
const BottomScrollingBorder: React.FC<{
  t: number;
  camX: number;
  offsetY: number;
}> = ({ t, offsetY }) => {
  const unitW = 72;
  // 持续平稳的反向慢滚（在 PanLeft 倒带段平滑反转方向，避免直接乘原始 camX 造成高频闪动）
  let scrollPx = t * 64;
  if (t >= 80.0 && t < 82.5) {
    scrollPx += (t - 80.0) * 180; // PanRight 顺势加速
  } else if (t >= 85.5 && t < 88.5) {
    scrollPx = 85.5 * 64 + 450 - (t - 85.5) * 220; // PanLeft 倒带反向平稳飞滚
  } else if (t >= 88.5) {
    scrollPx = 85.5 * 64 + 450 - 660 + (t - 88.5) * 64;
  }
  const shift = ((scrollPx % unitW) + unitW) % unitW;
  const count = Math.ceil(SCREEN_W / unitW) + 3;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        bottom: -offsetY,
        width: SCREEN_W,
        height: 62,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          transform: `translateX(${-shift}px)`,
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <Img
            key={i}
            src={assetUrl("花边_下边缘_单循环单元_18x17")}
            style={{
              width: unitW,
              height: 62,
              flexShrink: 0,
              transform: "scaleY(-1)",
              imageRendering: "pixelated",
            }}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * 左下角「形态计数器」像素迷你窗（约 276x98）
 * - 数字切换 6 帧老虎机向上滚动
 * - 31/32 时边框转 #FF5CA8 粉红并抖动
 */
const FormCounterWidget: React.FC<{
  t: number;
  unlockedCount: number;
  lastUnlock: UnlockInfo | null;
  currentActId: number;
}> = ({ t, unlockedCount, lastUnlock, currentActId }) => {
  const isLastOne = unlockedCount === 31;
  const isComplete = unlockedCount === 32;
  const shakeX = isLastOne ? Math.sin(t * 58) * 3.5 : 0;
  const shakeY = isLastOne ? Math.cos(t * 47) * 2.0 : 0;

  // 老虎机 6 帧滚动（0.10s）
  const dt = lastUnlock ? t - lastUnlock.t : 99;
  const slotP = clamp01(dt / 0.12);
  const slotEase = applyEase(slotP, "out");
  const prevNum = Math.max(0, unlockedCount - 1);

  // 计算当前幕内进度条
  const actUnlocks = TIMELINE.unlocks.filter((u) => u.act === currentActId);
  const actDone = actUnlocks.filter((u) => t >= u.t).length;
  const actTotal = Math.max(1, actUnlocks.length);

  const borderColor = isLastOne
    ? COLORS.accentPink
    : isComplete
    ? COLORS.accentGold
    : COLORS.deepIndigo;
  const barColor = isLastOne
    ? COLORS.accentPink
    : isComplete
    ? COLORS.accentGold
    : COLORS.lightIndigo;

  return (
    <div
      style={{
        position: "absolute",
        left: 28,
        bottom: 72,
        width: 284,
        backgroundColor: COLORS.cardHighlight,
        border: `3px solid ${borderColor}`,
        boxShadow: isLastOne
          ? `4px 4px 0 ${COLORS.accentPink}, 0 0 18px rgba(255,92,168,0.45)`
          : `5px 5px 0 rgba(44,42,92,0.22)`,
        fontFamily: FONT_FAMILY,
        transform: `translate(${shakeX}px, ${shakeY}px)`,
        pointerEvents: "none",
      }}
    >
      {/* 标题栏 */}
      <div
        style={{
          height: 26,
          backgroundColor: barColor,
          borderBottom: `2px solid ${borderColor}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 8px",
          color: isComplete ? COLORS.primaryInk : "#FFFFFF",
          fontSize: 13,
          letterSpacing: 1,
        }}
      >
        <span>{isLastOne ? "FORM · LAST ONE!" : isComplete ? "FORM · COMPLETE!" : "FORM COUNTER"}</span>
        <span style={{ opacity: 0.9 }}>? ×</span>
      </div>

      {/* 主体数字 + 剩余 */}
      <div style={{ padding: "8px 12px 10px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
          }}
        >
          {/* 老虎机滚动窗口 */}
          <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
            <div
              style={{
                height: 30,
                width: 44,
                overflow: "hidden",
                position: "relative",
                color: isLastOne ? COLORS.accentPink : COLORS.deepIndigo,
                fontSize: 26,
                lineHeight: "30px",
              }}
            >
              <div
                style={{
                  transform: `translateY(${-slotEase * 30}px)`,
                }}
              >
                <div style={{ height: 30 }}>{String(prevNum).padStart(2, "0")}</div>
                <div style={{ height: 30 }}>{String(unlockedCount).padStart(2, "0")}</div>
              </div>
            </div>
            <span style={{ fontSize: 18, color: COLORS.mediumPeriwinkle }}>/ 32</span>
          </div>

          <span
            style={{
              fontSize: 15,
              color: isLastOne ? COLORS.accentPink : COLORS.primaryInk,
            }}
          >
            {isComplete ? "全图鉴达成" : isLastOne ? "最后一个！" : `剩余 ${32 - unlockedCount}`}
          </span>
        </div>

        {/* 幕内像素格进度条 */}
        <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
          {Array.from({ length: actTotal }, (_, i) => {
            const filled = i < actDone;
            const c = ACT_BY_ID[currentActId]?.color ?? COLORS.lightIndigo;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 10,
                  border: `2px solid ${COLORS.deepIndigo}`,
                  backgroundColor: filled ? c : COLORS.secondarySurface,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * 右下角「章节点」6 段：ACT ① ② ③ ④ ⑤ ⑥
 */
const ActChaptersWidget: React.FC<{ t: number; currentActId: number }> = ({
  t,
  currentActId,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        right: 28,
        bottom: 74,
        backgroundColor: COLORS.cardHighlight,
        border: PIXEL_BORDER,
        boxShadow: "5px 5px 0 rgba(44,42,92,0.2)",
        padding: "7px 12px",
        display: "flex",
        alignItems: "center",
        gap: 8,
        fontFamily: FONT_FAMILY,
        pointerEvents: "none",
      }}
    >
      <span style={{ fontSize: 14, color: COLORS.deepIndigo, marginRight: 2 }}>ACT</span>
      {TIMELINE.acts.map((act) => {
        const done = t >= act.end;
        const active = currentActId === act.id && !done;
        return (
          <div
            key={act.id}
            style={{
              width: 28,
              height: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `2px solid ${COLORS.deepIndigo}`,
              backgroundColor: done
                ? act.color
                : active
                ? COLORS.accentGold
                : COLORS.baseCanvas,
              color: done ? "#FFFFFF" : COLORS.primaryInk,
              fontSize: 14,
              transform: active ? "scale(1.12)" : "scale(1)",
            }}
          >
            {done ? "✓" : act.id}
          </div>
        );
      })}
    </div>
  );
};

/**
 * 解锁动效三件套：
 * 1) 热点爆出 符号_四角闪星_双颗
 * 2) 指针旁弹出状态名牌（带 Win 原生 / Windhawk 扩展 彩色标签）
 * 3) 一枚迷你 Gemini 星从热点沿抛物线飞向顶部 32 单元花边对应格落位
 */
const UnlockFeedbackLayer: React.FC<{
  t: number;
  camX: number;
  camY: number;
  zoom: number;
  curX: number;
  curY: number;
}> = ({ t, camX, camY, zoom, curX, curY }) => {
  const { sx: curSx, sy: curSy } = worldToScreen(curX, curY, camX, camY, zoom);

  // 查找最近触发的解锁（0.0 ~ 1.75s 内显示名牌与闪星飞星）
  const activeEvents = TIMELINE.unlocks.filter((u) => {
    const dt = t - u.t;
    const maxLife = u.order === 1 ? 2.1 : 1.55;
    return dt >= 0 && dt <= maxLife;
  });

  // 只取最新的一个作为名牌，防止快速四连击时名牌重叠
  const latest = activeEvents.length > 0 ? activeEvents[activeEvents.length - 1] : null;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* 飞向顶部花边的迷你星（每个近期解锁独立飞行） */}
      {activeEvents.map((u) => {
        const dt = t - u.t;
        const slow = u.order === 1 ? 1.5 : 1.0;
        const flyDur = 0.56 * slow;
        const burstDur = 0.36 * slow;

        const targetX = (u.order - 0.5) * (SCREEN_W / 32);
        const targetY = 24;

        const flyP = clamp01(dt / flyDur);
        const fe = applyEase(flyP, "inOut");
        const starX = lerp(curSx, targetX, fe);
        const starY = lerp(curSy, targetY, fe) - Math.sin(flyP * Math.PI) * 140;

        const burstP = clamp01(dt / burstDur);
        return (
          <React.Fragment key={u.order}>
            {/* 1) 热点爆闪 符号_四角闪星_双颗 */}
            {burstP < 1 && (
              <Img
                src={assetUrl("符号_四角闪星_双颗")}
                style={{
                  position: "absolute",
                  left: curSx,
                  top: curSy,
                  width: 96,
                  height: 96,
                  transform: `translate(-50%, -50%) scale(${0.5 + burstP * 1.15}) rotate(${burstP * 25}deg)`,
                  opacity: 1 - burstP,
                  imageRendering: "pixelated",
                }}
              />
            )}
            {/* 3) 迷你 Gemini 星飞入顶部对应格 */}
            {flyP < 1 && (
              <Img
                src={assetUrl("配件_Gemini四角星")}
                style={{
                  position: "absolute",
                  left: starX,
                  top: starY,
                  width: 34,
                  height: 34,
                  transform: `translate(-50%, -50%) scale(${1.15 - flyP * 0.55}) rotate(${flyP * 360}deg)`,
                  imageRendering: "pixelated",
                  filter: "drop-shadow(0 0 8px rgba(252,218,120,0.9))",
                }}
              />
            )}
          </React.Fragment>
        );
      })}

      {/* 2) 跟随指针的状态名牌 */}
      {latest && (() => {
        const dt = t - latest.t;
        const slow = latest.order === 1 ? 1.5 : 1.0;
        const life = 1.45 * slow;
        const enter = applyEase(clamp01(dt / (0.18 * slow)), "outBack");
        const fadeOut = dt > life - 0.25 ? 1 - clamp01((dt - (life - 0.25)) / 0.25) : 1;
        // 已移除特写放大镜，状态名牌可在整个屏幕安全区内自然跟随指针
        const cardX = Math.max(220, Math.min(SCREEN_W - 240, curSx + 86));
        const cardY = Math.max(98, Math.min(SCREEN_H - 170, curSy - 68));
        const badgeBg = latest.ext ? COLORS.accentOrchid : COLORS.lightIndigo;
        const badgeText = latest.ext ? "Windhawk 扩展" : "Win 原生";

        return (
          <div
            style={{
              position: "absolute",
              left: cardX,
              top: cardY,
              transform: `translate(-50%, -50%) scale(${enter})`,
              opacity: fadeOut,
              display: "flex",
              alignItems: "center",
              gap: 10,
              backgroundColor: COLORS.cardHighlight,
              border: PIXEL_BORDER,
              boxShadow: "4px 4px 0 rgba(44,42,92,0.22)",
              padding: "6px 12px",
              fontFamily: FONT_FAMILY,
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ fontSize: 16, color: COLORS.deepIndigo }}>
              #{String(latest.order).padStart(2, "0")} {latest.state.toUpperCase()}
            </span>
            <span style={{ fontSize: 15, color: COLORS.mediumPeriwinkle }}>· {latest.cn}</span>
            <span
              style={{
                fontSize: 13,
                padding: "2px 8px",
                backgroundColor: badgeBg,
                color: "#FFFFFF",
                border: `2px solid ${COLORS.deepIndigo}`,
              }}
            >
              {badgeText}
            </span>
          </div>
        );
      })()}
    </div>
  );
};

/**
 * 5 个里程碑提示（只在 01/32, 12/32, 16/32, 31/32, 32/32 出现，避免疲劳）
 */
const MilestoneBanner: React.FC<{ t: number }> = ({ t }) => {
  const milestones = [
    { t0: 5.5,  dur: 2.3, text: "开始收集 · 共 32 种形态", sub: "关注顶部 32 颗星进度花边", bg: COLORS.lightIndigo, fg: "#FFFFFF" },
    { t0: 35.0, dur: 1.8, text: "PART 1 CLEAR · 还剩 20", sub: "前 3 幕 12 种形态已集齐", bg: COLORS.accentCyan, fg: COLORS.primaryInk },
    { t0: 46.0, dur: 1.5, text: "过半！还剩 16", sub: "第 16 颗星金色点亮", bg: COLORS.accentGold, fg: COLORS.primaryInk },
    { t0: 85.5, dur: 2.2, text: "最后一个！ 31 / 32", sub: "倒带回放 · 准备冲刺", bg: COLORS.accentPink, fg: "#FFFFFF" },
    { t0: 91.0, dur: 2.4, text: "COMPLETE · 32 / 32", sub: "Win11 原生 17 + Windhawk 扩展 15 全达成", bg: COLORS.accentGold, fg: COLORS.primaryInk },
  ];

  const active = milestones.find((m) => t >= m.t0 && t <= m.t0 + m.dur);
  if (!active) return null;

  const dt = t - active.t0;
  const enter = applyEase(clamp01(dt / 0.22), "outBack");
  const exit = dt > active.dur - 0.35 ? 1 - clamp01((dt - (active.dur - 0.35)) / 0.35) : 1;
  const isBigComplete = active.t0 === 91.0;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: isBigComplete ? "44%" : 108,
        transform: `translate(-50%, -50%) scale(${enter})`,
        opacity: exit,
        backgroundColor: active.bg,
        color: active.fg,
        border: `4px solid ${COLORS.deepIndigo}`,
        boxShadow: isBigComplete
          ? "0 0 40px rgba(252,218,120,0.85), 8px 8px 0 rgba(44,42,92,0.3)"
          : "6px 6px 0 rgba(44,42,92,0.22)",
        padding: isBigComplete ? "22px 46px" : "10px 26px",
        textAlign: "center",
        fontFamily: FONT_FAMILY,
        pointerEvents: "none",
      }}
    >
      <div style={{ fontSize: isBigComplete ? 48 : 26, letterSpacing: 2 }}>{active.text}</div>
      <div style={{ fontSize: isBigComplete ? 20 : 15, marginTop: 4, opacity: 0.9 }}>
        {active.sub}
      </div>
    </div>
  );
};

export const HudSystem: React.FC<HudProps> = ({
  t,
  camX,
  camY,
  zoom,
  curX,
  curY,
  curState,
  topBorderOffsetY,
  bottomBorderOffsetY,
  hudOpacity,
}) => {
  const unlockedList = TIMELINE.unlocks.filter((u) => t >= u.t);
  const unlockedCount = unlockedList.length;
  const lastUnlock = unlockedList.length > 0 ? unlockedList[unlockedList.length - 1] : null;

  // 当前所在幕（用于幕内进度与右下章节点高亮）
  let currentActId = 1;
  for (const act of TIMELINE.acts) {
    if (t >= act.start) currentActId = act.id;
  }

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* 上下花边全程常驻（尾声 32 颗金色流光花边保持 100% 明亮！） */}
      <TopStarProgressBorder t={t} offsetY={topBorderOffsetY} />
      <BottomScrollingBorder t={t} camX={camX} offsetY={bottomBorderOffsetY} />

      {/* 可在尾声图鉴墙优雅隐藏的交互 HUD 组件（已按要求彻底移除特写放大镜） */}
      <div style={{ position: "absolute", inset: 0, opacity: hudOpacity }}>
        <UnlockFeedbackLayer t={t} camX={camX} camY={camY} zoom={zoom} curX={curX} curY={curY} />
        <MilestoneBanner t={t} />
        <FormCounterWidget
          t={t}
          unlockedCount={unlockedCount}
          lastUnlock={lastUnlock}
          currentActId={currentActId}
        />
        <ActChaptersWidget t={t} currentActId={currentActId} />
      </div>
    </div>
  );
};
