import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextCli = require.resolve("next/dist/bin/next");
const child = spawn(
  process.execPath,
  [nextCli, "dev", "--port", "4001"],
  {
    stdio: "inherit",
    env: { ...process.env, DRIX_MARKETING_DEV: "1" }
  }
);

child.on("error", error => {
  console.error("Unable to start the DRIX marketing development server:", error);
  process.exitCode = 1;
});
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exitCode = code ?? 1;
});
