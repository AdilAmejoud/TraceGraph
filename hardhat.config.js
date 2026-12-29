require("@nomicfoundation/hardhat-ethers");
const { subtask } = require("hardhat/config");
const { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } = require("hardhat/builtin-tasks/task-names");
const { chainId, url } = require("./blockchain/network.cjs");

// Use the compiler locked by npm, including on a machine without internet.
subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD).setAction(async ({ solcVersion }, _, next) => {
  if (solcVersion !== "0.8.28") return next();
  return { compilerPath: require.resolve("solc/soljson.js"), isSolcJs: true,
    version: solcVersion, longVersion: require("solc").version() };
});
module.exports = {
  solidity: { version: "0.8.28", settings: { evmVersion: "shanghai", optimizer: { enabled: true, runs: 200 } } },
  paths: { sources: "./blockchain/contracts", tests: "./blockchain/test" },
  networks: { ganache: { url, chainId } }
};
