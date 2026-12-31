# 多台服务器

每一对服务器有一个**模式**，写在 `PEERS` 条目末尾。两边需要相同的模式和 secret。

| 模式 | 访问另一台 | 迁移工作区 | 同步数据 | 自动故障切换 |
|---|---|---|---|---|
| `collab`（默认） | 是 | 否 | 否 | 否 |
| `migrate` | 是 | 是 | 迁移的工作区、库和开发板 | 否 |
| `mirror` | 不需要（数据相同） | 不需要 | 全部，合并 | 是 |

用 `npm run secret` 生成 secret。两台机器的时钟误差须在 1 分钟以内。

## collab

```
# server a                                   # server b
SERVER_NAME=a                                SERVER_NAME=b
PEERS=b|http://IP-B:4173|SECRET|collab       PEERS=a|http://IP-A:4173|SECRET|collab
```

账号菜单会显示 **Go to server b**。在那边你是 `name.a`。

## migrate

配置同上，改为 `|migrate`。所有者在工作区菜单中看到 **Move to server b**。

- 版本历史、造型、声音、聊天、项目库和成员一起迁移。
- 成员变为 `name.a` 并保留密码，因此即使旧服务器关闭也能登录。
- 旧副本不会删除，只移到 `DATA_DIR/moved/`。
- 未回复的邀请、班级和作业不会迁移。

## mirror（主服务器和备份）

```
# server a (utama)                           # server b (backup)
SERVER_NAME=a                                SERVER_NAME=b
SERVER_PRIORITY=1                            SERVER_PRIORITY=2
PUBLIC_URL=https://a.example.com             PUBLIC_URL=https://b.example.com
PEERS=b|http://IP-B:4173|SECRET|mirror       PEERS=a|http://IP-A:4173|SECRET|mirror
```

两台服务器可以已经有不同的数据，它们会被合并。

1. 只有一台服务器是**主导者**（接受登录和修改）。另一台每 2 秒下载其数据，主导者也会取回只有对方才有的内容。
2. 如果主导者约 6 秒无响应，优先级最高的备份接管。打开的标签页会自动切换。
3. 主服务器恢复后，先复制最新数据，然后重新主导。

`/api/cluster/leader` 在主导者上返回 200，在备用机上返回 503。

### 合并规则

- **同步从不删除文件。** 每台服务器下载自己缺少的内容。
- **同一项目两边都改过：** 以主导者版本为准，另一个文件保存在 `DATA_DIR/conflicts/`。项目不按积木逐个合并。该文件夹不会自动清理。
- **两边有相同用户名：** 传入的账号变为 `ana.b`，密码相同，没有管理员权限。
- **有意删除的工作区、班级或作业**不会恢复。已复制过的服务器上仍保留工作区文件。记录在 `DATA_DIR/merge.json`。

## Arduino 开发板和库（`mirror` 与 `migrate`）

大约每分钟，每台服务器安装对方有而自己缺少的包（`SYNC_INSTALLED_MS`）。

- 在每台服务器上运行一次 `npm run arduino:setup`。
- 只下载缺少的项目；版本不同的保持不变。
- 从 Arduino 官方来源下载，因此需要联网。未收录的库会跳过。
- 在一台服务器上卸载的库，只要另一台还有，就会装回来。

### 两台共用一个地址（推荐）

没有它，主服务器停机时，**从未**登录过的人无法使用主地址。在第三台机器上用 Caddy：

```
studio.example.com {
  reverse_proxy IP-A:4173 IP-B:4173 {
    health_uri /api/cluster/leader
    health_interval 2s
  }
}
```

然后在两台上都设置 `PUBLIC_URL=https://studio.example.com`。

### 限制

- 崩溃前最后几秒的修改可能未复制。服务器恢复后会取回，冲突内容保存在 `conflicts/`。
- **两台服务器、没有见证节点：** 如果只是两者之间的链路中断，两台可能同时主导。重连后，新项目会合并，冲突文件以其中一个版本为准。
- 刚启动的备份如果副本超过 10 分钟未更新，不会接管（`MIRROR_MAX_STALE_MS`）。
- **MQTT 仪表板开发板不会迁移**，因为服务器地址写在上传的程序里。
- 打开新页面时的自动切换（service worker）需要 HTTPS 或 `localhost`。
- 密码哈希和会话会复制到镜像（传输中加密）。只向你自己拥有的服务器做镜像。

### 迁移整台服务器

把新服务器作为 `SERVER_PRIORITY=2` 的镜像加入，等待复制完成，停掉旧机器，再把新机器优先级设为 `1`。
