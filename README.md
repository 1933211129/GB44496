# 开发与测试文档

## 1. 项目背景

1. `adb-tool`
   - 对应需求文档中的 ADB 命令编写、执行和结果分析能力
   - 目标是辅助测试人员验证目标设备是否能通过 `adb` 进入系统、是否出现 `unauthorized`、`password required`、`permission denied` 等信号
2. `package-mutator`
   - 对应需求文档中的升级包篡改/破坏能力
   - 目标是把一个正常文件按指定规则修改为“坏文件”，供后续升级拒绝测试使用

由于当前未提供真实车辆、真实升级包和真实设备接口，本次开发采用“工具可运行 + 数据可模拟 + 测试可闭环”的策略完成交付。

## 2. 当前交付结构

当前目录下已经实现如下结构：

```text
adb-tool/
  package.json
  README.md
  examples/
  src/
  test/

package-mutator/
  package.json
  README.md
  examples/
  scripts/
  src/
  test/

开发与测试文档.md
任务需求.docx
```

两个项目相互独立，各自可以单独运行和测试。

## 3. 开发环境

当前环境如下：

- Node.js: `v24.9.0`
- npm: `11.6.0`
- Python: `3.13.5`
- conda 环境：存在 `ser`
- adb: `1.0.41`，平台工具版本 `35.0.0-11411520`

本次实现主流程全部使用 Node.js 原生能力完成，没有依赖 Python，也没有引入第三方 npm 依赖，因此环境准备非常轻量。

环境补充说明：

- 由于直接从 Google 源安装 `platform-tools` 时网络握手失败，本机最终采用 vendored 二进制方式安装 `adb`
- 当前环境已经可以直接执行真实 `adb` 命令

## 4. 需求映射与设计说明

### 4.1 `adb-tool`

#### 4.1.1 需求对应

该工具对应文档里的第一项任务：

- 生成 `adb` 命令
- 执行系统 `adb`
- 捕获 `stdout` / `stderr` / 退出码
- 识别关键返回状态

#### 4.1.2 设计要点

工具采用 CLI 形式实现，支持以下子命令：

- `devices`
- `shell`
- `pull`
- `push`

支持两种执行模式：

- `real`
  - 实际调用系统中的 `adb`
  - 适合后续接手机、模拟器或真实设备
- `mock`
  - 使用内置场景模拟 `adb` 返回结果
  - 用于当前无 `adb`、无车机、无安卓设备的开发和测试

内置分析能力包括：

- `no_devices`
- `unauthorized`
- `offline`
- `password_required`
- `permission_denied`
- `not_found`
- `adb_not_found`

工具会生成统一格式的 JSON 报告，便于留痕和接入更大的测试流程。

#### 4.1.3 代码模块

- `src/adb.js`
  - 构建 ADB 命令
  - 执行真实命令
- `src/mock.js`
  - 提供模拟场景
- `src/analyzer.js`
  - 分析 ADB 返回内容
- `src/report.js`
  - 生成和写出 JSON 报告
- `src/cli.js`
  - 命令行入口

### 4.2 `package-mutator`

#### 4.2.1 需求对应

该工具对应文档里的第二项任务：

- 输入正常文件
- 在特定字节位置执行篡改
- 输出新的坏文件
- 可选输出篡改报告

#### 4.2.2 设计要点

工具采用“输入文件 + JSON 规格文件”的方式工作。

支持两个子命令：

- `mutate`
  - 执行篡改并输出新文件
- `inspect`
  - 对输入文件做十六进制预览

支持四类篡改操作：

- `overwrite`
  - 直接覆盖指定十六进制字节
- `xor`
  - 对指定范围逐字节异或
- `fill`
  - 用固定字节填充指定范围
- `random`
  - 用固定随机种子生成可复现的随机字节覆盖指定范围

工具会输出：

- 输入文件路径
- 输出文件路径
- 输入/输出 SHA256
- 实际改动范围列表

这样即使后续提供真实升级包，也可以在不改代码的前提下，只通过更换规格文件继续使用。

#### 4.2.3 代码模块

- `src/spec.js`
  - 规格校验与十六进制解析
- `src/mutator.js`
  - 执行篡改、计算哈希、生成报告
- `src/inspect.js`
  - 生成十六进制预览
- `src/cli.js`
  - 命令行入口
- `scripts/generate-sample.js`
  - 生成示例输入文件

## 5. 示例数据说明

由于当前未提供真实数据，本次自行生成和准备了以下演示资产。

### 5.1 `adb-tool` 示例

- `examples/mock-unauthorized-report.json`
  - 模拟设备处于 `unauthorized` 状态的分析报告

### 5.2 `package-mutator` 示例

- `examples/sample-good.bin`
  - 本地生成的 256 字节示例输入文件
- `examples/signature-damage.spec.json`
  - 模拟“签名区被破坏”的规格文件
- `examples/integrity-damage.spec.json`
  - 模拟“完整性区被破坏”的规格文件
- `examples/sample-bad.bin`
  - 由示例正常文件生成的坏文件
- `examples/mutation-report.json`
  - 对应的篡改报告

说明：

- 这些示例数据是“通用模拟数据”
- 它们不代表任何真实车厂 OTA 包格式
- 当前工具对文件按原始字节流处理，不解析厂商私有协议

## 6. 使用方法

### 6.1 `adb-tool`

进入目录：

```bash
cd adb-tool
```

#### 查看设备列表（mock）

