#!/usr/bin/env node

const path = require("path");
const { spawnSync } = require("child_process");

const root = process.cwd();

const isWindows = process.platform === "win32";

function quote(arg) {
  return /\s/.test(arg) ? `"${arg}"` : arg;
}

function run(command, args) {
  const result = isWindows
    ? spawnSync([command, ...args].map(quote).join(" "), { cwd: root, stdio: "inherit", shell: true })
    : spawnSync(command, args, { cwd: root, stdio: "inherit" });
  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("npx", ["expo", "prebuild", "--platform", "android"]);

const gradlew =
  process.platform === "win32"
    ? path.join(root, "android", "gradlew.bat")
    : path.join(root, "android", "gradlew");
run(gradlew, ["-p", path.join(root, "android"), "assembleDebug"]);

console.log("\nAPK: android/app/build/outputs/apk/debug/app-debug.apk");
