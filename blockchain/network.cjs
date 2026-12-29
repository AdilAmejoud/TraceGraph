const { existsSync } = require("node:fs");
if (existsSync(".env")) process.loadEnvFile(".env");
const port = Number(process.env.GANACHE_PORT || 7545);
const chainId = Number(process.env.GANACHE_CHAIN_ID || 1337);
if (![port, chainId].every(n => Number.isSafeInteger(n) && n > 0) || port > 65535)
  throw new Error("Invalid local network configuration");
module.exports = { port, chainId, url: "http://127.0.0.1:" + port };
