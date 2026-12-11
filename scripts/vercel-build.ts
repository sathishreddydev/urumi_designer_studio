import { spawnSync } from "node:child_process";

function runNpmScript(...args: string[]) {
  const command = process.platform === "win32" ? "npm.cmd" : "npm";
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (process.env.VERCEL_ENV === "production") {
  runNpmScript("run", "db:migrate:tenants");
} else {
  console.log("Skipping tenant migrations for non-production Vercel deployment.");
}

runNpmScript("run", "build");
