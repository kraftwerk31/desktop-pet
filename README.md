<div align="center">

<img src="src/assets/icons/app-icon.png" alt="CatOnWatch Icon" width="108" height="108" />

# 有猫管着 · CatOnWatch

**一只会跟着网易云音乐 & Apple Music 摇摆、顺便管你喝水和起身的真实桌面小猫**

*A real-cat desktop companion for Windows & macOS that grooves to your NetEase Cloud Music, Apple Music & Spotify, and gently watches over your hydration and stretch breaks.*

[![Download Windows & macOS](https://img.shields.io/badge/Download-Windows%20%26%20macOS%20v0.6.0-D4A574?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/kraftwerk31/desktop-pet/releases/latest)
[![Music Support](https://img.shields.io/badge/Music-网易云音乐%20%7C%20Apple%20Music%20%7C%20Spotify-E5989B?style=for-the-badge)](README-MUSIC.md)
[![Languages](https://img.shields.io/badge/i18n-中文%20%7C%20EN%20%7C%20日本語%20%7C%20ES-4A3F35?style=for-the-badge)](#四语支持与性格系统)
[![License: MIT](https://img.shields.io/badge/License-MIT-8B7E72?style=for-the-badge)](LICENSE)

[中文介绍](#为什么做这只小猫) · [快速下载使用](#一分钟上手免安装) · [音乐联动原理](README-MUSIC.md) · [English Overview](#english-overview)

</div>

---

## 为什么做这只小猫

因为工作性质需要长期面对电脑，经常一坐就是三四个小时——水杯就在手边却一口没喝，肩膀僵硬到发酸才发现天已经黑了。市面上的番茄钟和健康提醒太像冷冰冰的闹钟，弹出来只会让人烦躁地一键关掉。

于是我靠 **Vibe Coding**，给自己“养”了一只活在桌面上的小猫：

- **你专心做事时**，它在屏幕角落安静散步、打哈欠、晒太阳；
- **你打开歌单时**，不管是 **网易云音乐** 还是 **Apple Music**，它会听懂音乐的起伏与节拍，悄悄跟着节奏摇摆、点头；
- **你久坐太久时**，它会把毛茸茸的大头凑过来催你喝口水，或者在屏幕前踱步催你站起来伸个懒腰——如果你实在忙得抽不开身，跳过也不会掉心情，它只会缩回角落说一句：“没关系，你先忙，一抬头我都在。”

希望这只最初只为陪伴我对抗久坐的小猫，也能在漫长的屏幕时光里，陪你听完下一首歌。

---

## 桌面上的它们

<div align="center">

| 🎵 听歌律动 | 🐾 桌面散步陪伴 | 💧 喝水与休息提醒 |
| :---: | :---: | :---: |
| <img src="src/assets/pet/dance/dance.gif" height="140" alt="Dancing cat" /> | <img src="src/assets/pet/walk/walk-real-cream-cat-transparent.gif" height="140" alt="Walking cream cat" /> | <img src="src/assets/pet/walk/walk-real-tabby-cat-transparent.gif" height="140" alt="Tabby cat" /> |

</div>

---

## 核心特性

### 🎵 跨平台音乐实时律动（Windows & macOS）
- **Windows 版**：同时支持 **网易云音乐** 与 **Apple Music / iTunes**，基于 Windows WASAPI Process Loopback + SMTC 进程级音频感知，自动切换活跃播放器并跟随音量与低频鼓点律动。
- **macOS 版**：原生支持 **Apple Music** 与 **Spotify** 播放状态联动，常驻顶部菜单栏（不占 Dock）、支持全屏桌面悬浮，首次授权后即可随音乐摇摆。
- **零隐私焦虑**：全平台**不调用麦克风、不录音、不上传任何数据、不注入或修改播放器客户端**。
- **舞动幅度随心调**：支持自定义律动强度，不同性格的小猫还会跳出不一样的节奏感。

### 🐾 四种反差性格 · 越陪越懂你
内置 4 套完全不同的对话人格与行为偏好，支持 **简体中文 / English / 日本語 / Español** 随时切换：

| 性格 | 气质 | 它的日常画风 |
| :--- | :--- | :--- |
| 🥺 **粘人精** | 软萌贴贴怪 | *“忙的时候不用理我，累了一抬头我都在这里～”* |
| 😏 **傲娇毒舌** | 口嫌体正直 | *“哼……又不是我在乎你，只是顺路提醒你喝水而已。”* |
| ✨ **元气夸夸** | 顶级情绪价值 | *“救命！你怎么可以这么厉害！快喝口水奖励一下自己！”* |
| 🎭 **戏精** | 内心戏影帝 | *“屁大点事都能演成惊天大戏，快起来走两步吧主角！”* |

随着累计陪伴天数增加，你们的亲密等级会从 **新朋友** 一路成长为 **灵魂伴侣**。

### 💧 温柔、零负担的健康提醒
- **双模式随时切换**：
  - **陪伴模式**：猫咪常驻桌面自由活动、听歌律动、到点走过来提醒；
  - **极简提醒模式**：平时彻底隐身不占视线，只在喝水或久坐提醒时探头出现。
- **一小时安静陪伴**：开会、深度专注或录屏时一键开启，期间暂停主动气泡和提醒，只留安静陪伴。
- **高自由度适配你的桌面**：支持 `75% ~ 175%` 大小缩放、固定位置防误触、多显示器自由切换、系统托盘一键暂停与开机自启。

---

## 一分钟上手（Windows & macOS 免配置）

### 方式一：直接下载安装包（推荐普通用户）
前往 [**Releases 页面**](https://github.com/kraftwerk31/desktop-pet/releases/latest) 选择对应系统下载：

- **Windows（x64）**：下载 `CatOnWatch.exe`，双击直接免安装运行（右键右下角系统托盘图标可设置或退出）。
- **macOS（M 系列芯片）**：下载 `CatOnWatch-mac-arm64.dmg`，拖入「应用程序」打开（常驻顶部菜单栏）。
- **macOS（Intel 芯片）**：下载 `CatOnWatch-mac-x64.dmg`，拖入「应用程序」打开。

> **小贴士**：
> - **Windows**：推荐 Windows 11（或 Windows 10 Build 20348+，x64）；网易云用户建议在设置中开启 **「SMTC」**；首次运行未签名软件若出现 SmartScreen 提示，点「更多信息 → 仍要运行」即可。
> - **macOS**：首次打开开源未签名应用如遇系统拦截提示，在终端运行一次 `xattr -cr "/Applications/CatOnWatch.app"` 后即可正常打开；首次联动 Apple Music 时点击允许自动化权限即可。

### 方式二：从源码运行与构建（开发者）
```powershell
git clone https://github.com/kraftwerk31/desktop-pet.git
cd desktop-pet
npm install
npm start
```

常用开发与打包命令：
```powershell
npm test                  # 运行 Node 回归与跨平台音乐状态机测试
npm run test:ui           # 运行 Electron 离屏 UI 与动作优先级冒烟测试
npm run build:portable    # Windows：编译原生 C# 音频桥接并打包单文件 EXE
npm run build:mac         # macOS：打包 Apple Silicon (arm64) + Intel (x64) DMG
```

#### Windows x64 便携版构建

在项目根目录运行 `npm.cmd run build:portable`。构建会编译原生音频桥接程序，并生成可直接双击的单文件 `dist\CatOnWatch.exe`。

如果构建目录继承的 Windows 完整性标签影响托盘登记，可以启用本机暂存。选择一个位于受影响目录树之外、当前账户可写、与 `dist` 位于同一 NTFS 卷的目录。下面假设项目输出在 D 盘。构建完成后，发布脚本使用 NTFS 硬链接将暂存的 EXE 发布到原来的 `dist` 路径。 [Microsoft 的 NTFS 硬链接说明](https://learn.microsoft.com/en-us/windows/win32/fileio/hard-links-and-junctions)

```powershell
$staging = 'D:\BuildScratch\CatOnWatch'
New-Item -ItemType Directory -Path $staging -Force | Out-Null
Set-Content -LiteralPath '.\build\portable-staging.local' -Value $staging -Encoding utf8
npm.cmd run build:portable
```

`build/portable-staging.local` 只需一行绝对路径。看到 `Published the portable executable from the local staging directory.` 表示发布成功。本机配置和 `dist/` 均已加入 Git 忽略规则。

##### 托盘图标不显示

1. 先检查任务栏右下角的隐藏图标（`^`）。退出旧版实例，再双击新的 `dist\CatOnWatch.exe`。
2. 若仍不显示，在当前登录用户的普通 PowerShell 窗口中从项目根目录启动，并查看 Electron 日志。 [Electron 日志环境变量](https://www.electronjs.org/docs/latest/api/environment-variables#electron_enable_logging)

   ```powershell
   $env:ELECTRON_ENABLE_LOGGING = '1'
   $env:ELECTRON_LOG_FILE = Join-Path $env:TEMP ('cat-on-watch-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')
   Start-Process -FilePath '.\dist\CatOnWatch.exe'
   # 等应用启动后查看日志
   Get-Content -LiteralPath $env:ELECTRON_LOG_FILE
   ```

3. 如果日志出现 `Unable to create status tray icon`，用 `icacls.exe .\dist\CatOnWatch.exe` 检查 EXE 的完整性标签。若产物继承了显式的 Medium 标签，而 Explorer 以更高完整性运行，Windows 可能阻止托盘登记。按上面的步骤配置暂存目录，重新构建并从 `dist` 启动即可验证。 [Microsoft 的完整性级别说明](https://learn.microsoft.com/en-us/windows/win32/secauthz/mandatory-integrity-control) · [Windows 进程间消息限制](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-sendmessagew)

更多关于 WASAPI 进程级音频捕获、GSMTC 状态合并及兼容性细节，请参阅 [**音乐联动技术说明（README-MUSIC.md）**](README-MUSIC.md)。

---

## English Overview

Because my daily work involves long hours of sitting in front of a computer, I built **CatOnWatch (有猫管着)** through **Vibe Coding** (formerly *Desktop Pet Music*) to gently remind myself to drink water and stand up during long work sessions.

Instead of another cold Pomodoro alarm, it puts an expressive real-cat companion right on your **Windows or macOS** desktop:

- **Grooves to Your Music**:
  - **Windows**: Native WASAPI process-level loopback + SMTC for **Apple Music / iTunes** & **NetEase Cloud Music**.
  - **macOS**: Native menu-bar companion with full-screen Spaces support, syncing playback with **Apple Music** & **Spotify**.
  - **Zero microphone access, zero audio recording, zero client injection.**
- **4 Distinct Personalities in 4 Languages**: Switch anytime between *Clingy*, *Tsundere*, *Hype Cat*, and *Drama Cat* in **English, Simplified Chinese, Japanese, and Spanish**.
- **Gentle Health Reminders**: Separate hydration and movement-break timers, *Companion* vs. *Minimal Reminder* modes, 1-hour *Quiet Mode*, multi-monitor support, and zero guilt-tripping when you're busy.
- **Ready-to-Run Downloads**: Grab `CatOnWatch.exe` (Windows) or `CatOnWatch-mac-arm64.dmg` / `x64.dmg` (macOS) from [Releases](https://github.com/kraftwerk31/desktop-pet/releases/latest).

---

<div align="center">

如果你喜欢这只陪你听歌、催你喝水的小猫，欢迎点一颗 **Star ⭐** 支持一下，或者在 Issues 里告诉我你想给它加什么新动作或新播放器！

Made with curiosity, Vibe Coding, and lots of cat GIFs.

</div>