```bash
node src/cli.js devices --mode mock --mock-scenario devices-ok
```

#### 模拟未授权设备

```bash
node src/cli.js devices --mode mock --mock-scenario unauthorized --report examples/mock-unauthorized-report.json
```

#### 本机真实验证无设备场景

```bash
node src/cli.js devices
```

在当前未连接任何 Android 设备时，实际返回会被工具识别为：

- `设备状态: no_devices`

#### 模拟 shell 需要密码

```bash
node src/cli.js shell --cmd "whoami" --mode mock --mock-scenario password-required
```

#### 真实模式

```bash
node src/cli.js devices
node src/cli.js shell --serial emulator-5554 --cmd "getprop ro.build.version.release"
```

如果系统没有安装 `adb`，工具会输出清晰的错误说明。

### 6.2 `package-mutator`

进入目录：

```bash
cd package-mutator
```

#### 生成示例输入文件

```bash
npm run generate-example
```

#### 查看文件十六进制预览

```bash
node src/cli.js inspect --input examples/sample-good.bin --limit 32
```

#### 根据规格文件生成坏包

```bash
node src/cli.js mutate \
  --input examples/sample-good.bin \
  --output examples/sample-bad.bin \
  --spec examples/signature-damage.spec.json \
  --report examples/mutation-report.json
```

#### 规格文件格式

```json
{
  "operations": [
    { "type": "overwrite", "offset": 16, "dataHex": "DEADBEEF" },
    { "type": "xor", "offset": 64, "length": 16, "byteHex": "FF" },
    { "type": "fill", "offset": 128, "length": 8, "byteHex": "00" },
    { "type": "random", "offset": 256, "length": 16, "seed": 42 }
  ]
}
```

## 7. 自动化测试说明

### 7.1 `adb-tool` 测试内容

已经覆盖以下测试场景：

- ADB 命令构建是否正确
- `devices` 输出解析是否正确
- 空设备列表是否会识别为 `no_devices`
- `unauthorized` 是否能识别
- `password required` 是否能识别
- 真实模式下是否能返回稳定状态
- CLI 是否能写出报告
- CLI 参数缺失时是否正确失败

执行命令：

```bash
cd adb-tool
npm test
```

本次实际测试结果：

- 共 `11` 项测试
- `11` 项通过
- `0` 项失败

### 7.2 `package-mutator` 测试内容

已经覆盖以下测试场景：

- `overwrite` 是否能正确覆盖字节
- `xor` 和 `fill` 是否能正确处理范围
- `random` 在相同种子下是否可复现
- 越界 spec 是否会被拒绝
- `inspect` 是否能输出稳定预览
- CLI 是否能写出输出文件和报告
- 非法 spec 下是否不会生成输出文件

执行命令：

```bash
cd package-mutator
npm test
```

本次实际测试结果：

- 共 `9` 项测试
- `9` 项通过
- `0` 项失败

## 8. 本次实际执行过的关键命令

### 8.1 `adb-tool`

已执行：

```bash
cd adb-tool
npm test
adb version
adb devices
node src/cli.js devices
node src/cli.js devices --mode mock --mock-scenario unauthorized --report examples/mock-unauthorized-report.json
```

结果摘要：

- 自动化测试全部通过
- 本机真实 `adb version` 已正常返回
- 本机真实 `adb devices` 已正常返回空设备列表
- `node src/cli.js devices` 已成功抓到真实系统返回，并识别为 `no_devices`
- 成功生成 `unauthorized` 示例报告
- 工具已满足“即使不连设备，也能抓取系统返回并做判断”的交付要求

### 8.2 `package-mutator`

已执行：

```bash
cd package-mutator
npm run generate-example
npm test
node src/cli.js inspect --input examples/sample-good.bin --limit 32
node src/cli.js mutate --input examples/sample-good.bin --output examples/sample-bad.bin --spec examples/signature-damage.spec.json --report examples/mutation-report.json
```

结果摘要：

- 自动化测试全部通过
- 示例正常文件已生成
- 示例坏文件已生成
- 篡改报告已生成
- `inspect` 预览输出正常

## 9. 限制与边界说明

本次交付的定位是：

**测试辅助工具开发**

不是：

**真实车辆试验的完整实施**

当前未覆盖的内容包括：

- 真实车机或 ECU 上的实际 ADB 连接验证
- OBD / UDS / DID 读取
- USB / UART / JTAG 硬件接口调试
- 厂商私有 OTA 包格式解析
- 实车升级成功/失败的最终判定

原因是当前未提供：

- 真实硬件设备
- 真实升级包
- 真实包格式说明
- 真实接口协议和地址定义

因此，本次交付已经把“软件可开发部分”完整实现出来，后续只需要把真实数据和设备接上即可继续推进。

## 10. 后续对接建议

如需接入真实环境，建议按下面顺序推进：

1. 在测试电脑上安装 `adb`
2. 用安卓手机或模拟器先跑通 `adb-tool` 真实模式
3. 拿到真实升级包后，用 `package-mutator` 先做小范围偏移篡改
4. 若能提供签名区/校验区偏移说明，再把 spec 精准化
5. 使用生成的坏包做实际刷车和升级拒绝验证

## 11. 交付结论

当前目录已完成以下交付内容：

- 两个独立的 Node.js CLI 工具
- 自动化测试
- 模拟数据与示例报告
- 中文开发与测试文档

在无真实车辆和无真实升级包的条件下，本次任务已经实现到可交付、可演示、可扩展的状态。
