# 更新而不丢失数据

## 必须保留

| 文件或文件夹 | 内容 |
|---|---|
| `data/`（或 `DATA_DIR`） | 账号、项目、提交内容和 Arduino 编译器（`data/arduino/`） |
| `.env` | 服务器设置（端口、`DATA_DIR`、学校代码等） |
| `ARDUINO_DIR` 文件夹 | 仅当你在 `.env` 中设置过 |

如果你自己改过代码，请保留那些文件并手动合并。不要复制 `node_modules/`、`dist/` 或其他代码文件夹。

## 步骤
1. 停止服务器（Ctrl+C，或 `sudo systemctl stop collab`）。
2. **备份** `data/` 和 `.env`。`data/arduino/` 可以跳过，它能重新下载。
3. 把新的 zip 解压到**新文件夹**。旧的暂时保留。
4. 把 `data/` 和 `.env` 复制到新文件夹。
5. 在那里运行 `npm install`（Node 22.12 到 24），然后 `npm start`（或 `npm run dev`）。
6. 检查登录、旧项目和 Arduino 编译。如果缺编译器或库，运行 `npm run arduino:setup`。
7. 在防火墙放行端口 4173 和 **1883**（新增，用于仪表板）。如果 Mosquitto 占用 1883，先停掉它。

使用 systemd 时，把服务指向新文件夹。

## 让下次更新更简单
把 `data/` 移到项目外，并在 `.env` 中写完整路径：

```
DATA_DIR=C:/collab-data
# Linux: DATA_DIR=/srv/collab-data
```

之后运行一次 `npm run arduino:setup`。以后更新只需复制 `.env`。使用 git 时，`data/` 和 `.env` 在 `.gitignore` 中，`git pull` 不会动它们。

## 回退
使用旧文件夹**和第 2 步的备份**。旧版本不认识仪表板积木，因此使用它们的项目可能打不开。

## 仪表板说明
删除早期试用时的 `dashboard online` 积木，再次点击 **Deploy link**，并重新上传到开发板。
