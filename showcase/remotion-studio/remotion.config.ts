import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setConcurrency(4);

// 复用本机已安装的 Microsoft Edge (Chromium 内核)，无需重复下载大体积浏览器
const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
Config.setBrowserExecutable(EDGE_PATH);
