const { join } = require("node:path");

const projectRoot = join(__dirname, "..");

module.exports = {
  appId: "com.jxy.xiangqi.ai",
  productName: "jxy象棋AI",
  artifactName: "${productName} Setup ${version}.${ext}",
  directories: {
    output: "release"
  },
  files: ["dist/**/*"],
  extraResources: [
    {
      from: join(projectRoot, "engines"),
      to: "engines",
      filter: ["pikafish.exe", "pikafish.nnue"]
    }
  ],
  win: {
    target: "nsis",
    icon: "assets/icon.ico",
    signExecutable: false
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    shortcutName: "jxy象棋AI",
    uninstallDisplayName: "jxy象棋AI"
  }
};
