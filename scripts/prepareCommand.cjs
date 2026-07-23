const { spawnSync } = require("node:child_process");

if (process.env.npm_command === "install") {
  process.exit(0);
}

// tsx가 소스를 그대로 실행합니다. tsc 빌드는 typecheck 명령에만 씁니다.
const prepare = spawnSync("npx", ["tsx", "scripts/preparePlaylist.ts"], {
  stdio: "inherit"
});
process.exit(prepare.status ?? 1);
