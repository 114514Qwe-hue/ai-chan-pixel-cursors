/**
 * 无限方格纸长卷 · 全局统一世界坐标系（1920x1080 逻辑像素基准）
 * 整张画卷水平从 x=0 延伸至 x=25500，垂直默认中心 y=0（屏幕中心为 y=540）。
 * 所有 6 幕窗口均“躺”在同一张方格纸上，实现 100% 零硬切与真实 PanLeft 倒带掠过前幕！
 */

export const SCREEN_W = 1920;
export const SCREEN_H = 1080;
export const HOTSPOT = 32; // 严格统一热点 (32, 32)

// 每个主组件在世界坐标中的左上角位置（基于实测 4x 尺寸精排）
export const WORLD = {
  // 开场区：四角星与片名
  introStar: { x: 0, y: -10 },
  introTitle: { x: 0, y: 185 },

  // 第一幕：Dialog (1072 x 608) —— 略偏右入画停稳
  dialog: { x: 1520, y: -290, w: 1072, h: 608 },

  // 第二幕：Notepad (1072 x 608) + Paint (1072 x 608) 半重叠错落同框
  notepad: { x: 3420, y: -305, w: 1072, h: 608 },
  paint:   { x: 4680, y: -255, w: 1072, h: 608 },

  // 第三幕：Spreadsheet (1072 x 616) —— Paint 青色曲线冲出画布右缘一路连到列分隔线 (x = 6360 + 740 = 7100)
  sheet:   { x: 6360, y: -295, w: 1072, h: 616 },

  // 中场：长卷一瞥锚点（镜头拉远 0.58x，左见 1-3 幕彩色窗口排成一行，右见 4-5 幕灰色剪影）
  interludeMid: { x: 8050, y: 0 },

  // 第四幕：缩放窗 (728 x 540) 歪 8° 入画 -> 摆正 -> 四向拉伸变形为框选窗 (760 x 596)
  resizeWin: { x: 8920, y: -275, w: 728, h: 540 },

  // 第五幕：文件管理器 (760 x 596) —— 第四幕虚线选区一路向右拉长把整个文件管理器框住！
  fileMgr: { x: 10980, y: -290, w: 760, h: 596 },
  // 传送门 T4 高速飞越至联系人卡 (356 x 432)
  contactCard: { x: 13140, y: -220, w: 356, h: 432 },

  // 第六幕：看图器 (648 x 588) + 浏览器 (824 x 588)
  viewer:  { x: 14720, y: -285, w: 648, h: 588 },
  browser: { x: 16180, y: -285, w: 824, h: 588 },

  // 尾声：8x4 图鉴墙 + 技术卡片 + GET 终幕小窗（远隔于更右侧纯净纸面，双重防穿帮）
  finaleWall: { x: 24000, y: 0 },
  techCardsStart: { x: 25620, y: 0 }, // 宽 840，中心在 26040
  getDialog: { x: 27420, y: -210 },   // 宽 640，中心在 27740
} as const;

export function worldToScreen(
  wx: number,
  wy: number,
  camX: number,
  camY: number,
  zoom: number
): { sx: number; sy: number } {
  return {
    sx: (wx - camX) * zoom + SCREEN_W / 2,
    sy: (wy - camY) * zoom + SCREEN_H / 2,
  };
}
