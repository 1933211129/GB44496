function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function parseHexBuffer(value, fieldName) {
  if (typeof value !== "string" || value.length === 0 || value.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(value)) {
    throw new Error(`${fieldName} 必须是合法的偶数长度十六进制字符串`);
  }

  return Buffer.from(value, "hex");
}

function validateSpec(spec, inputLength) {
  if (!spec || typeof spec !== "object") {
    throw new Error("spec 必须是对象");
  }

  if (!Array.isArray(spec.operations) || spec.operations.length === 0) {
    throw new Error("spec.operations 必须是非空数组");
  }

  return spec.operations.map((operation, index) => {
    if (!operation || typeof operation !== "object") {
      throw new Error(`第 ${index + 1} 个操作必须是对象`);
    }

    if (!isNonNegativeInteger(operation.offset)) {
      throw new Error(`第 ${index + 1} 个操作的 offset 非法`);
    }

    switch (operation.type) {
      case "overwrite": {
        const data = parseHexBuffer(operation.dataHex, `第 ${index + 1} 个操作的 dataHex`);
        if (operation.offset + data.length > inputLength) {
          throw new Error(`第 ${index + 1} 个 overwrite 操作越界`);
        }
        return {
          ...operation,
          data
        };
      }
      case "xor":
      case "fill": {
        if (!isNonNegativeInteger(operation.length) || operation.length === 0) {
          throw new Error(`第 ${index + 1} 个 ${operation.type} 操作的 length 非法`);
        }

        const byteBuffer = parseHexBuffer(operation.byteHex, `第 ${index + 1} 个操作的 byteHex`);
        if (byteBuffer.length !== 1) {
          throw new Error(`第 ${index + 1} 个 ${operation.type} 操作的 byteHex 必须正好表示 1 个字节`);
        }

        if (operation.offset + operation.length > inputLength) {
          throw new Error(`第 ${index + 1} 个 ${operation.type} 操作越界`);
        }

        return {
          ...operation,
          byte: byteBuffer[0]
        };
      }
      case "random": {
        if (!isNonNegativeInteger(operation.length) || operation.length === 0) {
          throw new Error(`第 ${index + 1} 个 random 操作的 length 非法`);
        }
        if (!Number.isInteger(operation.seed)) {
          throw new Error(`第 ${index + 1} 个 random 操作的 seed 非法`);
        }
        if (operation.offset + operation.length > inputLength) {
          throw new Error(`第 ${index + 1} 个 random 操作越界`);
        }

        return {
          ...operation
        };
      }
      default:
        throw new Error(`第 ${index + 1} 个操作的 type 不支持: ${operation.type}`);
    }
  });
}

module.exports = {
  parseHexBuffer,
  validateSpec
};
