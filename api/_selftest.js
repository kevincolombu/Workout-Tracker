const fs = require("fs"), path = require("path"), crypto = require("crypto");
const FILES = { beam: fs.readFileSync(path.join(__dirname, "_t/beam.bin")), sideways: fs.readFileSync(path.join(__dirname, "_t/sideways.bin")), digital: fs.readFileSync(path.join(__dirname, "_t/digital.bin")) };
module.exports = async (q, read) => {
  const key = Buffer.from(q.selftest, "base64url"), out = {};
  const names = q.only ? [q.only] : Object.keys(FILES);
  await Promise.all(names.map(async n => {
    const b = FILES[n], d = crypto.createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
    d.setAuthTag(b.subarray(b.length - 16));
    const img = Buffer.concat([d.update(b.subarray(12, b.length - 16)), d.final()]);
    const t = Date.now();
    try { out[n] = { ...(await read("data:image/jpeg;base64," + img.toString("base64"), q.model)), ms: Date.now() - t }; } catch (e) { out[n] = { error: String(e.message || e) }; }
  }));
  return out;
};
