const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const { buildAdbCommand } = require("../src/adb");
const { analyzeResult, parseDevices } = require("../src/analyzer");
const { runMockCommand } = require("../src/mock");
const { createReport } = require("../src/report");

test("buildAdbCommand 构建 devices 命令", () => {
  const result = buildAdbCommand("devices", {});
  assert.equal(path.basename(result.command), "adb");
  assert.deepEqual(result.args, ["devices"]);
});

test("buildAdbCommand 构建 shell 命令并带 serial", () => {
  const result = buildAdbCommand("shell", {
    serial: "emulator-5554",
    cmd: "whoami"
  });
  assert.equal(path.basename(result.command), "adb");
  assert.deepEqual(result.args, ["-s", "emulator-5554", "shell", "whoami"]);
});

test("parseDevices 能解析设备列表", () => {
  const devices = parseDevices("List of devices attached\nemulator-5554\tdevice\nABCDEF\tunauthorized\n");
  assert.deepEqual(devices, [
    { serial: "emulator-5554", state: "device" },
    { serial: "ABCDEF", state: "unauthorized" }
  ]);
});

test("mock unauthorized 可识别 unauthorized 状态", async () => {
  const commandSpec = buildAdbCommand("devices", {});
  const execution = await runMockCommand(commandSpec, "unauthorized");
  const analysis = analyzeResult("devices", execution);
  assert.equal(execution.ok, true);
  assert.equal(analysis.deviceState, "unauthorized");
  assert.deepEqual(analysis.matchedSignals, ["unauthorized"]);
});

test("空设备列表可识别 no_devices 状态", () => {
  const analysis = analyzeResult("devices", {
    stdout: "List of devices attached\n\n",
    stderr: "",
    exitCode: 0,
    ok: true
  });
  assert.equal(analysis.deviceState, "no_devices");
  assert.deepEqual(analysis.matchedSignals, ["no_devices"]);
});

test("password required 可识别 password_required 信号", () => {
  const analysis = analyzeResult("shell", {
    stdout: "",
    stderr: "password required for adb shell",
    exitCode: 1,
    ok: false
  });
  assert.equal(analysis.passwordRequired, true);
  assert.deepEqual(analysis.matchedSignals, ["password_required"]);
});

test("command not found 会被识别为 not_found", () => {
  const analysis = analyzeResult("devices", {
    stdout: "",
    stderr: "Command not found: adb",
    exitCode: null,
    ok: false,
    spawnError: "ENOENT"
  });
  assert.equal(analysis.deviceState, "not_found");
  assert.deepEqual(analysis.matchedSignals, ["adb_not_found"]);
});

test("createReport 输出统一结构", async () => {
  const commandSpec = buildAdbCommand("pull", {
    remote: "/remote/file.bin",
    local: "./file.bin"
  });
  const execution = await runMockCommand(commandSpec, "pull-success");
  const analysis = analyzeResult("pull", execution);
  const report = createReport("mock", commandSpec, execution, analysis);

  assert.equal(report.mode, "mock");
  assert.equal(path.basename(report.command[0]), "adb");
  assert.deepEqual(report.command.slice(1), ["pull", "/remote/file.bin", "./file.bin"]);
  assert.equal(report.analysis.deviceState, "unknown");
});
