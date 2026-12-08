// The live server only talks to this computer's own browser tab.
const crypto = require("node:crypto");

const hostOk = (host, port) => host === `127.0.0.1:${port}` || host === `localhost:${port}`;
const originOk = (origin, port) => !origin || origin === `http://127.0.0.1:${port}` || origin === `http://localhost:${port}`;
const newToken = () => crypto.randomBytes(24).toString("hex");
function tokenOk(expected, got) {
  if (typeof got !== "string" || !got || got.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}
module.exports = { hostOk, originOk, newToken, tokenOk };
