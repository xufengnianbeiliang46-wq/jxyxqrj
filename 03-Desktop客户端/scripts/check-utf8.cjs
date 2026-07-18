const { readdirSync, readFileSync, statSync } = require("node:fs");
const { join, relative } = require("node:path");
const { TextDecoder } = require("node:util");

const projectRoot = join(__dirname, "..");
const decoder = new TextDecoder("utf-8", { fatal: true });
const targetExtensions = new Set([
  ".json",
  ".js",
  ".cjs",
  ".mjs",
  ".ts",
  ".tsx",
  ".env",
  ".bat",
  ".cmd",
  ".ps1",
  ".log"
]);
const ignoredDirectories = new Set(["node_modules", "dist", "release", "out"]);
const invalidFiles = [];
let checkedCount = 0;

function getExtension(fileName) {
  const envMatch = fileName.match(/\.env(?:\..*)?$/);
  if (envMatch) {
    return ".env";
  }

  const index = fileName.lastIndexOf(".");
  return index === -1 ? "" : fileName.slice(index);
}

function walk(directory) {
  for (const entry of readdirSync(directory)) {
    if (ignoredDirectories.has(entry)) {
      continue;
    }

    const fullPath = join(directory, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (!stats.isFile() || !targetExtensions.has(getExtension(entry))) {
      continue;
    }

    checkedCount += 1;
    const bytes = readFileSync(fullPath);

    try {
      decoder.decode(bytes);
    } catch {
      invalidFiles.push(relative(projectRoot, fullPath));
    }
  }
}

walk(projectRoot);

if (invalidFiles.length > 0) {
  console.error("发现非 UTF-8 文件：");
  for (const file of invalidFiles) {
    console.error(`- ${file}`);
  }
  process.exit(1);
}

console.log(`UTF-8 检查通过：${checkedCount} 个开发配置/脚本文件均为有效 UTF-8。`);
console.log("中文输出自检：象棋 前端 后端 引擎 选择");
