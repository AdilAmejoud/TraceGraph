// Optional, local Ganache only. No seed or private key is needed.
const { ethers } = require("ethers");
const { url, chainId } = require("../network.cjs");
const { abi } = require("../../artifacts/blockchain/contracts/TraceGraph.sol/TraceGraph.json");
const deployment = require("../../cache/local.json");

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw new Error("Expected public addresses for a test admin and a test supplier");
  const [admin, supplier] = args.map(value => ethers.getAddress(value));
  if (admin === supplier || [admin,supplier].includes(ethers.ZeroAddress))
    throw new Error("Use two distinct nonzero addresses");
  const provider = new ethers.JsonRpcProvider(url);
  if (deployment.chainId !== chainId || (await provider.getNetwork()).chainId !== BigInt(chainId)
      || !(await provider.send("web3_clientVersion",[])).startsWith("Ganache/"))
    throw new Error("Expected the configured local Ganache instance");
  const deployer = await provider.getSigner(0);
  const app = new ethers.Contract(deployment.address, abi, deployer);
  if ((await app.VERSION()) !== "0.2.0") throw new Error("Deploy M1 first");
  for (const [address, name, role] of [[admin,"Admin démo",0],[supplier,"Fournisseur démo",1]]) {
    const existing = await app.queryFilter(app.filters.ActorRegistered(address));
    if (!existing.length) {
      await (await app.registerActor(address,name,role)).wait();
    }
    const actor = await app.getActor(address);
    if (!actor.active || actor.role !== BigInt(role)) throw new Error("Conflicting role for " + address);
    if ((await provider.getBalance(address)) < ethers.parseEther("0.1"))
      await (await deployer.sendTransaction({to:address, value:ethers.parseEther("1")})).wait();
    console.log(name, address);
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
