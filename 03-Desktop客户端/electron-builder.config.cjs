module.exports = {
  appId: "com.jxy.xiangqi.ai",
  productName: "jxy象棋AI",
  directories: {
    output: "release"
  },
  files: ["dist/**/*"],
  extraResources: [
    {
      from: "../engines",
      to: "engines",
      filter: ["pikafish.exe"]
    }
  ],
  win: {
    target: "nsis"
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true
  }
};
