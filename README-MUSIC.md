# 有猫管着 · CatOnWatch — 音乐联动技术说明（Windows & macOS）

本应用原名 `desktop-pet-music`，现已更名为 **有猫管着 · CatOnWatch**。为兼容旧版用户数据，底层存档目录保持不变（Windows `%APPDATA%\desktop-pet-music`，macOS `~/Library/Application Support/desktop-pet-music`），升级后自动保留原有设置与成长记录。

## macOS 音乐联动说明
- 原生支持 **Apple Music (`Music.app`)** 与 **Spotify** 播放状态检测，通过 macOS `osascript` 只读查询已运行播放器的 `player state`（绝不自动启动未打开的播放器、不使用麦克风、不采集录音）。
- 首次联动时会弹出一次 macOS 标准自动化授权提示，点击允许即可随音乐摇摆并驱动音符与律动条。
- 应用常驻顶部菜单栏（隐藏 Dock 图标），并开启全屏桌面悬浮（`visibleOnFullScreen`）以兼容多桌面空间。

## Windows 使用说明

1. 双击 `dist\CatOnWatch.exe` 启动应用。
2. 在「陪伴模式」下，打开 Windows 端 **网易云音乐** 或 **Apple Music / iTunes** 播放音乐（首次启动请等猫咪的欢迎动画结束）。
3. 设置中的「跟随音乐舞动」默认开启，可自由调节舞动幅度；不同性格的小猫拥有不同的律动风格与幅度。
4. 推荐在网易云设置中开启 **「SMTC（系统媒体传输控制）」**（Apple Music Windows 客户端原生支持 SMTC）。启用后暂停/继续、双播放器自动切换更精准；未开启时，程序会通过进程声音自动判断，持续静音约 1.1 秒后停止舞动。

猫咪会根据音量平滑摇摆，并对低频鼓点/声音突变做出轻跳反应。暂停或关闭播放器后自动恢复日常行为。拖动、点击互动、健康提醒、安静陪伴、托盘暂停、极简提醒模式和系统休眠均优先于舞动。

设置中的「声音感应联动」表示当前通过进程音频能量判断；「播放状态联动」表示 SMTC 已连接。本版本不读取歌词、不模拟嘴型，也不声称精确 BPM 或逐拍对齐。

## 音频采集与隐私安全

- **进程级隔离**：仅使用 Windows 进程级 WASAPI Loopback 分析 `cloudmusic.exe`、`AppleMusic.exe`、`iTunes.exe` 及其子进程；浏览器、聊天软件和其他播放器的声音不会误触发舞动。
- **双播放器自动切换**：当 SMTC 检测到网易云或 Apple Music 正在播放时，自动将音频监听目标切换到当前活跃播放器。
- **零隐私采集**：不使用麦克风，不保存或上传任何音频数据。原始 PCM 仅在本地原生辅助进程内存中实时计算，传给主程序的只有音量（RMS）与低频强度数值。
- **系统要求**：进程级音频联动要求 Windows Build 20348 或以上（建议 Windows 11），x64。
- **降级兼容**：旧版系统或音频分析不可用时，若 SMTC 可用仍保留播放时轻摇的基础表现，绝不退化为监听全系统声音。
- **自动恢复**：辅助进程异常时自动重连；关闭音乐联动、退出程序或系统休眠时立即停止采集，唤醒后自动恢复连接。

## 开发与构建

```powershell
npm start
npm test
npm run test:ui
node tests/native-audio.cjs
npm run build:portable
```

- `tests/native-audio.cjs` 会播放约 3 秒低音测试信号，用于验证真实音频捕获、间隔静音和进程隔离（不保存任何采集声音）。
- `build-native.cjs` 直接调用 Windows 自带的 .NET Framework C# 编译器，无需安装 .NET SDK。构建输出为 `dist\CatOnWatch.exe`，原生辅助程序和媒体状态脚本打包在 `resources/native` 中。

## 核心实现入口

- `native/AudioBridge.cs`：Windows 进程级 WASAPI 音频捕获（支持 `cloudmusic.exe` / `AppleMusic.exe` / `iTunes.exe`）、RMS 与低频瞬态计算。
- `native/media-session.ps1`：只读查询网易云与 Apple Music 的 Windows GSMTC 播放状态。
- `music-bridge.js`：子进程管理、播放器优先级切换、自动重试、静音滞后与状态合并。
- `src/js/pet-music.js`：动作优先级、音量平滑、节拍轻跳与 UI 音符/律动条渲染。
- `tests/music.test.js`：网易云 & Apple Music 状态合并、播放器识别与节拍检测回归测试。
- `tests/electron-smoke.cjs`：Electron 界面与动作优先级冒烟测试。

Windows 接口参考：[Application loopback 官方示例](https://learn.microsoft.com/en-us/samples/microsoft/windows-classic-samples/applicationloopbackaudio-sample/) · [GSMTC 官方文档](https://learn.microsoft.com/en-us/uwp/api/windows.media.control.globalsystemmediatransportcontrolssession)。全部接口通过独立 C# 辅助进程接入，不注入或修改任何第三方音乐软件。

---

## English Technical Notes (Windows & macOS)

### How Music Reactivity Works
- **Windows (`win32`)**:
  - Uses a lightweight standalone C# helper (`native/AudioBridge.cs`) calling **Windows WASAPI Process Loopback** to measure volume (RMS) and low-frequency energy exclusively from `cloudmusic.exe`, `AppleMusic.exe`, and `iTunes.exe` (Windows Build 20348+ / Windows 11 x64).
  - Pairs with read-only Windows **GSMTC** (`native/media-session.ps1`) to detect Play/Pause accurately and auto-switch when you move between Apple Music and NetEase Cloud Music.
  - **Privacy**: No microphone access, no audio recording or upload, no DLL injection into any music client. Raw PCM never leaves the helper's local memory.
- **macOS (`darwin`)**:
  - Uses read-only AppleScript via `osascript` to check `player state` of running **Apple Music (`Music.app`)** and **Spotify** instances—never launches closed apps, never accesses the microphone.
  - Runs cleanly as a menu-bar companion (`LSUIElement`, hidden Dock icon) with full-screen Spaces support (`visibleOnFullScreen: true`).

### Local Build & Test Commands
```bash
npm start               # Launch in development mode
npm test                # Run 51 cross-platform Node unit tests
npm run test:ui         # Run Electron UI smoke tests
npm run build:portable  # Windows: compile AudioBridge.exe & package portable EXE
npm run build:mac       # macOS: package arm64 (Apple Silicon) + x64 (Intel) DMGs
```
