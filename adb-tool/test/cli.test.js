const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const cliPath = path.join(__dirname, "..", "src", "cli.js");

test("CLI 在 mock 模式下可输出摘要并写报告", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "adb-tool-"));
  const reportPath = path.join(tempDir, "report.json");
  const result = spawnSync(process.execPath, [cliPath, "devices", "--mode", "mock", "--mock-scenario", "devices-ok", "--report", reportPath], {
    encoding: "utf8"
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /设备状态: device/);

  const report = JSON.parse(await fs.readFile(reportPath, "utf8"));
  assert.equal(report.mode, "mock");
  assert.equal(report.analysis.deviceState, "device");
});

test("CLI 缺少 shell 参数时返回错误", () => {
  const result = spawnSync(process.execPath, [cliPath, "shell"], {
    encoding: "utf8"
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /shell 子命令需要 --cmd 参数/);
});

test("CLI 在真实模式下可返回稳定状态", () => {
  const result = spawnSync(process.execPath, [cliPath, "devices"], {
    encoding: "utf8"
  });

  assert.ok([0, 1].includes(result.status));

  if (result.stdout.includes("设备状态: no_devices")) {
    assert.equal(result.status, 0);
    return;
  }

  if (result.stdout.includes("设备状态: device") || result.stdout.includes("设备状态: unauthorized") || result.stdout.includes("设备状态: offline")) {
    assert.equal(result.status, 0);
    return;
  }

  assert.equal(result.status, 1);
  assert.match(result.stdout, /设备状态: not_found/);
  assert.match(result.stdout, /Command not found: adb/);
});
