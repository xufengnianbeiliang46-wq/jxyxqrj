const { cpSync, existsSync, mkdirSync, rmSync } = require("node:fs");
const { join } = require("node:path");

const desktopRoot = join(__dirname, "..");
const frontendDist = join(desktopRoot, "..", "04-Frontend前端", "dist");
const rendererDist = join(desktopRoot, "dist", "renderer");

if (!existsSync(frontendDist)) {
  throw new Error(`Frontend build output not found: ${frontendDist}`);
}

rmSync(rendererDist, { recursive: true, force: true });
mkdirSync(join(desktopRoot, "dist"), { recursive: true });
cpSync(frontendDist, rendererDist, { recursive: true });
