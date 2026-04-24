const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const cliPath = path.join(__dirname, "..", "src", "cli.js");

test("CLI mutate 能写出输出文件和报告", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "package-mutator-"));
  const inputPath = path.join(tempDir, "good.bin");
  const outputPath = path.join(tempDir, "bad.bin");
  const reportPath = path.join(tempDir, "report.json");
  const specPath = path.join(tempDir, "spec.json");

  await fs.writeFile(inputPath, Buffer.from([0x00, 0x01, 0x02, 0x03]));
  await fs.writeFile(
    specPath,
    JSON.stringify(
      {
        operations: [
          { type: "overwrite", offset: 1, dataHex: "AABB" }
        ]
      },
      null,
      2
    )
  );

  const result = spawnSync(process.execPath, [cliPath, "mutate", "--input", inputPath, "--output", outputPath, "--spec", specPath, "--report", reportPath], {
    encoding: "utf8"
  });

  assert.equal(result.status, 0);
  const output = await fs.readFile(outputPath);
  const report = JSON.parse(await fs.readFile(reportPath, "utf8"));
  assert.deepEqual(Array.from(output), [0x00, 0xaa, 0xbb, 0x03]);
  assert.equal(report.changedRanges[0].type, "overwrite");
});

test("CLI inspect 能输出预览", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "package-mutator-"));
  const inputPath = path.join(tempDir, "sample.bin");
  await fs.writeFile(inputPath, Buffer.from("Hello"));

  const result = spawnSync(process.execPath, [cliPath, "inspect", "--input", inputPath, "--limit", "5"], {
    encoding: "utf8"
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /\|Hello\|/);
});

test("CLI mutate 在 spec 越界时失败且不写出输出文件", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "package-mutator-"));
  const inputPath = path.join(tempDir, "good.bin");
  const outputPath = path.join(tempDir, "bad.bin");
  const specPath = path.join(tempDir, "spec.json");

  await fs.writeFile(inputPath, Buffer.from([0x00, 0x01, 0x02]));
  await fs.writeFile(
    specPath,
    JSON.stringify({
      operations: [
        { type: "fill", offset: 2, length: 2, byteHex: "FF" }
      ]
    })
  );

  const result = spawnSync(process.execPath, [cliPath, "mutate", "--input", inputPath, "--output", outputPath, "--spec", specPath], {
    encoding: "utf8"
  });

  assert.equal(result.status, 1);
  await assert.rejects(() => fs.access(outputPath));
});
