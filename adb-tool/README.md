# adb-tool

用于生成、执行并分析 `adb` 命令返回结果的 Node.js CLI 工具。

## 功能

- 支持 `devices`、`shell`、`pull`、`push`
- 支持真实 `adb` 模式和内置 `mock` 模式
- 分析常见返回状态：`no_devices`、`unauthorized`、`offline`、`password required`、`permission denied`
- 可输出 JSON 报告

## 快速开始

```bash
npm test
node src/cli.js devices --mode mock --mock-scenario devices-ok
node src/cli.js shell --cmd "whoami" --mode mock --mock-scenario password-required
node src/cli.js devices
```

## 真实模式

```bash
node src/cli.js devices
node src/cli.js shell --serial emulator-5554 --cmd "getprop ro.build.version.release"
```

工具会优先从以下位置查找 `adb`：

- 环境变量 `ADB_PATH`
- 当前 `PATH`
- 常见 macOS 安装路径

如果本机已安装 `adb` 但未连接任何设备，`devices` 通常会返回空设备列表，工具会把它识别为 `no_devices`。

如果本机未安装 `adb`，工具会返回明确错误，不会崩溃。
