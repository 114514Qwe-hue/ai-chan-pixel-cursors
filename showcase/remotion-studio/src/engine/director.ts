import { Keyframe, PointKF, clamp01, evalPointTrack, evalTrack, lerp } from "./math";
import {
  evalFullPixelBrush,
  evalGrabbingPhysics,
  evalNotepadHorizontal,
  evalNotepadVertical,
} from "./strokes";
import { WORLD } from "./worldLayout";

export interface DirectorFrame {
  t: number;
  camX: number;
  camY: number;
  zoom: number;
  curX: number;
  curY: number;
  cursorState: string;
  cursorVisible: boolean;
  cursorOpacity: number;
  /** 开场 0–2s 使用白色小箭头冲撞四角星 */
  useIntroArrow: boolean;
  /** 中场 38–41s 脚下骑着小光标_金色星星 */
  rideGoldStar: boolean;
  /** 特效参数 */
  vignetteOpacity: number;
  whiteFlashOpacity: number;
  fadeOpacity: number; // 开场淡入 & 片尾淡出黑/浅紫遮罩
  speedLineMode: "none" | "right" | "down" | "left" | "up" | "portal";
  speedLineIntensity: number;
  topBorderOffsetY: number;
  bottomBorderOffsetY: number;
  hudOpacity: number;
  rewindIndicator: boolean;
}

// 关键坐标快捷锚点（与 partOffsets.json 0.00 误差对齐）
const DLG = WORLD.dialog;       // (1520, -290)
const NPD = WORLD.notepad;      // (3420, -305)
const PNT = WORLD.paint;        // (4680, -255)
const SHT = WORLD.sheet;        // (6360, -295)
const RSZ = WORLD.resizeWin;    // (9660, -275)
const FLM = WORLD.fileMgr;      // (11720, -290)
const CTC = WORLD.contactCard;  // (13880, -220)
const VWR = WORLD.viewer;       // (15460, -285)
const BRW = WORLD.browser;      // (16920, -285)

/**
 * 1) 光标世界坐标轨道（导游领跑：总比镜头提前 0.2s 移动！）
 */
