## 🐾 有猫管着 · CatOnWatch v0.6.0 — Windows & macOS

> **English** · [中文说明](#中文说明)

### Windows 下载与首次运行

<!-- WINDOWS_DOWNLOAD_LINK -->

这是未签名的便携版，下载后双击即可运行（推荐 Windows 11）。如果首次打开时出现「Windows 已保护你的电脑」，请先确认文件来自本发布页，再依次点击 **更多信息 → 仍要运行**。

Unsigned portable EXE. Double-click to run (Windows 11 recommended). If SmartScreen shows “Windows protected your PC” on first launch, verify that you downloaded the file from this release, then select **More info → Run anyway**.

Formerly **Desktop Pet Music** — now officially renamed **CatOnWatch (有猫管着)**. A real-cat desktop companion built via **Vibe Coding** that grooves to your music and gently watches over your desk-work breaks.

### ✨ What's New in v0.6.0
- **🏷️ Official Rebrand: CatOnWatch (`有猫管着`)**
  - Updated app name, window titles, system tray tooltips & menus (ZH / EN / JA / ES), NSIS shortcut, macOS DMG title, and release artifacts (`CatOnWatch.exe`, `CatOnWatch-mac-arm64.dmg`, `CatOnWatch-mac-x64.dmg`).
  - Existing user data directory (`desktop-pet-music`) and `localStorage` keys are preserved so your preferences, streak, and bond level carry over seamlessly.
- **🛠️ Windows Input, Tray & Build Fixes**
  - Improved Windows cursor hit-testing accuracy across multi-monitor and scaled (DPI) displays using DIP coordinates, properly clearing hover state when the cursor leaves the window.
  - Refined Windows tray icon loading to prefer the bundled multi-size `tray.ico` with automatic PNG fallback (`tray-icon.png`), plus explicit window icon resolution.
  - Added optional local NTFS staging support (`scripts/publish-portable.cjs` + `build/portable-staging.local`) so Windows portable builds avoid inherited integrity-label issues that can prevent tray registration.
- **🎵 Live Music Reactivity (Windows & macOS)**
  - **Windows**: Native WASAPI process-level loopback + Windows SMTC for **Apple Music / iTunes** & **NetEase Cloud Music**. Auto-switches to whichever player is active.
  - **macOS**: Native menu-bar companion with full-screen Spaces support, syncing playback with **Apple Music** & **Spotify**.
  - **Privacy-first**: Zero microphone access, zero audio recording, zero client injection.
- **🐾 4 Personalities × 4 Languages & Gentle Health Reminders**
  - Switch anytime between *Clingy*, *Tsundere*, *Hype Cat*, and *Drama Cat* in **English, Simplified Chinese, Japanese, and Spanish**.
  - Separate water & movement timers, *Companion* vs. *Minimal Reminder* modes, 1-hour *Quiet Mode*, multi-monitor support, and 75%–175% scaling.

### 🚀 macOS Download & Quick Start

| Platform | File | Notes |
| :--- | :--- | :--- |
| **macOS (Apple Silicon · M1/M2/M3/M4)** | `CatOnWatch-mac-arm64.dmg` | Drag to Applications; runs cleanly in the top menu bar |
| **macOS (Intel)** | `CatOnWatch-mac-x64.dmg` | Drag to Applications; runs cleanly in the top menu bar |

> **First-launch note (unsigned open-source build):**
> - **macOS**: If Gatekeeper blocks first launch, run `xattr -cr "/Applications/CatOnWatch.app"` once in Terminal, then open normally. Allow Automation permission when prompted so your cat can sense Apple Music / Spotify playback.

---

## 中文说明

> 原 **Desktop Pet Music · 桌面律动小猫** 正式更名为 **「有猫管着 · CatOnWatch」**！一只听得懂你歌单、顺便管你喝水和起身的真实桌面小猫。

[Windows 下载与首次运行](#windows-下载与首次运行)

### ✨ v0.6.0 核心更新
- **🏷️ 全新中英文品牌名：「有猫管着 · CatOnWatch」**
  - 统一更新应用名、窗口标题、四语系统托盘/菜单栏（简中 / EN / 日本語 / Español）、快捷方式、安装包及下载文件名（`CatOnWatch.exe`、`CatOnWatch-mac-arm64.dmg`、`CatOnWatch-mac-x64.dmg`）。
  - 完整保留原有本地存档目录（`desktop-pet-music`）与 `localStorage` 键名，老用户升级后设置、亲密天数与成长数据无缝保留。
- **🛠️ Windows 交互、托盘与构建稳定性修复**
  - 修复 Windows 多显示器及 DPI 缩放环境下的光标命中与穿透判断，移出窗口时准确清除悬停状态。
  - 优化 Windows 托盘图标加载逻辑：优先读取内置多尺寸 `tray.ico`，并在异常时自动回退至 `tray-icon.png`；同时补充窗口图标安全解析。
  - 新增可选的本机 NTFS 暂存发布流程（`scripts/publish-portable.cjs` + `build/portable-staging.local`），避免 Windows 构建目录继承的完整性标签影响托盘图标注册。
- **🎵 跨平台音乐实时律动（Windows & macOS）**
  - **Windows**：原生进程级 WASAPI 音频捕获 + SMTC 播放状态自动切换，支持 **网易云音乐** 与 **Apple Music / iTunes**。
  - **macOS**：常驻顶部菜单栏（隐藏 Dock 图标）、支持全屏桌面悬浮，原生联动 **Apple Music** 与 **Spotify**。
  - **零隐私打扰**：全平台不调用麦克风、不录音、不上传数据、不注入播放器客户端。
- **🐾 4 种性格 × 4 种语言 · 温柔健康提醒**
  - 粘人精 / 傲娇毒舌 / 元气夸夸 / 戏精，支持中 / 英 / 日 / 西四语随时切换；喝水与久坐独立提醒、一小时安静陪伴模式、多显示器适配与 75%～175% 自由缩放。

### 🚀 macOS 下载即用
- **macOS（M 系列芯片）**：下载 `CatOnWatch-mac-arm64.dmg`，拖入「应用程序」打开。
- **macOS（Intel 芯片）**：下载 `CatOnWatch-mac-x64.dmg`，拖入「应用程序」打开。

> **首次打开提示（开源未签名应用）：**
> - **macOS**：如提示无法验证开发者或已损坏，在终端运行一次 `xattr -cr "/Applications/CatOnWatch.app"` 即可正常打开；首次联动 Apple Music / Spotify 时允许自动化权限即可。
