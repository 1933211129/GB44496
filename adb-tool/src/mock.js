const SCENARIOS = {
  "devices-ok": {
    exitCode: 0,
    stdout: "List of devices attached\nemulator-5554\tdevice\n\n",
    stderr: ""
  },
  unauthorized: {
    exitCode: 0,
    stdout: "List of devices attached\n0123456789ABCDEF\tunauthorized\n\n",
    stderr: ""
  },
  offline: {
    exitCode: 0,
    stdout: "List of devices attached\nemulator-5554\toffline\n\n",
    stderr: ""
  },
  "password-required": {
    exitCode: 1,
    stdout: "",
    stderr: "password required for adb shell\n"
  },
  "pull-success": {
    exitCode: 0,
    stdout: "/remote/file.bin: 1 file pulled, 0 skipped. 1.2 MB/s (64 bytes in 0.001s)\n",
    stderr: ""
  },
  "push-success": {
    exitCode: 0,
    stdout: "sample.bin: 1 file pushed, 0 skipped. 2.0 MB/s (64 bytes in 0.001s)\n",
    stderr: ""
  },
  "shell-permission-denied": {
    exitCode: 1,
    stdout: "",
    stderr: "Permission denied\n"
  },
  "no-device": {
    exitCode: 1,
    stdout: "",
    stderr: "error: no devices/emulators found\n"
  }
};

async function runMockCommand(commandSpec, scenarioName) {
  const scenario = SCENARIOS[scenarioName];

  if (!scenario) {
    throw new Error(`未知的 mock 场景: ${scenarioName}`);
  }

  return {
    ok: scenario.exitCode === 0,
    exitCode: scenario.exitCode,
    stdout: scenario.stdout,
    stderr: scenario.stderr,
    mockScenario: scenarioName,
    commandSpec
  };
}

module.exports = {
  SCENARIOS,
  runMockCommand
};
