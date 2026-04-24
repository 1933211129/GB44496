const fs = require("node:fs/promises");
const path = require("node:path");

function createReport(mode, commandSpec, executionResult, analysis) {
  return {
    ok: executionResult.ok,
    mode,
    command: [commandSpec.command, ...commandSpec.args],
    exitCode: executionResult.exitCode,
    stdout: executionResult.stdout,
    stderr: executionResult.stderr,
    analysis,
    timestamp: new Date().toISOString()
  };
}

async function writeReport(filePath, report) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
}

module.exports = {
  createReport,
  writeReport
};
