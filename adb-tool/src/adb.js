const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function isExecutable(filePath) {
  try {
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function findInPath(commandName) {
  const pathValue = process.env.PATH || "";
  const segments = pathValue.split(path.delimiter).filter(Boolean);

  for (const segment of segments) {
    const candidate = path.join(segment, commandName);
    if (isExecutable(candidate)) {
      return candidate;
    }
  }

  return null;
}

function resolveAdbBinary() {
  const homeDirectory = os.homedir();
  const candidates = [
    process.env.ADB_PATH,
    findInPath("adb"),
    "/opt/homebrew/bin/adb",
    "/usr/local/bin/adb",
    path.join(homeDirectory, "Library", "Android", "sdk", "platform-tools", "adb"),
    path.join(homeDirectory, "Android", "Sdk", "platform-tools", "adb"),
    "/opt/homebrew/lib/node_modules/@binkit/android-platform-tools-darwin-arm64/vendor/adb"
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (isExecutable(candidate)) {
      return candidate;
    }
  }

  return "adb";
}

function buildAdbCommand(subcommand, options) {
  const args = [];

  if (options.serial) {
    args.push("-s", options.serial);
  }

  switch (subcommand) {
    case "devices":
      args.push("devices");
      break;
    case "shell":
      if (!options.cmd) {
        throw new Error("shell 子命令需要 --cmd 参数");
      }
      args.push("shell", options.cmd);
      break;
    case "pull":
      if (!options.remote || !options.local) {
        throw new Error("pull 子命令需要 --remote 和 --local 参数");
      }
      args.push("pull", options.remote, options.local);
      break;
    case "push":
      if (!options.remote || !options.local) {
        throw new Error("push 子命令需要 --local 和 --remote 参数");
      }
      args.push("push", options.local, options.remote);
      break;
    default:
      throw new Error(`不支持的子命令: ${subcommand}`);
  }

  return {
    command: resolveAdbBinary(),
    args
  };
}

function runRealCommand(commandSpec) {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;

    const child = spawn(commandSpec.command, commandSpec.args, {
      stdio: ["ignore", "pipe", "pipe"]
    });

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      if (settled) {
        return;
      }

      settled = true;
      resolve({
        ok: false,
        exitCode: null,
        stdout,
        stderr: error.code === "ENOENT" ? "Command not found: adb" : error.message,
        spawnError: error.code || "SPAWN_ERROR"
      });
    });

    child.on("close", (exitCode) => {
      if (settled) {
        return;
      }

      settled = true;
      resolve({
        ok: exitCode === 0,
        exitCode,
        stdout,
        stderr
      });
    });
  });
}

module.exports = {
  buildAdbCommand,
  resolveAdbBinary,
  runRealCommand
};
