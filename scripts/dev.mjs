// 화면(vite, 5173)과 백엔드(backend/, 8787)를 함께 켠다. 화면의 /api 요청은 vite 가 백엔드로 넘긴다.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

if (!existsSync("backend/node_modules") || !existsSync("backend/.env")) {
  console.error("처음이면 먼저 npm run setup 을 실행해 주세요. (윈도우는 npm.cmd run setup)");
  process.exit(1);
}

const procs = [
  spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--strictPort"], { stdio: "inherit" }),
  spawn(process.execPath, ["--env-file=.env", "--watch", "src/server.ts"], { cwd: "backend", stdio: "inherit" }),
];
let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const p of procs) p.kill("SIGTERM");
};
// 한쪽이 꺼지면 반쪽만 도는 화면이 남지 않게 함께 끈다.
for (const p of procs) p.on("exit", code => stop(code ?? 1));
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
