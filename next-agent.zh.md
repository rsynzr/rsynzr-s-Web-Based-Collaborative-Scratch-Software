# 给后续开发者的说明

## 结构

| 位置 | 内容 |
|---|---|
| `server.js` | 组装各部分：HTTP、实时连接、启动与停止 |
| `server/storage.js` | 磁盘文件：日志、版本、素材、迁移第 1 版数据 |
| `server/projects.js` | 内存中的房间：加载、记录编辑、保存、替换、恢复 |
| `server/saving.js` | 项目何时成为新版本 |
| `server/live.js` | WebSocket：成员、聊天、语音信令、转发编辑 |
| `server/scratch-rooms.js`, `server/arduino-rooms.js` | 各类工作区的消息检查 |
| `server/project-api.js`, `accounts.js`, `school-routes.js`, `arduino-routes.js` | HTTP 路由 |
| `server/arduino-compiler.js` | `arduino-cli` 的队列、沙箱和结果 |
| `server/arduino-packages.js`, `library-reader.js` | 库的搜索与安装；把 C++ 头文件转成积木 |
| `shared/` | 服务器与浏览器共用：开发板、Scratch 编辑规则 |
| `src/scratch/` | TurboWarp 框架、实时编辑、角色、变量 |
| `src/arduino/` | 积木定义、C++ 生成器、同步、模拟器、上传 |
| `tw/` | TurboWarp 编辑器的构建产物。不要手动修改 |

## 保证正常运行的规则

- **所有人的积木 ID 必须一致。** 除非传入 `allowOptimization: false`，`vm.toJSON()` 会缩短 ID；保存的项目还会省略默认值的 ID。务必使用 `src/scratch/project.js` 中的 `readProject()` 和 `readSprite()`。
- **角色修改**只携带变化的字段（`src/scratch/target-sync.js`）。尚未发送的本地修改在收到其他修改时会保留，因为它的编号更靠后。造型和声音连同其所基于的列表一起发送，由服务器合并两个列表（`mergeLists`）。所有人以最后一次编号修改中的名称识别角色，而不是屏幕上的名称。
- **`shared/scratch-model.js` 绝不能依赖时间、随机数或键的顺序。** 服务器和浏览器分别运行它，必须得到相同结果。不再适用的编辑不做任何事。
- 编辑写入日志后才算确认。版本列入 `project.json` 后才算数。
- Arduino 积木由浏览器中的 Blockly 合并，因此服务器向浏览器索取最终程序（`project:save-please`）。
- Arduino 积木中的默认值在每个浏览器里 ID 不同。`src/arduino/sync.js` 通过父积木和输入位来定位。
- Scratch 的注释事件经过 `toJson()` 和 `fromJson()` 后会丢失。`src/scratch/session.js` 中的 `applyEdit()` 补齐缺失部分。
- 用户发给编译器的一切内容都经过 `server/sketch-check.js`。编译器在 `bwrap` 中运行，数据目录不可见。

## 已知限制

- 角色在列表中的顺序和前后层次不会实时共享。
- 舞台上显示的变量，其他人重新打开项目后才能看到。
- 语音没有 TURN 服务器。
- 模拟器的行为与 Uno 相同。其他开发板只能编译和上传。

## 修改之后

运行 `npm test`。测试实时编辑时，还要在两个浏览器中打开同一项目，在两边编辑同一串积木，确认结果一致。修改 `shared/boards.js` 或某个积木后，编译所有积木：`test/samples.js` 会为每个积木生成程序。

`node scripts/update-boards.mjs <folder>` 根据 Arduino 核心的克隆仓库重建开发板列表。