const CURSOR_TRACK: PointKF[] = [
  // 开场 0–5s：白箭头从右外飞入撞击 (0, -10) 四角星
  { t: 0.0,  x: 780,  y: -140, ease: "linear" },
  { t: 1.0,  x: 720,  y: -110, ease: "linear" },
  { t: 2.0,  x: 0,    y: -10,  ease: "in" },
  { t: 3.8,  x: 0,    y: -10,  ease: "linear" },
  { t: 4.8,  x: 420,  y: -10,  ease: "inOut" },

  // 第一幕 Dialog (05–20s)
  { t: 5.5,  x: DLG.x + 480, y: DLG.y + 135, ease: "out" },     // 01 Normal 晃到标题栏下方
  { t: 6.9,  x: DLG.x + 560, y: DLG.y + 145, ease: "inOut" },
  { t: 7.5,  x: DLG.x + 930, y: DLG.y + 56,  ease: "inOut" },   // 02 Help 点问号按钮
  { t: 8.8,  x: DLG.x + 930, y: DLG.y + 56,  ease: "linear" },
  { t: 9.5,  x: DLG.x + 320, y: DLG.y + 240, ease: "inOut" },   // 03 Working 绕进度条踱步
  { t: 10.5, x: DLG.x + 620, y: DLG.y + 215, ease: "inOut" },
  { t: 11.5, x: DLG.x + 515, y: DLG.y + 240, ease: "inOut" },   // 04 Busy 卡在青蓝格
  { t: 12.9, x: DLG.x + 515, y: DLG.y + 240, ease: "linear" },
  { t: 13.5, x: DLG.x + 1006, y: DLG.y + 56, ease: "inOut" },   // 05 Unavailable 点关闭×被拒
  { t: 14.9, x: DLG.x + 1006, y: DLG.y + 56, ease: "linear" },
  { t: 15.5, x: DLG.x + 536, y: DLG.y + 520, ease: "inOut" },   // 06 Link 飘到 More Info
  { t: 17.0, x: DLG.x + 536, y: DLG.y + 520, ease: "linear" },
  // T1 长滑 (17.0–20.0s)：光标与镜头同步右移，画面上指针纹丝不动、整张纸在脚下向左滑走！
  { t: 19.8, x: NPD.x + 536, y: NPD.y + 340, ease: "inOut" },

  // 第二幕 Notepad + Paint (20–28s)
  { t: 20.55, x: NPD.x + 64,  y: NPD.y + 452, ease: "out" },     // 07 Text 对准左栏第 7 行起点
  { t: 22.25, x: NPD.x + 319, y: NPD.y + 522, ease: "linear" },  // 第 9 行终点（由 evalNotepadHorizontal 精确接管）
  { t: 22.65, x: NPD.x + 666, y: NPD.y + 272, ease: "inOut" },   // 08 VerticalText 丝滑飞到右栏待写竖列顶端
  { t: 24.85, x: NPD.x + 598, y: NPD.y + 483, ease: "linear" },  // 竖排终点（由 evalNotepadVertical 精确接管）
  { t: 25.5, x: PNT.x + 102, y: PNT.y + 194, ease: "inOut" },   // 09 Handwriting 点铅笔工具
  { t: 26.0, x: PNT.x + 300, y: PNT.y + 325, ease: "inOut" },   // 画布起笔
  { t: 27.1, x: PNT.x + 883, y: PNT.y + 326, ease: "linear" },  // 精准抵达 Paint 涂鸦曲线右端点 (292+591, 224+102)
  // T2 一笔画抵达 Spreadsheet 左边框截断停止，随后自然飞进 B2 单元格解锁 10 Cell
  { t: 28.55, x: SHT.x,       y: 16,           ease: "linear" },
  { t: 29.5,  x: SHT.x + 585, y: SHT.y + 398,  ease: "inOut" },
  { t: 30.9, x: SHT.x + 585, y: SHT.y + 398, ease: "linear" },
  { t: 31.5, x: SHT.x + 744, y: SHT.y + 390, ease: "inOut" },   // 11 ColResize 贴到青色列线
  { t: 32.9, x: SHT.x + 818, y: SHT.y + 390, ease: "inOut" },   // 向右撑开 B 列
  { t: 33.5, x: SHT.x + 585, y: SHT.y + 460, ease: "inOut" },   // 12 RowResize 贴到 2/3 行线
  { t: 34.9, x: SHT.x + 585, y: SHT.y + 520, ease: "inOut" },   // 向下拉高第 2 行

  // 中场 · 长卷一瞥 (36–41s)
  { t: 36.2, x: 7500, y: -40, ease: "inOut" },
  { t: 38.0, x: 8180, y: -60, ease: "inOut" },
  { t: 40.6, x: RSZ.x + 360, y: RSZ.y + 42, ease: "inOut" },    // 骑金星滑向第四幕缩放窗标题栏

  // 第四幕 缩放窗 + 框选窗 (41–55s)
  { t: 41.5, x: RSZ.x + 340, y: RSZ.y + 45,  ease: "out" },     // 13 Move 抓标题栏摆正
  { t: 43.0, x: RSZ.x + 364, y: RSZ.y + 45,  ease: "inOut" },
  { t: 44.0, x: RSZ.x + 364, y: RSZ.y + 540, ease: "inOut" },   // 14 Vertical 拉下边
  { t: 44.7, x: RSZ.x + 364, y: RSZ.y + 620, ease: "out" },
  { t: 45.0, x: RSZ.x + 728, y: RSZ.y + 310, ease: "inOut" },   // 15 Horizontal 拉右边
  { t: 45.7, x: RSZ.x + 828, y: RSZ.y + 310, ease: "out" },
  { t: 46.0, x: RSZ.x + 828, y: RSZ.y + 620, ease: "inOut" },   // 16 Diagonal1 拉右下角（过半！）
  { t: 46.7, x: RSZ.x + 890, y: RSZ.y + 668, ease: "out" },
  { t: 47.0, x: RSZ.x - 10,  y: RSZ.y + 668, ease: "inOut" },   // 17 Diagonal2 拉左下角
  { t: 47.8, x: RSZ.x - 68,  y: RSZ.y + 704, ease: "out" },
  { t: 49.0, x: RSZ.x + 90,  y: RSZ.y + 165, ease: "inOut" },   // 18 Precision 框选左上角
  { t: 50.8, x: RSZ.x + 690, y: RSZ.y + 530, ease: "inOut" },   // 拉出框内选区
  // T3 虚线选区冲出窗口向右一路框住文件管理器！
  { t: 54.6, x: FLM.x + FLM.w + 10, y: FLM.y + FLM.h + 10, ease: "inOut" },

  // 第五幕 文件管理器 + 联系人卡 (55–68s)
  { t: 55.5, x: FLM.x + 382, y: FLM.y + 298, ease: "out" },     // 19 Alternate 悬停紫蓝文件夹
  { t: 56.8, x: FLM.x + 382, y: FLM.y + 298, ease: "linear" },
  { t: 57.5, x: FLM.x + 152, y: FLM.y + 298, ease: "inOut" },   // 20 Copy 拖起黄色文件夹 + Ctrl
  { t: 59.4, x: FLM.x + 258, y: FLM.y + 340, ease: "inOut" },
  { t: 60.5, x: FLM.x + 608, y: FLM.y + 298, ease: "inOut" },   // 21 Alias 拖到快捷方式展开传送门
  { t: 62.9, x: FLM.x + 608, y: FLM.y + 298, ease: "linear" },
  // T4 传送门高速穿越至联系人卡上方！
  { t: 64.0, x: CTC.x + 152, y: CTC.y + 188, ease: "inOut" },
  { t: 64.5, x: CTC.x + 152, y: CTC.y + 195, ease: "out" },     // 22 Person 悬停头像弹跳
  { t: 65.8, x: CTC.x + 152, y: CTC.y + 195, ease: "linear" },
  { t: 66.5, x: CTC.x + 286, y: CTC.y - 25,  ease: "inOut" },   // 23 Pin 接住掉落金色图钉
  { t: 67.0, x: CTC.x + 286, y: CTC.y + 68,  ease: "out" },     // 「笃」扎进卡片右上角

  // 第六幕 看图器 + 浏览器 + 四向极速漫游 (68–94s)
  { t: 68.5, x: VWR.x + 415, y: VWR.y + 295, ease: "inOut" },   // 24 Grab 悬停山水画偏右
  { t: 70.5, x: VWR.x + 415, y: VWR.y + 295, ease: "linear" },  // 25 Grabbing 起抓点（70.5-74.5由 evalGrabbingPhysics 精确接管）
  { t: 74.5, x: VWR.x + 68,  y: VWR.y + 530, ease: "inOut" },   // 26 ZoomIn 点放大加号
  { t: 75.8, x: VWR.x + 340, y: VWR.y + 240, ease: "inOut" },
  { t: 76.5, x: VWR.x + 144, y: VWR.y + 530, ease: "inOut" },   // 27 ZoomOut 点缩小减号
  { t: 77.4, x: VWR.x + 480, y: VWR.y + 280, ease: "inOut" },
  { t: 78.0, x: BRW.x + 412, y: BRW.y + 300, ease: "out" },     // 28 PanCenter 落进浏览器正中静止蓄力
  { t: 80.0, x: BRW.x + 412, y: BRW.y + 300, ease: "linear" },
  // 29 PanRight 3倍速右冲！
  { t: 82.4, x: 20180, y: 15,   ease: "inOut" },
  // 30 PanDown 纯垂直俯冲穿过下花边！
  { t: 85.4, x: 20180, y: 1920, ease: "inOut" },
  // 31 PanLeft 全片唯一一次逆向倒带掠过前面全部窗口！
  { t: 86.1, x: 18900, y: 0,    ease: "out" },
  { t: 88.4, x: 12050, y: 0,    ease: "linear" },
  // 32 PanUp 垂直冲破顶栏接白闪！
  { t: 91.2, x: 12050, y: -2150, ease: "in" },

  // 尾声 · 8x4 图鉴墙 + 技术卡片 + GET 终幕 (94–106s)
  { t: 91.3,  x: WORLD.finaleWall.x, y: -560, ease: "snap" },
  { t: 94.0,  x: WORLD.finaleWall.x, y: -40,  ease: "out" },
  { t: 102.4, x: WORLD.techCardsStart.x + 880, y: 80, ease: "linear" },
  { t: 103.2, x: WORLD.getDialog.x + 320, y: WORLD.getDialog.y + 260, ease: "inOut" },
  { t: 103.5, x: WORLD.getDialog.x + 320, y: WORLD.getDialog.y + 260, ease: "linear" },
  { t: 106.0, x: WORLD.getDialog.x + 320, y: WORLD.getDialog.y + 260, ease: "linear" },
];

