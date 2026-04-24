#!/usr/bin/env node

const fs = require("node:fs/promises");
const path = require("node:path");

const { inspectBuffer } = require("./inspect");
const { applyOperations, createMutationReport } = require("./mutator");
const { validateSpec } = require("./spec");

function printUsage() {
  console.log(`用法:
  node src/cli.js mutate --input <path> --output <path> --spec <path> [--report <path>]
  node src/cli.js inspect --input <path> [--limit <n>]`);
}

function parseArgs(argv) {
  const [subcommand, ...rest] = argv;

  if (!subcommand || subcommand === "--help" || subcommand === "-h") {
    return { help: true };
  }

  const options = {};

  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];

    if (!token.startsWith("--")) {
      throw new Error(`无法识别的参数: ${token}`);
    }

    const key = token.slice(2);
    const value = rest[index + 1];

    if (value === undefined || value.startsWith("--")) {
      throw new Error(`参数 ${token} 缺少值`);
    }

    options[key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
    index += 1;
  }

  return {
    help: false,
    subcommand,
    options
  };
}

async function mutate(options) {
  if (!options.input || !options.output || !options.spec) {
    throw new Error("mutate 需要 --input、--output 和 --spec 参数");
  }

  const [inputBuffer, specRaw] = await Promise.all([
    fs.readFile(options.input),
    fs.readFile(options.spec, "utf8")
  ]);
  const spec = JSON.parse(specRaw);
  const operations = validateSpec(spec, inputBuffer.length);
  const { outputBuffer, changedRanges } = applyOperations(inputBuffer, operations);

  await fs.writeFile(options.output, outputBuffer);

  const report = createMutationReport(options.input, options.output, inputBuffer, outputBuffer, changedRanges);

  if (options.report) {
    await fs.writeFile(options.report, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  }

  console.log(`输入文件: ${options.input}`);
  console.log(`输出文件: ${options.output}`);
  console.log(`变更数量: ${changedRanges.length}`);
  console.log(`输入 SHA256: ${report.inputSha256}`);
  console.log(`输出 SHA256: ${report.outputSha256}`);

  if (options.report) {
    console.log(`报告已写入: ${options.report}`);
  }
}

async function inspect(options) {
  if (!options.input) {
    throw new Error("inspect 需要 --input 参数");
  }

  const inputBuffer = await fs.readFile(options.input);
  const limit = options.limit ? Number(options.limit) : 64;

  if (!Number.isInteger(limit) || limit < 0) {
    throw new Error("--limit 必须是非负整数");
  }

  console.log(`文件: ${path.resolve(options.input)}`);
  console.log(`大小: ${inputBuffer.length} bytes`);
  console.log(inspectBuffer(inputBuffer, limit));
}

async function main() {
  try {
    const parsed = parseArgs(process.argv.slice(2));

    if (parsed.help) {
      printUsage();
      return;
    }

    if (parsed.subcommand === "mutate") {
      await mutate(parsed.options);
      return;
    }

    if (parsed.subcommand === "inspect") {
      await inspect(parsed.options);
      return;
    }

    throw new Error(`不支持的子命令: ${parsed.subcommand}`);
  } catch (error) {
    console.error(`执行失败: ${error.message}`);
    printUsage();
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  inspect,
  main,
  mutate,
  parseArgs
};
