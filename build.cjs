const fs = require("node:fs");
require("esbuild").buildSync({
  entryPoints: ["server.cjs"],
  platform: "node",
  target: "node24",
  bundle: true,
  outfile: "dist/app.js",
  external: ["supports-color"],
});
fs.cpSync("public", "dist/public", { recursive: true });
fs.copyFileSync("google-login.json", "dist/google-login.json");