/**
 * 2) 摄像机主轨道（停—滑—停呼吸节奏 + 0.2s 滞后跟随 + 特殊运镜：0.7x拉远 / 1.6x推进 / 四向狂飙 / PanLeft倒带）
 */
const CAM_X_TRACK: Keyframe[] = [
  { t: 0.0,  v: -150, ease: "linear" },
  { t: 2.0,  v: 0,    ease: "out" },
  { t: 4.0,  v: 14,   ease: "linear" },
  { t: 5.5,  v: DLG.x + 480, ease: "inOut" },      // 停稳在 Dialog
  { t: 17.0, v: DLG.x + 536, ease: "linear" },     // 交互微漂 ≤ 5px/s
  // T1 长滑：与光标精确同步滑到 Notepad，20.0–22.15s 左栏稳停，22.15–22.65s 提前移到右栏并稳停至 24.9s！
  { t: 19.8,  v: NPD.x + 480, ease: "inOut" },
  { t: 22.15, v: NPD.x + 490, ease: "linear" },
  { t: 22.65, v: NPD.x + 660, ease: "inOut" },      // 提前移稳对准右栏竖排，写字期间绝不晃动！
  { t: 24.90, v: NPD.x + 670, ease: "linear" },
  { t: 25.8, v: PNT.x + 390, ease: "inOut" },      // Notepad + Paint 半重叠同框
  { t: 27.1, v: PNT.x + 580, ease: "linear" },
  // T2 跟着青线滑入第三幕 Spreadsheet
  { t: 29.1, v: SHT.x + 536, ease: "inOut" },
  { t: 35.8, v: SHT.x + 575, ease: "linear" },
  // 中场 · 长卷一瞥（加速滑 + 拉远 0.68x）
  { t: 38.0, v: WORLD.interludeMid.x, ease: "inOut" },
  { t: 41.2, v: RSZ.x + 364, ease: "inOut" },      // 推回第四幕缩放窗
  { t: 45.0, v: RSZ.x + 375, ease: "linear" },
  { t: 46.2, v: RSZ.x + 430, ease: "inOut" },      // 第 2/3 拍向右微跟
  { t: 50.8, v: RSZ.x + 440, ease: "linear" },
  // T3 跟着虚线选区右边缘一路滑向文件管理器
  { t: 54.8, v: FLM.x + 380, ease: "inOut" },
  { t: 62.9, v: FLM.x + 415, ease: "linear" },
  // T4 传送门极速滑行至联系人卡
  { t: 64.2, v: CTC.x + 178, ease: "inOut" },
  { t: 67.8, v: CTC.x + 195, ease: "linear" },
  // 第六幕 看图器（70.5–71.75 抓画时镜头稳停，72.05–73.90 两次死抠方格纸由 evalGrabbingPhysics 叠加硬拽！）
  { t: 68.7, v: VWR.x + 324, ease: "inOut" },
  { t: 73.95, v: VWR.x + 324, ease: "linear" },
  // 26 ZoomIn 丝滑拉回对准山水画金色太阳
  { t: 74.9, v: VWR.x + 305, ease: "inOut" },
  { t: 76.4, v: VWR.x + 345, ease: "linear" },
  // 27 ZoomOut 拉远露出右侧浏览器
  { t: 77.2, v: VWR.x + 1060, ease: "inOut" },
  // 28 PanCenter 浏览器正中完全静止
  { t: 78.1, v: BRW.x + 412, ease: "out" },
  { t: 80.0, v: BRW.x + 412, ease: "linear" },
  // 29 PanRight 3倍速右飞
  { t: 82.5, v: 19200, ease: "inOut" },
  // 30 PanDown 保持 X 不变，纯垂直俯冲
  { t: 85.5, v: 19200, ease: "linear" },
  // 31 PanLeft 全片唯一一次逆向倒带掠过前面窗口（经过浏览器、看图器、联系人卡、文件管理器）！
  { t: 88.5, v: 11200, ease: "inOut" },
  // 32 PanUp 垂直拉升冲破天际
  { t: 91.2, v: 11200, ease: "linear" },
  // 白闪中无痕接力进入尾声图鉴墙（此时画面纯白，且仍在向下回落运动）
  { t: 91.3,  v: WORLD.finaleWall.x, ease: "snap" },
  { t: 98.1,  v: WORLD.finaleWall.x, ease: "linear" },
  // 平滑滑入技术要点卡片正中并稳停 3.3 秒（缓慢漂移仅 36px，观众从容看清每一条要点！）
  { t: 99.2,  v: WORLD.techCardsStart.x + 420, ease: "inOut" },
  { t: 102.5, v: WORLD.techCardsStart.x + 456, ease: "linear" },
  // 优雅滑至 GET 小窗，准时踩拍 103.5s 点击淡出
  { t: 103.4, v: WORLD.getDialog.x + 320, ease: "inOut" },
  { t: 106.0, v: WORLD.getDialog.x + 350, ease: "linear" },
];

