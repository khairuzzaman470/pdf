const fs = require("fs");

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (e) {
    if (e && e.code === "ENOENT") return;
    throw e;
  }
}

module.exports = { safeUnlink };
