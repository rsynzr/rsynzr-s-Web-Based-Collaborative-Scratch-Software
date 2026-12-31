# rsynzr's Scratch Collab

用积木一起实时制作 Scratch 游戏和 Arduino 装置。运行在你自己的服务器上。

- **Scratch 工作区**使用完整的 [TurboWarp](https://turbowarp.org/) 编辑器。积木、角色、造型、声音、变量和注释同时送达所有人。
- **Arduino 工作区**有自己的积木编辑器，约 160 个积木。积木变成 C++，服务器编译，浏览器通过 USB 发送到开发板。没有开发板的人可以用模拟器。
- **约 850 种开发板**，来自 Arduino 官方核心：Uno、Nano、Mega、Leonardo、Uno R4、所有 ESP32 和 ESP8266、Raspberry Pi Pico、STM32 等。
- **任意 Arduino 库。** 在编辑器中搜索官方列表，服务器会安装。.zip 文件或 GitHub 链接也可以。库函数以积木形式出现。
- **版本历史。** 每次编辑立即保存。可以给某一时刻命名并返回。
- **成员。** 邀请、查看者与编辑者、聊天、语音、光标，以及带作业的班级。

[指南](docs/GUIDE.md)说明使用方法。[deploy.md](docs/deploy.md) 说明如何部署到服务器。

## 运行

需要 Node.js 22.12 或更高版本，低于 25。

```bash
cp .env.example .env
npm install
npm start
```

打开 `http://localhost:4173` 并注册账号。第一个账号负责管理服务器：可以安装开发板。

要编译 Arduino 程序，以第一个用户身份在 Arduino 工作区点击 **Check**，或运行：

```bash
npm run arduino:setup
```

它会把 `arduino-cli`、开发板和库下载到 `DATA_DIR/arduino`。Uno、ESP8266 和 ESP32 合计约需 8 GB。`npm run arduino:setup -- --boards=avr` 不到 1 GB。

开发时用 `npm run dev`，修改后页面会重新加载。

## 项目如何保存

每个项目在 `DATA_DIR/projects` 中有一个文件夹：

| 文件 | 内容 |
|---|---|
| `project.json` | 名称、成员、设置和版本列表 |
| `journal.jsonl` | 上一版本之后的编辑，每行一条 |
| `versions/` | 过去时刻的完整项目（压缩） |
| `assets/` | 造型和声音，各存一份 |
| `chat.json`, `sketch.ino` | 最近的消息，以及 Arduino 项目的 C++ |

编辑写入日志后才向浏览器确认。停顿一段时间后，服务器把日志变成新版本。接近当前的版本每几分钟保留一个，较旧的每几小时或每天一个，已命名的永久保留。任何时刻崩溃，项目都停留在最后一次确认的编辑。

第 1 版的项目在首次启动时迁移到此结构。旧文件保留在 `DATA_DIR/old-format`；确认无误后可删除该文件夹。

## 实时编辑如何工作

服务器给每次编辑编号。所有人按该顺序用相同规则应用（Scratch 用 `shared/scratch-model.js`，Arduino 用 Blockly 本身），因此最终得到相同的项目。你自己的操作立即可见。两人同时修改同一积木时，编号较大的编辑胜出，两边屏幕显示相同结果。

## 测试

```bash
npm test
```

测试会在临时文件夹上启动真实服务器。当 `ARDUINO_CLI` 指向可用的 `arduino-cli` 时，才运行编译和模拟 Arduino 程序的测试。

## 许可证

版权所有 (C) 2026 项目贡献者。

本程序是自由软件：你可以依据 Free Software Foundation 发布的 GNU General Public License 第 3 版再发布和/或修改。发布时不提供任何担保。见 [LICENSE](LICENSE)。

Scratch 编辑器是 [TurboWarp](https://github.com/TurboWarp)（GPL-3.0）。Arduino 编辑器使用 [Blockly](https://github.com/google/blockly)（Apache-2.0）、[avr8js](https://github.com/wokwi/avr8js)（MIT）和 [esptool-js](https://github.com/espressif/esptool-js)（Apache-2.0）。本项目与 TurboWarp、Scratch Foundation 或 Arduino 无隶属关系。
