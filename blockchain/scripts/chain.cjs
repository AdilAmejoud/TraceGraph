const { port, chainId, url } = require("../network.cjs");
const server = require("ganache").server({
  chain: { chainId, hardfork: "shanghai" }, logging: { quiet: true }
});
server.listen(port, "127.0.0.1").then(() => {
  console.log("Ganache", url, "chain ID", chainId, "(ephemeral)");
}).catch(error => { console.error(error.message); process.exitCode = 1; });
