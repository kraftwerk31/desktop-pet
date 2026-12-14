# 按性格自定义猫咪动图指南

你可以为 4 种性格分别放专属的猫咪动图（支持 `.gif`、`.webp`、`.png`，未放置的动作会自动使用通用真猫动图）。

## 放置位置（无需重新打包 .exe！）

直接把动图放进 **`Desktop-Pet-Music.exe` 同级目录** 下的 `personalities` 文件夹，例如：

```text
Desktop-Pet-Music.exe
personalities/
  ├── clingy/       # 🥺 粘人精
  ├── tsundere/     # 😏 傲娇毒舌
  ├── energetic/    # ✨ 元气夸夸
  └── dramatic/     # 🎭 戏精
```

> 也可以放进源码的 `src/assets/pet/personalities/`（会一起打包进 `.exe`），或者 `%APPDATA%\desktop-pet-music\personalities\`。同名文件优先级：`.exe` 同级目录 > `%APPDATA%` > 内置目录。

## 支持的文件名

| 文件名 | 对应动作 |
|---|---|
| `idle.gif` | 平时待机 |
| `walk.gif` | 走路 |
| `sit.gif` / `sit2.gif` | 坐下 |
| `sleep.gif` | 睡觉 / 安静陪伴 |
| `happy.gif` | 开心 / 完成提醒庆祝 |
| `annoyed.gif` | 傲娇生气 / 连续点击 |
| `surprised.gif` | 惊讶 / 扑激光笔 |
| `drag.gif` | 被拎起拖动 |
| `dance.gif` | 音乐陪伴点头舞动 |
| `remind.gif` | 通用提醒 |
| `remind-water.gif` | 喝水提醒专属 |
| `remind-break.gif` | 站起来休息提醒专属 |

放好后重启猫咪，切换到对应性格即可生效！
