const assert = require("node:assert/strict");
const { ethers, artifacts } = require("hardhat");

describe("M1 identity and industrial registry", function () {
  let app, admin, supplier, maker, quality, visitor;
  const add = (user, role) => app.registerActor(user.address, "Atelier", role);
  async function event(tx, name, args) {
    const receipt = await (await tx).wait();
    const log = receipt.logs.find(item => item.fragment?.name === name);
    assert.deepEqual([...log.args], args);
  }
  beforeEach(async function () {
    [admin, supplier, maker, quality, visitor] = await ethers.getSigners();
    app = await ethers.deployContract("TraceGraph");
    await app.waitForDeployment();
    await add(supplier, 1);
    await add(maker, 2);
    await add(quality, 3);
  });

  it("matches the shared selectors, tuple layouts and event topics", async function () {
    const spec = new ethers.Interface((await artifacts.readArtifact("ITraceGraph")).abi);
    for (const name of ["registerActor","getActor","assignRole","setActorActive","registerAsset","getAsset","getAssetIds"])
      assert.equal(app.interface.getFunction(name).format("full"), spec.getFunction(name).format("full"));
    for (const name of ["ActorRegistered","RoleAssigned","ActorStatusChanged","AssetRegistered"])
      assert.equal(app.interface.getEvent(name).format("full"), spec.getEvent(name).format("full"));
  });

  it("registers the deployer, rejects invalid, duplicate and unauthorized actors", async function () {
    assert.equal((await app.getActor(admin.address)).role, 0n);
    await assert.rejects(app.getActor(visitor.address), /UnknownActor/);
    await assert.rejects(add(supplier, 0), /DuplicateActor/);
    await assert.rejects(app.registerActor(ethers.ZeroAddress,"A",1), /InvalidAccount/);
    await assert.rejects(app.registerActor(visitor.address,"  ",1), /InvalidName/);
    await assert.rejects(app.connect(visitor).registerActor(visitor.address,"A",0), /UnauthorizedAccount/);
    await event(add(visitor, 1), "ActorRegistered", [visitor.address,1n]);
  });

  it("keeps inactive actors powerless until explicitly reactivated", async function () {
    const address = supplier.address;
    await event(app.setActorActive(address,false), "ActorStatusChanged", [address,false]);
    assert.equal(await app.hasRole(await app.SUPPLIER_ROLE(),address), false);
    await event(app.assignRole(address,2), "RoleAssigned", [address,2n]);
    assert.equal(await app.hasRole(await app.MANUFACTURER_ROLE(),address), false);
    await assert.rejects(app.connect(supplier).registerAsset(1,1,"BAT"), /AssetForbidden/);
    await app.setActorActive(address,true);
    assert.equal(await app.hasRole(await app.MANUFACTURER_ROLE(),address), true);
    await app.assignRole(address,3);
    assert.equal(await app.hasRole(await app.MANUFACTURER_ROLE(),address), false);
    assert.equal(await app.hasRole(await app.QUALITY_ROLE(),address), true);
  });

  it("blocks standalone role edits, self-promotion and loss of the last admin", async function () {
    const role = await app.DEFAULT_ADMIN_ROLE();
    await assert.rejects(app.connect(supplier).assignRole(supplier.address,0), /UnauthorizedAccount/);
    await assert.rejects(app.connect(quality).setActorActive(admin.address,false), /UnauthorizedAccount/);
    await assert.rejects(app.grantRole(role,visitor.address), /UseActorRegistry/);
    await assert.rejects(app.revokeRole(role,admin.address), /UseActorRegistry/);
    await assert.rejects(app.renounceRole(role,admin.address), /UseActorRegistry/);
    await assert.rejects(app.assignRole(admin.address,1), /SelfAdministration/);
    await assert.rejects(app.setActorActive(admin.address,false), /SelfAdministration/);
    assert.equal(await app.hasRole(role,admin.address), true);
    assert.equal(await app.hasRole(role,supplier.address), false);
  });

  it("enforces type permissions and records author, date and event", async function () {
    await event(app.connect(supplier).registerAsset(7,0,"B-001"), "AssetRegistered", [7n,supplier.address,0n]);
    const asset = await app.getAsset(7);
    assert.equal(asset.owner,supplier.address);
    assert.equal(asset.createdAt, BigInt((await ethers.provider.getBlock("latest")).timestamp));
    await app.connect(supplier).registerAsset(8,1,"Cellule");
    await app.connect(maker).registerAsset(9,1,"Batterie");
    await app.connect(maker).registerAsset(10,2,"Véhicule");
    for (const [user,kind] of [[maker,0],[supplier,2],[admin,1],[quality,1],[visitor,0]])
      await assert.rejects(app.connect(user).registerAsset(42,kind,"X"), /AssetForbidden/);
    await assert.rejects(app.getAsset(42), /UnknownId/);
  });

  it("never changes the original or its index after a rejected registration", async function () {
    const registry = app.connect(supplier);
    await registry.registerAsset(1,0,"B-001");
    await assert.rejects(registry.registerAsset(0,0,"X"), /InvalidId/);
    await assert.rejects(registry.registerAsset(2,0,"é".repeat(49)), /InvalidName/);
    await assert.rejects(registry.registerAsset(2,3,"X"));
    await assert.rejects(app.connect(maker).registerAsset(1,2,"Y"), /DuplicateId/);
    assert.equal((await app.getAsset(1)).name,"B-001");
    assert.deepEqual([...await app.getAssetIds(0,64)], [1n]);
  });

  it("bounds the registry and handles partial pages and huge offsets", async function () {
    for (let i=1; i<=64; i++) await app.connect(supplier).registerAsset(i,0,"Lot");
    await assert.rejects(app.connect(supplier).registerAsset(65,0,"Lot"), /LimitExceeded/);
    for (const limit of [0,65]) await assert.rejects(app.getAssetIds(0,limit), /LimitExceeded/);
    assert.deepEqual([...await app.getAssetIds(62,5)], [63n,64n]);
    assert.equal((await app.getAssetIds(ethers.MaxUint256,5)).length, 0);
  });
});
