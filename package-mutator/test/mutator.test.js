const test = require("node:test");
const assert = require("node:assert/strict");

const { inspectBuffer } = require("../src/inspect");
const { applyOperations, createPrng, sha256 } = require("../src/mutator");
const { validateSpec } = require("../src/spec");

test("overwrite 能修改指定字节", () => {
  const input = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04]);
  const operations = validateSpec(
    {
      operations: [
        {
          type: "overwrite",
          offset: 1,
          dataHex: "AABB"
        }
      ]
    },
    input.length
  );

  const result = applyOperations(input, operations);
  assert.deepEqual(Array.from(result.outputBuffer), [0x00, 0xaa, 0xbb, 0x03, 0x04]);
  assert.deepEqual(Array.from(input), [0x00, 0x01, 0x02, 0x03, 0x04]);
});

test("xor 和 fill 能正确处理范围字节", () => {
  const input = Buffer.from([0x0f, 0x0f, 0x0f, 0x0f]);
  const operations = validateSpec(
    {
      operations: [
        { type: "xor", offset: 0, length: 2, byteHex: "FF" },
        { type: "fill", offset: 2, length: 2, byteHex: "00" }
      ]
    },
    input.length
  );

  const result = applyOperations(input, operations);
  assert.deepEqual(Array.from(result.outputBuffer), [0xf0, 0xf0, 0x00, 0x00]);
});

test("random 操作在相同 seed 下可复现", () => {
  const input = Buffer.alloc(8, 0x00);
  const operations = validateSpec(
    {
      operations: [
        { type: "random", offset: 0, length: 8, seed: 42 }
      ]
    },
    input.length
  );

  const first = applyOperations(input, operations);
  const second = applyOperations(input, operations);
  assert.deepEqual(Array.from(first.outputBuffer), Array.from(second.outputBuffer));
});

test("validateSpec 会拒绝越界 spec", () => {
  assert.throws(
    () =>
      validateSpec(
        {
          operations: [
            { type: "fill", offset: 4, length: 2, byteHex: "AA" }
          ]
        },
        5
      ),
    /越界/
  );
});

test("inspectBuffer 输出十六进制预览", () => {
  const preview = inspectBuffer(Buffer.from("Hello world!"), 12);
  assert.match(preview, /48 65 6c 6c 6f/);
  assert.match(preview, /\|Hello world!\|/);
});

test("createPrng 与 sha256 可稳定工作", () => {
  const nextA = createPrng(1);
  const nextB = createPrng(1);
  const valuesA = Array.from({ length: 4 }, () => nextA());
  const valuesB = Array.from({ length: 4 }, () => nextB());
  assert.deepEqual(valuesA, valuesB);
  assert.equal(sha256(Buffer.from("abc")), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
