// Local demonstration only. Use a freshly deployed contract on the ephemeral chain.
const assert = require("node:assert/strict");
const { ethers } = require("ethers");
const { url } = require("../network.cjs");
const { abi } = require("../../artifacts/blockchain/contracts/TraceGraph.sol/TraceGraph.json");
const deployment = require("../../cache/local.json");

async function run() {
  const provider = new ethers.JsonRpcProvider(url);
  const { chainId } = await provider.getNetwork();
  assert.equal(chainId, BigInt(deployment.chainId));
  const supplier = await provider.getSigner(1);
  const app = new ethers.Contract(deployment.address, abi, await provider.getSigner(0));
  assert.equal(await app.VERSION(), "0.2.0");
  assert.equal((await app.getAssetIds(0,1)).length, 0, "Deploy a fresh contract for this demo");
  const actor = await (await app.registerActor(supplier.address, "Atlas Cellules", 1)).wait();
  assert.equal(actor.status,1);
  const registry = app.connect(supplier);
  const receipt = await (await registry.registerAsset(1,0,"B-001")).wait();
  assert.equal(receipt.status,1);
  const [event] = await app.queryFilter(app.filters.AssetRegistered(1,supplier.address), receipt.blockNumber, receipt.blockNumber);
  assert.equal(event.transactionHash, receipt.hash);
  assert.equal(event.args.kind, 0n);
  // Check the decoded revert reasons rather than treating any network error as a pass.
  for (const [call, expected] of [
    [() => registry.registerAsset.staticCall(1,0,"Duplicate"), "DuplicateId"],
    [() => registry.assignRole.staticCall(supplier.address,0), "AccessControlUnauthorizedAccount"]
  ]) {
    await assert.rejects(call, error => error.revert?.name === expected);
  }
  const fresh = new ethers.Contract(deployment.address, abi, provider);
  assert.deepEqual([...await fresh.getAssetIds(0,64)], [1n]);
  assert.equal((await fresh.getActor(supplier.address)).role, 1n);
  assert.equal((await fresh.getAsset(1)).name, "B-001");
  console.log({ contract: deployment.address, actorTx: actor.hash, assetTx: receipt.hash, block: receipt.blockNumber });
}
run().catch(error => { console.error(error); process.exitCode = 1; });