const CAM_Y_TRACK: Keyframe[] = [
  { t: 0.0,  v: 0,    ease: "linear" },
  { t: 33.4, v: 0,    ease: "linear" },
  { t: 34.8, v: 24,   ease: "inOut" },  // RowResize 轻沉 24px
  { t: 36.2, v: 0,    ease: "inOut" },
  { t: 43.9, v: 0,    ease: "linear" },
  { t: 44.8, v: 36,   ease: "inOut" },  // 缩放窗拉下边轻沉
  { t: 47.8, v: 46,   ease: "inOut" },
  { t: 51.0, v: 0,    ease: "inOut" },
  { t: 66.5, v: 0,    ease: "linear" },
  { t: 67.1, v: 14,   ease: "out" },    // 图钉落下轻微下压
  { t: 68.0, v: 0,    ease: "inOut" },
  { t: 74.5, v: 0,    ease: "linear" },
  { t: 75.2, v: -45,  ease: "inOut" },  // ZoomIn 凑近金色太阳
  { t: 77.0, v: 0,    ease: "inOut" },
  { t: 82.5, v: 0,    ease: "linear" },
  // 30 PanDown 纯垂直俯冲穿过下花边！
  { t: 85.4, v: 1920, ease: "inOut" },
  // 31 PanLeft 迅速回到窗口主轨道倒带掠过
  { t: 86.2, v: 0,    ease: "out" },
  { t: 88.5, v: 0,    ease: "linear" },
  // 32 PanUp 垂直冲天冲破上花边！
  { t: 91.2, v: -2150, ease: "in" },
  // 白闪后停在上方纯净云端供 COMPLETE 32/32 独享舞台 (91.3–93.4s)，
  // 等金色成就弹窗完全消失后，93.5–95.2s 才优雅降落展露 8x4 图鉴墙，实现 0 遮挡！
  { t: 91.3, v: -1350, ease: "snap" },
  { t: 93.4, v: -1350, ease: "linear" },
  { t: 95.1, v: 0,     ease: "inOut" },
  { t: 106.0, v: 0,    ease: "linear" },
];

