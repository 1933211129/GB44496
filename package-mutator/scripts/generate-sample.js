#!/usr/bin/env node

const fs = require("node:fs/promises");
const path = require("node:path");

async function main() {
  const outputPath = path.join(__dirname, "..", "examples", "sample-good.bin");
  const bytes = [];

  for (let index = 0; index < 256; index += 1) {
    bytes.push(index);
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, Buffer.from(bytes));
  console.log(`示例文件已生成: ${outputPath}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
