const crypto = require("node:crypto");

function createPrng(seed) {
  let state = (seed >>> 0) || 1;

  return function nextByte() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) & 0xff;
  };
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function applyOperations(inputBuffer, operations) {
  const outputBuffer = Buffer.from(inputBuffer);
  const changedRanges = [];

  for (const operation of operations) {
    switch (operation.type) {
      case "overwrite":
        operation.data.copy(outputBuffer, operation.offset);
        changedRanges.push({
          offset: operation.offset,
          length: operation.data.length,
          type: "overwrite"
        });
        break;
      case "xor":
        for (let index = 0; index < operation.length; index += 1) {
          outputBuffer[operation.offset + index] ^= operation.byte;
        }
        changedRanges.push({
          offset: operation.offset,
          length: operation.length,
          type: "xor"
        });
        break;
      case "fill":
        outputBuffer.fill(operation.byte, operation.offset, operation.offset + operation.length);
        changedRanges.push({
          offset: operation.offset,
          length: operation.length,
          type: "fill"
        });
        break;
      case "random": {
        const nextByte = createPrng(operation.seed);
        for (let index = 0; index < operation.length; index += 1) {
          outputBuffer[operation.offset + index] = nextByte();
        }
        changedRanges.push({
          offset: operation.offset,
          length: operation.length,
          type: "random"
        });
        break;
      }
      default:
        throw new Error(`不支持的操作类型: ${operation.type}`);
    }
  }

  return {
    outputBuffer,
    changedRanges,
    inputSha256: sha256(inputBuffer),
    outputSha256: sha256(outputBuffer)
  };
}

function createMutationReport(inputPath, outputPath, inputBuffer, outputBuffer, changedRanges) {
  return {
    inputPath,
    outputPath,
    inputSize: inputBuffer.length,
    outputSize: outputBuffer.length,
    inputSha256: sha256(inputBuffer),
    outputSha256: sha256(outputBuffer),
    changedRanges,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  applyOperations,
  createMutationReport,
  createPrng,
  sha256
};