const ZOOM_TRACK: Keyframe[] = [
  { t: 0.0,  v: 1.0,  ease: "linear" },
  { t: 2.0,  v: 1.0,  ease: "linear" },
  { t: 3.4,  v: 1.12, ease: "inOut" },  // 撞星后轻微推近
  { t: 4.5,  v: 1.0,  ease: "inOut" },
  { t: 22.15, v: 1.0,  ease: "linear" },
  { t: 22.65, v: 1.15, ease: "inOut" },  // 提前推近 1.15x 稳停对准右栏 VerticalText
  { t: 24.90, v: 1.15, ease: "linear" },
  { t: 25.65, v: 1.0,  ease: "inOut" },
  { t: 36.0, v: 1.0,  ease: "linear" },
  { t: 37.8, v: 0.58, ease: "inOut" },  // 中场第一次拉远 0.58x 长卷一瞥（左排彩色窗口 + 右排灰色剪影同框！）
  { t: 38.6, v: 0.58, ease: "linear" },
  { t: 41.0, v: 1.0,  ease: "inOut" },
  { t: 60.4, v: 1.0,  ease: "linear" },
  { t: 61.4, v: 1.10, ease: "inOut" },  // Alias 传送门微推
  { t: 63.0, v: 1.0,  ease: "inOut" },
  { t: 74.4, v: 1.0,  ease: "linear" },
  { t: 75.5, v: 1.60, ease: "inOut" },  // ZoomIn 真正推进 1.6x！
  { t: 76.4, v: 1.60, ease: "linear" },
  { t: 77.3, v: 0.85, ease: "out" },    // ZoomOut 拉远 0.85x 露出浏览器
  { t: 78.1, v: 1.0,  ease: "inOut" },
  // 28 PanCenter 0.5s 静音吸气 0.96x 微缩蓄力！
  { t: 78.5, v: 0.96, ease: "inOut" },
  { t: 79.9, v: 1.03, ease: "in" },
  { t: 80.2, v: 1.0,  ease: "out" },
  { t: 91.2, v: 1.0,  ease: "linear" },
  // 尾声 8x4 全景图鉴墙
  { t: 91.3, v: 0.92, ease: "snap" },
  { t: 95.8, v: 0.95, ease: "out" },
  { t: 99.5, v: 1.0,  ease: "inOut" },
  { t: 106.0, v: 1.0, ease: "linear" },
];

