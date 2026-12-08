// Builds meeting-screen/meeting.html: one file, no internet, opens from file:// on Mac and Windows.
const fs = require("node:fs");
const path = require("node:path");
const SRC = path.join(__dirname, "src");
const LIVE_SRC = path.join(__dirname, "..", "live", "src");
const readFrom = (dir, f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n");
const read = (f) => readFrom(SRC, f);
const readLive = (f) => readFrom(LIVE_SRC, f);

// live = false: meeting.html (reads meeting.js from the reel folder)
// live = true:  live/live.html (served by live/server.js, which fills in __EDITZ_TOKEN__)
function build({ live = false } = {}) {
  const parts = {
    "/*INLINE_CSS*/": read("meeting.css"),
    "/*LIVE_CSS*/": live ? readLive("live.css") : "",
    "<!--LIVE_SLOT-->": live ? readLive("live.html") : "",
    "<!--LIVE_CONFIG-->": live ? '<script>window.EDITZ_LIVE = { token: "__EDITZ_TOKEN__" };</script>' : "",
    "//INLINE_CORE": read("core.js"),
    "//INLINE_UI": read("ui.js"),
    "<!--LIVE_SCRIPT-->": live ? "<script>\n" + readLive("live.js").trimEnd() + "\n</script>" : "",
  };
  let html = read("template.html");
  for (const [marker, body] of Object.entries(parts)) {
    const isJsOrCss = marker.startsWith("/") || marker.startsWith("//");
    if (isJsOrCss && /<\/(script|style)/i.test(body)) throw new Error(marker + " has a closing tag inside");
    if (!html.includes(marker)) throw new Error("marker missing: " + marker);
    html = html.split(marker).join(body.trimEnd());
  }
  return "<!-- Built by meeting-screen/build.js. Edit src/ files, then: npm run build -->\n" + html;
}

if (require.main === module) {
  const outs = [[path.join(__dirname, "meeting.html"), build()], [path.join(__dirname, "..", "live", "live.html"), build({ live: true })]];
  for (const [out, html] of outs) {
    fs.writeFileSync(out, html);
    console.log("✅ " + path.relative(process.cwd(), out) + " (" + fs.statSync(out).size + " bytes)");
  }
}
module.exports = { build };
