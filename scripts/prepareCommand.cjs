const { spawnSync } = require("node:child_process");

if (process.env.npm_command === "install") {
  process.exit(0);
}

const build = spawnSync("npm", ["run", "build:scripts"], { stdio: "inherit" });
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const prepare = spawnSync("node", ["dist/scripts/preparePlaylist.js"], { stdio: "inherit" });
process.exit(prepare.status ?? 1);
