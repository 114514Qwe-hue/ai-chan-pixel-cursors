// Auto-generated from public/sprites union bounding boxes
export interface SoloCursorItem {
  order: number;
  state: string;
  cn: string;
  group: "standard" | "extra";
  accent: string;
  role: string;
  fps: 12 | 15;
  bbox: [number, number, number, number];
  cx: number;
  cy: number;
  w: number;
  h: number;
}

export const SOLO_CONFIG = {
  fps: 60,
  width: 1920,
  height: 1080,
  introSec: 6.0,
  perCursorSec: 3.0,
  outroSec: 4.0,
  totalSec: 106.0,
  totalFrames: 6360,
  cursorAnimFps: 12,
} as const;

export const SOLO_CURSORS: SoloCursorItem[] = [
  {
    "order": 1,
    "state": "Normal",
    "cn": "正常选择",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "ARROW",
    "fps": 12,
    "bbox": [
      32,
      32,
      128,
      128
    ],
    "cx": 80.0,
    "cy": 80.0,
    "w": 96,
    "h": 96
  },
  {
    "order": 2,
    "state": "Help",
    "cn": "帮助选择",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "HELP",
    "fps": 12,
    "bbox": [
      32,
      32,
      128,
      128
    ],
    "cx": 80.0,
    "cy": 80.0,
    "w": 96,
    "h": 96
  },
  {
    "order": 3,
    "state": "Working",
    "cn": "后台运行",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "APPSTARTING",
    "fps": 12,
    "bbox": [
      32,
      32,
      128,
      128
    ],
    "cx": 80.0,
    "cy": 80.0,
    "w": 96,
    "h": 96
  },
  {
    "order": 4,
    "state": "Busy",
    "cn": "忙碌",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "WAIT",
    "fps": 12,
    "bbox": [
      18,
      18,
      128,
      128
    ],
    "cx": 73.0,
    "cy": 73.0,
    "w": 110,
    "h": 110
  },
  {
    "order": 5,
    "state": "Precision",
    "cn": "精确选择",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "CROSSHAIR",
    "fps": 12,
    "bbox": [
      18,
      18,
      128,
      128
    ],
    "cx": 73.0,
    "cy": 73.0,
    "w": 110,
    "h": 110
  },
  {
    "order": 6,
    "state": "Text",
    "cn": "文本选择",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "IBEAM",
    "fps": 12,
    "bbox": [
      26,
      18,
      128,
      128
    ],
    "cx": 77.0,
    "cy": 73.0,
    "w": 102,
    "h": 110
  },
  {
    "order": 7,
    "state": "Handwriting",
    "cn": "手写",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "NWPEN",
    "fps": 12,
    "bbox": [
      31,
      31,
      128,
      128
    ],
    "cx": 79.5,
    "cy": 79.5,
    "w": 97,
    "h": 97
  },
  {
    "order": 8,
    "state": "Unavailable",
    "cn": "不可用",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "NO",
    "fps": 12,
    "bbox": [
      18,
      18,
      128,
      128
    ],
    "cx": 73.0,
    "cy": 73.0,
    "w": 110,
    "h": 110
  },
  {
    "order": 9,
    "state": "Vertical",
    "cn": "垂直调整大小",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "SIZENS",
    "fps": 12,
    "bbox": [
      26,
      16,
      128,
      128
    ],
    "cx": 77.0,
    "cy": 72.0,
    "w": 102,
    "h": 112
  },
  {
    "order": 10,
    "state": "Horizontal",
    "cn": "水平调整大小",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "SIZEWE",
    "fps": 12,
    "bbox": [
      16,
      26,
      128,
      128
    ],
    "cx": 72.0,
    "cy": 77.0,
    "w": 112,
    "h": 102
  },
  {
    "order": 11,
    "state": "Diagonal1",
    "cn": "沿对角线\n调整大小 ↖↘",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "SIZENWSE",
    "fps": 12,
    "bbox": [
      19,
      19,
      128,
      128
    ],
    "cx": 73.5,
    "cy": 73.5,
    "w": 109,
    "h": 109
  },
  {
    "order": 12,
    "state": "Diagonal2",
    "cn": "沿对角线\n调整大小 ↗↙",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "SIZENESW",
    "fps": 12,
    "bbox": [
      19,
      19,
      128,
      128
    ],
    "cx": 73.5,
    "cy": 73.5,
    "w": 109,
    "h": 109
  },
  {
    "order": 13,
    "state": "Move",
    "cn": "移动",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "SIZEALL",
    "fps": 12,
    "bbox": [
      16,
      16,
      128,
      128
    ],
    "cx": 72.0,
    "cy": 72.0,
    "w": 112,
    "h": 112
  },
  {
    "order": 14,
    "state": "Alternate",
    "cn": "候选",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "UPARROW",
    "fps": 12,
    "bbox": [
      22,
      31,
      128,
      128
    ],
    "cx": 75.0,
    "cy": 79.5,
    "w": 106,
    "h": 97
  },
  {
    "order": 15,
    "state": "Link",
    "cn": "链接选择",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "HAND",
    "fps": 12,
    "bbox": [
      24,
      32,
      128,
      128
    ],
    "cx": 76.0,
    "cy": 80.0,
    "w": 104,
    "h": 96
  },
  {
    "order": 16,
    "state": "Person",
    "cn": "个人选择",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "PERSON",
    "fps": 12,
    "bbox": [
      32,
      32,
      128,
      128
    ],
    "cx": 80.0,
    "cy": 80.0,
    "w": 96,
    "h": 96
  },
  {
    "order": 17,
    "state": "Pin",
    "cn": "位置选择",
    "group": "standard",
    "accent": "#5C5CC6",
    "role": "PIN",
    "fps": 12,
    "bbox": [
      24,
      5,
      128,
      128
    ],
    "cx": 76.0,
    "cy": 66.5,
    "w": 104,
    "h": 123
  },
  {
    "order": 18,
    "state": "PanCenter",
    "cn": "中键平移",
    "group": "extra",
    "accent": "#B45CE6",
    "role": "EXTRA · PAN",
    "fps": 12,
    "bbox": [
      23,
      19,
      128,
      128
    ],
    "cx": 75.5,
    "cy": 73.5,
    "w": 105,
    "h": 109
  },
  {
    "order": 19,
    "state": "PanUp",
    "cn": "向上滚动",
    "group": "extra",
    "accent": "#B45CE6",
    "role": "EXTRA · PAN",
    "fps": 15,
    "bbox": [
      26,
      15,
      126,
      126
    ],
    "cx": 76.0,
    "cy": 70.5,
    "w": 100,
    "h": 111
  },
  {
    "order": 20,
    "state": "PanDown",
    "cn": "向下滚动",
    "group": "extra",
    "accent": "#B45CE6",
    "role": "EXTRA · PAN",
    "fps": 15,
    "bbox": [
      26,
      29,
      124,
      124
    ],
    "cx": 75.0,
    "cy": 76.5,
    "w": 98,
    "h": 95
  },
  {
    "order": 21,
    "state": "PanLeft",
    "cn": "向左滚动",
    "group": "extra",
    "accent": "#B45CE6",
    "role": "EXTRA · PAN",
    "fps": 15,
    "bbox": [
      9,
      21,
      128,
      124
    ],
    "cx": 68.5,
    "cy": 72.5,
    "w": 119,
    "h": 103
  },
  {
    "order": 22,
    "state": "PanRight",
    "cn": "向右滚动",
    "group": "extra",
    "accent": "#B45CE6",
    "role": "EXTRA · PAN",
    "fps": 15,
    "bbox": [
      25,
      21,
      124,
      124
    ],
    "cx": 74.5,
    "cy": 72.5,
    "w": 99,
    "h": 103
  },
  {
    "order": 23,
    "state": "Grab",
    "cn": "抓手",
    "group": "extra",
    "accent": "#E0569C",
    "role": "EXTRA · ACTION",
    "fps": 12,
    "bbox": [
      17,
      16,
      128,
      128
    ],
    "cx": 72.5,
    "cy": 72.0,
    "w": 111,
    "h": 112
  },
  {
    "order": 24,
    "state": "Grabbing",
    "cn": "抓取拖动",
    "group": "extra",
    "accent": "#E0569C",
    "role": "EXTRA · ACTION",
    "fps": 12,
    "bbox": [
      18,
      21,
      128,
      128
    ],
    "cx": 73.0,
    "cy": 74.5,
    "w": 110,
    "h": 107
  },
  {
    "order": 25,
    "state": "ZoomIn",
    "cn": "放大",
    "group": "extra",
    "accent": "#4088EE",
    "role": "EXTRA · VIEW",
    "fps": 12,
    "bbox": [
      21,
      21,
      128,
      128
    ],
    "cx": 74.5,
    "cy": 74.5,
    "w": 107,
    "h": 107
  },
  {
    "order": 26,
    "state": "ZoomOut",
    "cn": "缩小",
    "group": "extra",
    "accent": "#4088EE",
    "role": "EXTRA · VIEW",
    "fps": 12,
    "bbox": [
      21,
      21,
      124,
      128
    ],
    "cx": 72.5,
    "cy": 74.5,
    "w": 103,
    "h": 107
  },
  {
    "order": 27,
    "state": "Copy",
    "cn": "复制",
    "group": "extra",
    "accent": "#E0569C",
    "role": "EXTRA · ACTION",
    "fps": 12,
    "bbox": [
      30,
      30,
      128,
      128
    ],
    "cx": 79.0,
    "cy": 79.0,
    "w": 98,
    "h": 98
  },
  {
    "order": 28,
    "state": "Alias",
    "cn": "快捷方式",
    "group": "extra",
    "accent": "#E0569C",
    "role": "EXTRA · ACTION",
    "fps": 12,
    "bbox": [
      30,
      30,
      126,
      126
    ],
    "cx": 78.0,
    "cy": 78.0,
    "w": 96,
    "h": 96
  },
  {
    "order": 29,
    "state": "ColResize",
    "cn": "调整列宽",
    "group": "extra",
    "accent": "#4088EE",
    "role": "EXTRA · TABLE",
    "fps": 12,
    "bbox": [
      15,
      19,
      124,
      128
    ],
    "cx": 69.5,
    "cy": 73.5,
    "w": 109,
    "h": 109
  },
  {
    "order": 30,
    "state": "RowResize",
    "cn": "调整行高",
    "group": "extra",
    "accent": "#4088EE",
    "role": "EXTRA · TABLE",
    "fps": 12,
    "bbox": [
      19,
      15,
      126,
      128
    ],
    "cx": 72.5,
    "cy": 71.5,
    "w": 107,
    "h": 113
  },
  {
    "order": 31,
    "state": "Cell",
    "cn": "表格选格",
    "group": "extra",
    "accent": "#4088EE",
    "role": "EXTRA · TABLE",
    "fps": 12,
    "bbox": [
      19,
      19,
      128,
      128
    ],
    "cx": 73.5,
    "cy": 73.5,
    "w": 109,
    "h": 109
  },
  {
    "order": 32,
    "state": "VerticalText",
    "cn": "竖排文本",
    "group": "extra",
    "accent": "#B45CE6",
    "role": "EXTRA · TEXT",
    "fps": 12,
    "bbox": [
      17,
      23,
      126,
      128
    ],
    "cx": 71.5,
    "cy": 75.5,
    "w": 109,
    "h": 105
  }
];
