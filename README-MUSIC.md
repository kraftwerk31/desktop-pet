# 桌面宠物 · 网易云音乐版

这是独立副本，原来的 upstream-desktop-pet 保持原样。音乐版使用独立名称和 `%APPDATA%\desktop-pet-music` 存档，不迁移或覆盖原版设置。

## 使用

1. 双击 `dist\Desktop-Pet-Music.exe`。
2. 在陪伴模式下，打开 Windows 网易云音乐客户端播放音乐。首次启动请等宠物的欢迎动画结束。
3. 设置中的「跟随网易云音乐」默认开启，可调整舞动幅度。不同性格有不同的动作幅度。
4. 推荐在网易云设置中开启「SMTC」。它让暂停/继续状态更准确；未开启时，程序会通过网易云进程的声音自动判断，持续静音约 1.1 秒后停止舞动。

宠物会根据音量平滑摇摆，并对低频/声音突变轻跳。暂停或关闭网易云后恢复普通行为。拖动、点击表情、健康提醒、安静模式、托盘暂停、提醒模式和系统休眠优先于舞动。

设置中的「声音感应联动」表示尚未获得网易云系统媒体状态；「播放状态联动」表示 SMTC 已连接。此版本不读取歌词、不模拟嘴型，也不声称精确音乐 BPM 或逐拍对齐。当前 GIF 通过独立变换层舞动，没有使用网易云宠物素材。

## 音频与兼容性

- 仅使用 Windows 进程级 WASAPI loopback 分析 `cloudmusic.exe` 及其子进程；浏览器和其他播放器的声音不会触发舞动。
- 不使用麦克风，不上传或保存采集到的声音。原始 PCM 仅存在于原生辅助进程内存中，传给宠物的只有音量和低频强度。
- 音频联动要求 Windows build 20348 或以上（普通桌面用户建议 Windows 11），x64。
- 旧系统或音频分析失败时，若 SMTC 可用则保留播放时轻摇的基础行为，否则显示等待/不可用，不切换为全系统声音。
- 未启用 SMTC 时，曲间静音、客户端静音会被判断为暂停；网易云自身的提示声也可能触发。未连接的应用不能从系统音频准确区分这些情况。
- 辅助进程自动重连；关闭音乐联动或退出程序时停止采集。休眠时停止，唤醒后重新连接。

## 开发和构建

```powershell
npm start
npm test
npm run test:ui
node tests/native-audio.cjs
npm run build:portable
```

`tests/native-audio.cjs` 会播放约 3 秒的低音测试信号，用来验证真实音频捕获、间隔静音和进程隔离。它生成测试音，不保存采集声音。

`build-native.cjs` 使用系统 .NET Framework C# 编译器，不需要安装 .NET SDK。构建输出 `dist\Desktop-Pet-Music.exe`，原生辅助程序和媒体状态脚本放在应用 resources/native 中。

## 实现入口

- `native/AudioBridge.cs`：Windows 进程音频捕获、RMS 和低频计算。
- `native/media-session.ps1`：只读查询网易云 GSMTC 播放状态。
- `music-bridge.js`：隐藏子进程管理、自动重试、静音滞后、瞬态检测和状态合并。
- `src/js/pet-music.js`：动作优先级、音量平滑、舞动和设置。
- `tests/music.test.js`：状态合并和突变检测回归测试。
- `tests/electron-smoke.cjs`：真实 Electron 界面及动作优先级测试。

Windows 接口参考：[Application loopback 官方示例](https://learn.microsoft.com/en-us/samples/microsoft/windows-classic-samples/applicationloopbackaudio-sample/)；[GSMTC 官方文档](https://learn.microsoft.com/en-us/uwp/api/windows.media.control.globalsystemmediatransportcontrolssession)。接口通过独立 C# 实现接入，不注入或修改网易云程序。
