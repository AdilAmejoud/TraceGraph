const assert = require("node:assert/strict");
const { ethers, artifacts } = require("hardhat");

describe("M2 · Assembly", function () {
  let app, maker, supplier, other, quality;
  const add = (parent, child, quantity = 1n) => app.connect(maker).addComponent(parent, child, quantity);
  const register = (id, kind, owner = maker) => app.connect(owner).registerAsset(id, kind, "A-" + id);

  beforeEach(async function () {
    [, maker, supplier, other, quality] = await ethers.getSigners();
    app = await ethers.deployContract("TraceGraph");
    await app.waitForDeployment();
    for (const [actor, role] of [[maker, 2], [supplier, 1], [other, 2], [quality, 3]]) {
      await app.registerActor(actor.address, "Atelier", role);
    }
    for (const id of [1, 2]) await register(id, 0, supplier);
    for (const id of [3, 4, 5]) await register(id, 1);
    for (const id of [6, 7, 8]) await register(id, 2);
  });

  async function reject(parent, child, quantity = 1, signer = maker, reason = "InvalidRelation") {
    const snapshot = async () => {
      const ids = await app.getAssetIds(0, 64);
      return Promise.all(ids.map(async id => [
        (await app.getComponents(id)).toArray(true), (await app.getParents(id)).toArray(true)
      ]));
    };
    const before = await snapshot();
    await assert.rejects(app.connect(signer).addComponent(parent, child, quantity), new RegExp(reason));
    assert.deepEqual(await snapshot(), before);
  }

  it("matches ITraceGraph and emits the exact relation once", async function () {
    const spec = new ethers.Interface((await artifacts.readArtifact("ITraceGraph")).abi);
    for (const name of ["addComponent", "getComponents", "getParents"]) {
      assert.equal(app.interface.getFunction(name).format("full"), spec.getFunction(name).format("full"));
    }
    assert.equal(app.interface.getEvent("ComponentAdded").format("full"), spec.getEvent("ComponentAdded").format("full"));
    const receipt = await (await add(6, 3, 2n)).wait();
    assert.equal(receipt.logs.length, 1);
    assert.deepEqual([...receipt.logs[0].args], [6n, 3n, 2n]);
    assert.deepEqual((await app.getComponents(6)).toArray(true), [[6n, 3n, 2n]]);
    assert.deepEqual((await app.getParents(3)).toArray(true), [[6n, 3n, 2n]]);
    await reject(6, 3, 9);
  });

  it("rejects missing IDs, invalid kinds, zero and self-links without changing either index", async function () {
    await assert.rejects(app.getComponents(99), /UnknownId/);
    await assert.rejects(app.getParents(0), /UnknownId/);
    await reject(99, 3, 1, maker, "UnknownId");
    await reject(6, 99, 1, maker, "UnknownId");
    await reject(6, 3, 0);
    await reject(6, 7);
    await reject(3, 3);
    await reject(1, 3, 1, supplier);
  });

  it("enforces ownership and live permissions even for direct calls", async function () {
    await register(9, 1, supplier);
    await reject(9, 1, 1, supplier);
    for (const signer of [other, supplier, quality]) await reject(6, 3, 1, signer);
    await app.setActorActive(maker.address, false);
    await reject(6, 3);
    await app.setActorActive(maker.address, true);
    await app.assignRole(maker.address, 3);
    await reject(6, 3);
    await app.assignRole(maker.address, 2);
    await add(6, 9);
  });

  it("rejects direct and indirect cycles while accepting converging paths and sparse IDs", async function () {
    await register(ethers.MaxUint256, 1);
    await add(3, 4);
    await reject(4, 3);
    await add(4, 5);
    await add(3, 5);
    await add(5, ethers.MaxUint256, ethers.MaxUint256);
    await reject(ethers.MaxUint256, 3);
    assert.equal((await app.getParents(ethers.MaxUint256))[0].quantity, ethers.MaxUint256);
  });

  it("traces only the vehicles that use each lot", async function () {
    for (const [p, c] of [[3,1],[4,1],[5,2],[6,3],[7,4],[8,5]]) await add(p, c);
    const vehicles = async id => {
      const batteries = await app.getParents(id);
      const paths = await Promise.all(batteries.map(b => app.getParents(b.parentId)));
      return paths.flat().map(r => r.parentId);
    };
    assert.deepEqual(await vehicles(1), [6n, 7n]);
    assert.deepEqual(await vehicles(2), [8n]);
  });

  it("measures the last allowed edge with 64 assets and rejects edge 129", async function () {
    this.timeout(120000);
    for (let id = 9; id <= 64; id++) await register(id, 1);
    const ids = [3, 4, 5, ...Array.from({ length: 56 }, (_, i) => i + 9)];
    let count = 0;
    for (let gap = 1; count < 127; gap++) {
      for (let i = 0; i + gap < ids.length && count < 127; i++) {
        await add(ids[i], ids[i + gap]);
        count++;
      }
    }
    const receipt = await (await add(6, 3)).wait();
    console.log("M2 · gas for edge 128 with 64 assets:", receipt.gasUsed.toString());
    assert.equal((await app.getParents(3)).length, 1);
    await reject(7, 3, 1, maker, "LimitExceeded");
  });
});
