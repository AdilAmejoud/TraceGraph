// Run once on a fresh local deployment. No keys or external network required.
const assert = require("node:assert/strict");
const { ethers } = require("ethers");
const { url, chainId } = require("../network.cjs");
const { abi } = require("../../artifacts/blockchain/contracts/TraceGraph.sol/TraceGraph.json");
const deployment = require("../../cache/local.json");

async function run() {
  const provider = new ethers.JsonRpcProvider(url);
  try {
    assert.equal((await provider.getNetwork()).chainId, BigInt(chainId));
    assert.equal(deployment.chainId, chainId);
    const admin = await provider.getSigner(0);
    const supplier = await provider.getSigner(1);
    const maker = await provider.getSigner(2);
    const app = new ethers.Contract(deployment.address, abi, admin);
    assert.equal((await app.getAssetIds(0n, 1n)).length, 0, "Déployer un contrat neuf pour cette démo");
    assert.equal(await app.hasRole(await app.DEFAULT_ADMIN_ROLE(), admin.address), true);
    const wallet = process.argv[2] ? ethers.getAddress(process.argv[2]) : maker.address;
    assert.ok(wallet !== admin.address && wallet !== supplier.address && wallet !== ethers.ZeroAddress);
    await (await app.registerActor(supplier.address, "Atlas Cellules", 1)).wait();
    await (await app.registerActor(wallet, "Atelier automobile", 2)).wait();
    for (const [id, name] of [[1, "LOT-01"], [2, "LOT-02"]]) {
      await (await app.connect(supplier).registerAsset(id, 0, name)).wait();
    }
    if (wallet !== maker.address) {
      console.log("Compte fabricant inscrit. Créer les batteries et véhicules via Registre.", wallet);
      return;
    }
    for (const id of [3, 4, 5, 6, 7, 8]) {
      const name = id < 6 ? "BAT-0" + (id - 2) : "VEH-0" + (id - 5);
      await (await app.connect(maker).registerAsset(id, id < 6 ? 1 : 2, name)).wait();
    }
    const assembly = app.connect(maker);
    for (const [parent, child] of [[3,1],[4,1],[5,2],[6,3],[7,4],[8,5]]) {
      const receipt = await (await assembly.addComponent(parent, child, 1)).wait();
      assert.equal(receipt.status, 1);
      const event = receipt.logs.find(log => log.fragment?.name === "ComponentAdded");
      assert.deepEqual([...event.args], [BigInt(parent), BigInt(child), 1n]);
      const direct = await app.getComponents(parent);
      assert.deepEqual(direct.toArray(true), [[BigInt(parent), BigInt(child), 1n]]);
      const reverse = await app.getParents(child);
      assert.ok(reverse.some(r => r.parentId === BigInt(parent) && r.quantity === 1n));
      console.log(parent, "→", child, receipt.hash, "gas", receipt.gasUsed.toString());
    }
    for (const [lot, expected] of [[1, [6n, 7n]], [2, [8n]]]) {
      const batteries = await app.getParents(lot);
      const vehicles = await Promise.all(batteries.map(b => app.getParents(b.parentId)));
      const ids = vehicles.flat().map(r => r.parentId);
      assert.deepEqual(ids, expected);
      console.log("Lot", lot, "→ véhicules", ids.map(String).join(", "));
    }
    await assert.rejects(assembly.addComponent.staticCall(6, 3, 1), e => e.revert?.name === "InvalidRelation");
    console.log("Doublon refusé. Contrat", deployment.address);
  } finally {
    provider.destroy();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