/**
 * 3) 每个时刻对应的光标形态（精确对齐 32 解锁时间 + 过渡期复用 Normal/Link）
 */
const STATE_SEGMENTS: { t: number; state: string }[] = [
  { t: 0.0,  state: "Normal" },
  { t: 5.5,  state: "Normal" },       // 01
  { t: 7.5,  state: "Help" },         // 02
  { t: 9.5,  state: "Working" },      // 03
  { t: 11.5, state: "Busy" },         // 04
  { t: 13.5, state: "Unavailable" },  // 05
  { t: 15.5, state: "Link" },         // 06
  { t: 17.5, state: "Normal" },       // T1 滑行回 Normal（不计数）
  { t: 20.5, state: "Text" },         // 07
  { t: 22.5, state: "VerticalText" }, // 08
  { t: 25.5, state: "Handwriting" },  // 09
  { t: 29.5, state: "Cell" },         // 10
  { t: 31.5, state: "ColResize" },    // 11
  { t: 33.5, state: "RowResize" },    // 12
  { t: 35.8, state: "Normal" },       // 中场骑金星回 Normal（不计数）
  { t: 41.5, state: "Move" },         // 13
  { t: 44.0, state: "Vertical" },     // 14
  { t: 45.0, state: "Horizontal" },   // 15
  { t: 46.0, state: "Diagonal1" },    // 16
  { t: 47.0, state: "Diagonal2" },    // 17
  { t: 49.0, state: "Precision" },    // 18
  { t: 55.5, state: "Alternate" },    // 19
  { t: 57.5, state: "Copy" },         // 20
  { t: 60.5, state: "Alias" },        // 21
  { t: 64.5, state: "Person" },       // 22
  { t: 66.5, state: "Pin" },          // 23
  { t: 68.5, state: "Grab" },         // 24
  { t: 70.5, state: "Grabbing" },     // 25
  { t: 74.5, state: "ZoomIn" },       // 26
  { t: 76.5, state: "ZoomOut" },      // 27
  { t: 78.0, state: "PanCenter" },    // 28
  { t: 80.0, state: "PanRight" },     // 29
  { t: 82.5, state: "PanDown" },      // 30
  { t: 85.5, state: "PanLeft" },      // 31
  { t: 88.5, state: "PanUp" },        // 32
  { t: 91.5, state: "Normal" },       // 尾声回 Normal
  { t: 103.5, state: "Link" },        // 点击 GET 变 Link（不计数）
];

