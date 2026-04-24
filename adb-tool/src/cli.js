#!/usr/bin/env node

const { buildAdbCommand, runRealCommand } = require("./adb");
const { analyzeResult } = require("./analyzer");
const { runMockCommand } = require("./mock");
const { createReport, writeReport } = require("./report");

function printUsage() {
  console.log(`用法:
  node src/cli.js devices [--mode real|mock] [--serial <id>] [--mock-scenario <name>] [--report <path>]
  node src/cli.js shell --cmd "<command>" [--mode real|mock] [--serial <id>] [--mock-scenario <name>] [--report <path>]
  node src/cli.js pull --remote <path> --local <path> [--mode real|mock] [--serial <id>] [--mock-scenario <name>] [--report <path>]
  node src/cli.js push --local <path> --remote <path> [--mode real|mock] [--serial <id>] [--mock-scenario <name>] [--report <path>]`);
}

function parseArgs(argv) {
  const [subcommand, ...rest] = argv;

  if (!subcommand || subcommand === "--help" || subcommand === "-h") {
    return { help: true };
  }

  const options = {
    mode: "real"
  };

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

function formatSummary(report) {
  const lines = [
    `执行模式: ${report.mode}`,
    `命令: ${report.command.join(" ")}`,
    `退出码: ${String(report.exitCode)}`,
    `设备状态: ${report.analysis.deviceState}`
  ];

  if (report.analysis.matchedSignals.length > 0) {
    lines.push(`命中信号: ${report.analysis.matchedSignals.join(", ")}`);
  }

  if (report.analysis.devices.length > 0) {
    lines.push(`设备列表: ${report.analysis.devices.map((item) => `${item.serial}(${item.state})`).join(", ")}`);
  }

  if (report.stderr.trim()) {
    lines.push(`stderr: ${report.stderr.trim()}`);
  }

  if (report.stdout.trim()) {
    lines.push(`stdout: ${report.stdout.trim()}`);
  }

  return lines.join("\n");
}

async function main() {
  try {
    const parsed = parseArgs(process.argv.slice(2));

    if (parsed.help) {
      printUsage();
      return;
    }

    const commandSpec = buildAdbCommand(parsed.subcommand, parsed.options);
    const mode = parsed.options.mode || "real";
    const executionResult =
      mode === "mock"
        ? await runMockCommand(commandSpec, parsed.options.mockScenario || "devices-ok")
        : await runRealCommand(commandSpec);
    const analysis = analyzeResult(parsed.subcommand, executionResult);
    const report = createReport(mode, commandSpec, executionResult, analysis);

    console.log(formatSummary(report));

    if (parsed.options.report) {
      await writeReport(parsed.options.report, report);
      console.log(`报告已写入: ${parsed.options.report}`);
    }

    if (!report.ok) {
      process.exitCode = 1;
    }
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
  formatSummary,
  parseArgs,
  main
};
