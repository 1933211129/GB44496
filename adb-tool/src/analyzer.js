function parseDevices(stdout) {
  const lines = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !line.startsWith("List of devices attached"));

  return lines
    .map((line) => {
      const match = line.match(/^([^\s]+)\s+([^\s]+)$/);
      if (!match) {
        return null;
      }

      return {
        serial: match[1],
        state: match[2]
      };
    })
    .filter(Boolean);
}

function analyzeResult(subcommand, executionResult) {
  const text = `${executionResult.stdout}\n${executionResult.stderr}`.toLowerCase();
  const matchedSignals = [];
  let deviceState = "unknown";
  let devices = [];

  if (executionResult.spawnError === "ENOENT" || text.includes("command not found")) {
    matchedSignals.push("adb_not_found");
    deviceState = "not_found";
  }

  if (text.includes("unauthorized")) {
    matchedSignals.push("unauthorized");
    deviceState = "unauthorized";
  }

  if (text.includes("offline")) {
    matchedSignals.push("offline");
    deviceState = "offline";
  }

  if (text.includes("no devices/emulators found") || text.includes("device not found")) {
    matchedSignals.push("not_found");
    deviceState = "not_found";
  }

  if (text.includes("password required") || /\bpassword:\b/.test(text) || /\bpassword required\b/.test(text)) {
    matchedSignals.push("password_required");
  }

  if (text.includes("permission denied")) {
    matchedSignals.push("permission_denied");
  }

  if (text.includes("cannot connect to daemon")) {
    matchedSignals.push("daemon_connect_failed");
  }

  if (text.includes("failed to start daemon") || text.includes("didn't ack")) {
    matchedSignals.push("daemon_start_failed");
  }

  if (subcommand === "devices") {
    devices = parseDevices(executionResult.stdout);

    if (devices.length === 0 && executionResult.exitCode === 0 && deviceState === "unknown") {
      deviceState = "no_devices";
      matchedSignals.push("no_devices");
    }

    if (devices.length > 0 && deviceState === "unknown") {
      deviceState = devices[0].state;
    }
  }

  return {
    deviceState,
    passwordRequired: matchedSignals.includes("password_required"),
    matchedSignals,
    devices
  };
}

module.exports = {
  analyzeResult,
  parseDevices
};