export function evaluateDirector(t: number): DirectorFrame {
  const cur = evalPointTrack(CURSOR_TRACK, t);
  // 0.2s 滞后光标位置（用于给摄像机施加轻柔的“光标拖着镜头走”跟随感）
  const curLag = evalPointTrack(CURSOR_TRACK, Math.max(0, t - 0.2));

  let camX = evalTrack(CAM_X_TRACK, t);
  let camY = evalTrack(CAM_Y_TRACK, t);
  const zoom = evalTrack(ZOOM_TRACK, t);

  // 25 Grabbing 两次死抠方格纸猛拽长卷：物理附加摄像机平移（72.05–73.95s 叠加，74.0–74.8s 丝滑归零交还 ZoomIn）
  const grabPhys = evalGrabbingPhysics(t);
  if (t >= 71.9 && t <= 74.9) {
    const releaseBack = t > 73.95 ? 1 - clamp01((t - 73.95) / 0.85) : 1;
    camX += grabPhys.camExtraX * releaseBack;
  }

  // 27.1–29.0s T2 像素一笔画跨幕段：摄像机紧跟像素笔尖丝滑向右平移！
  const brush = evalFullPixelBrush(t);
  if (t >= 26.8 && t <= 29.05) {
    const followW = clamp01((t - 26.8) / 0.35) * (1 - clamp01((t - 28.7) / 0.35));
    camX = lerp(camX, brush.tipWorld.x - 60, followW * 0.72);
  }

  // 常规交互期叠加 6% 弹性滞后微跟（避开 T1 固定热点、Notepad/Paint 精确书写、中场、Grabbing、PanCenter 静止、狂飙与图鉴墙）
  const allowFollow =
    (t > 5.5 && t < 16.8) ||
    (t > 29.5 && t < 35.5) ||
    (t > 41.5 && t < 50.5) ||
    (t > 55.5 && t < 62.5) ||
    (t > 64.5 && t < 67.8);
  if (allowFollow) {
    camX += (curLag.x - camX) * 0.08;
    camY += (curLag.y - camY) * 0.06;
  }

  // 第一幕 13.5–14.2s 点击关闭×被拒绝时镜头随窗口左右轻抖 2 次
  if (t >= 13.5 && t <= 14.3) {
    const p = (t - 13.5) / 0.8;
    camX += Math.sin(p * Math.PI * 4) * (1 - p) * 18;
  }

  // PanCenter 蓄力憋气微抖 (78.5–80.0s)
  if (t >= 78.5 && t < 80.0) {
    const p = (t - 78.5) / 1.5;
    camX += Math.sin(t * 95) * p * 5;
    camY += Math.cos(t * 82) * p * 4;
  }

  // 查当前光标形态
  let cursorState = "Normal";
  for (const s of STATE_SEGMENTS) {
    if (t >= s.t) cursorState = s.state;
  }

  // 第六幕四向极速狂飙（80.0–91.2s）：将猫娘锁定在屏幕冲刺黄金焦点上，绝不超前出画！
  let finalCurX = cur.x;
  let finalCurY = cur.y;
  if (t >= 80.0 && t < 82.5) {
    // PanRight: 屏幕中偏右冲刺
    const blend = clamp01((t - 80.0) / 0.25);
    finalCurX = lerp(cur.x, camX + 60, blend);
    finalCurY = lerp(cur.y, camY - 10, blend);
  } else if (t >= 82.5 && t < 85.5) {
    // PanDown: 屏幕中偏下俯冲
    const blend = clamp01((t - 82.5) / 0.25);
    finalCurX = lerp(camX + 60, camX - 20, blend);
    finalCurY = lerp(camY - 10, camY + 45, blend);
  } else if (t >= 85.5 && t < 88.5) {
    // PanLeft: 屏幕中偏左逆向倒带冲刺（清晰看到右边窗口倒带飞逝！）
    const blend = clamp01((t - 85.5) / 0.25);
    finalCurX = lerp(camX - 20, camX - 110, blend);
    finalCurY = lerp(camY + 45, camY - 10, blend);
  } else if (t >= 88.5 && t < 91.3) {
    // PanUp: 屏幕中央偏上垂直冲天
    const blend = clamp01((t - 88.5) / 0.25);
    finalCurX = lerp(camX - 110, camX - 20, blend);
    finalCurY = lerp(camY - 10, camY - 80, blend);
  }

  // Notepad 左栏逐行打字 (20.55–22.15s)：光标精确踩在字尾并逐行回车！
  const npdH = evalNotepadHorizontal(t);
  if (npdH.active) {
    finalCurX = npdH.cursorWorld.x;
    finalCurY = npdH.cursorWorld.y;
  }

  // Notepad 右栏竖排逐列写字 (22.55–24.75s)：光标精确踩在每列下端！
  const npdV = evalNotepadVertical(t);
  if (npdV.active) {
    finalCurX = npdV.cursorWorld.x;
    finalCurY = npdV.cursorWorld.y;
  }

  // Paint 画布涂鸦 + T2 一笔画跨幕 + Spreadsheet 列宽线垂直刷满 (26.0–29.0s)：
  // 铅笔尖 (32, 32) 全程 0.00px 严丝合缝死咬在当前最新画出来的像素块上！
  if (brush.active) {
    finalCurX = brush.tipWorld.x;
    finalCurY = brush.tipWorld.y;
  }

  // 第六幕 25 Grabbing 真抓山水画 + 死抠方格纸拖动长卷 (70.5–74.5s)
  if (grabPhys.cursorOverride) {
    finalCurX = grabPhys.cursorOverride.x;
    finalCurY = grabPhys.cursorOverride.y;
  }

  // 暗角 vignette（仅 11.4–15.3s Busy/Unavailable 期间压暗四角）
  let vignetteOpacity = 0;
  if (t >= 11.3 && t <= 15.6) {
    const fin = clamp01((t - 11.3) / 0.4);
    const fout = 1 - clamp01((t - 15.1) / 0.45);
    vignetteOpacity = fin * fout * 0.65;
  }

  // 白闪（全片唯一：PanUp 冲破顶栏 90.8–92.1s）
  let whiteFlashOpacity = 0;
  if (t >= 90.75 && t <= 92.25) {
    if (t < 91.15) {
      whiteFlashOpacity = clamp01((t - 90.75) / 0.35);
    } else if (t < 91.45) {
      whiteFlashOpacity = 1;
    } else {
      whiteFlashOpacity = 1 - clamp01((t - 91.45) / 0.8);
    }
  }

  // 开场淡入 (0–1.4s) & 片尾淡出 (104.2–106.0s) —— 全片唯二淡入淡出
  let fadeOpacity = 0;
  if (t < 1.35) {
    fadeOpacity = 1 - clamp01(t / 1.35);
  } else if (t > 104.0) {
    fadeOpacity = clamp01((t - 104.0) / 1.8);
  }

  // 速度线模式（T4 传送门 & 第六幕四向狂飙）
  let speedLineMode: DirectorFrame["speedLineMode"] = "none";
  let speedLineIntensity = 0;
  if (t >= 63.0 && t <= 64.2) {
    speedLineMode = "portal";
    speedLineIntensity = Math.sin(clamp01((t - 63.0) / 1.2) * Math.PI);
  } else if (t >= 80.0 && t < 82.5) {
    speedLineMode = "right";
    speedLineIntensity = Math.sin(clamp01((t - 80.0) / 2.5) * Math.PI) * 0.9 + 0.1;
  } else if (t >= 82.5 && t < 85.5) {
    speedLineMode = "down";
    speedLineIntensity = Math.sin(clamp01((t - 82.5) / 3.0) * Math.PI) * 0.9 + 0.1;
  } else if (t >= 85.5 && t < 88.5) {
    speedLineMode = "left";
    speedLineIntensity = Math.sin(clamp01((t - 85.5) / 3.0) * Math.PI) * 0.9 + 0.1;
  } else if (t >= 88.5 && t < 91.3) {
    speedLineMode = "up";
    speedLineIntensity = Math.min(1, (t - 88.5) / 0.6);
  }

  // PanDown 俯冲时下花边顺物理方向向上飞出屏顶（冲穿下边界），绝不倒滑回来！
  // 85.5s 切入 PanLeft 水平轨道后，再从屏幕最底端外 (+72px) 优雅浮回底边 (0px)
  let bottomBorderOffsetY = 0;
  if (t >= 83.0 && t < 84.4) {
    const p = clamp01((t - 83.0) / 1.15);
    bottomBorderOffsetY = -p * p * 1200; // 向上加速飞掠出顶边消失
  } else if (t >= 84.4 && t < 85.5) {
    bottomBorderOffsetY = 120; // 已飞出不可见，待机在屏底外
  } else if (t >= 85.5 && t <= 86.1) {
    bottomBorderOffsetY = lerp(72, 0, clamp01((t - 85.5) / 0.55)); // 柔和从底边浮回
  }

  // PanUp 冲天时：镜头向上加速飞，顶部花边顺物理方向向下掠过（冲破顶部天际！）接 91.0s 白闪
  let topBorderOffsetY = 0;
  if (t >= 89.6 && t < 91.2) {
    const p = clamp01((t - 89.6) / 1.2);
    topBorderOffsetY = p * p * 1200; // 向下飞掠消失，随后白闪后 91.2s 金色流光稳挂顶部
  }

  // T4 传送门瞬间短暂隐身（63.15–63.85s），尾声全景图鉴墙与要点停顿期间（91.3–102.5s）隐藏主光标免遮文字
  const inPortalWarp = t >= 63.18 && t <= 63.85;
  const inWallOverview = t >= 91.3 && t <= 102.55;
  const cursorVisible = !inPortalWarp && !inWallOverview;

  // 尾声图鉴墙展开期间，底部计数器和章节点完全淡出（只留顶部金色流光花边），零遮挡！
  const hudOpacity = t > 93.8 ? 1 - clamp01((t - 93.8) / 0.8) : 1;

  return {
    t,
    camX,
    camY,
    zoom,
    curX: finalCurX,
    curY: finalCurY,
    cursorState,
    cursorVisible,
    cursorOpacity: 1,
    useIntroArrow: t < 2.0,
    rideGoldStar: t >= 37.8 && t <= 40.8,
    vignetteOpacity,
    whiteFlashOpacity,
    fadeOpacity,
    speedLineMode,
    speedLineIntensity,
    topBorderOffsetY,
    bottomBorderOffsetY,
    hudOpacity,
    rewindIndicator: t >= 85.5 && t < 88.5,
  };
}
