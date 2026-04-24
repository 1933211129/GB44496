# package-mutator

用于读取正常文件并按规则输出“被篡改文件”的 Node.js CLI 工具。

## 功能

- 支持 `mutate` 和 `inspect`
- 支持四类篡改操作：`overwrite`、`xor`、`fill`、`random`
- 支持 JSON 规格文件驱动
- 支持 JSON 报告输出

## 快速开始

```bash
npm test
npm run generate-example
node src/cli.js inspect --input examples/sample-good.bin --limit 64
node src/cli.js mutate --input examples/sample-good.bin --output examples/sample-bad.bin --spec examples/signature-damage.spec.json --report examples/mutation-report.json
```
