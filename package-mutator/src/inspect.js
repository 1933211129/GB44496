function inspectBuffer(buffer, limit = 64) {
  const safeLimit = Math.max(0, limit);
  const target = buffer.subarray(0, safeLimit);
  const lines = [];

  for (let offset = 0; offset < target.length; offset += 16) {
    const chunk = target.subarray(offset, offset + 16);
    const hex = Array.from(chunk, (byte) => byte.toString(16).padStart(2, "0")).join(" ");
    const ascii = Array.from(chunk, (byte) => (byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : ".")).join("");
    lines.push(`${offset.toString(16).padStart(8, "0")}  ${hex.padEnd(47, " ")}  |${ascii}|`);
  }

  return lines.join("\n");
}

module.exports = {
  inspectBuffer
};
