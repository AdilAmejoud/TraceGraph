const assert = require("node:assert/strict");
const { ethers, artifacts } = require("hardhat");

describe("TraceGraph foundation", function () {
  it("deploys with one administrator and prevents self-promotion", async function () {
    const [admin, visitor] = await ethers.getSigners();
    const app = await ethers.deployContract("TraceGraph");
    await app.waitForDeployment();
    const role = await app.DEFAULT_ADMIN_ROLE();
    assert.equal(await app.hasRole(role, admin.address), true);
    await assert.rejects(app.connect(visitor).grantRole(role, visitor.address), /AccessControlUnauthorizedAccount/);
    assert.equal(await app.hasRole(role, visitor.address), false);
    assert.equal(await app.VERSION(), "0.1.0");
    assert.equal(await app.MAX_ASSETS(), 64n);
    assert.equal(await app.MAX_RELATIONS(), 128n);
  });
  it("keeps future business calls out of the deployed ABI", async function () {
    const future = new ethers.Interface((await artifacts.readArtifact("ITraceGraph")).abi);
    const current = (await ethers.getContractFactory("TraceGraph")).interface;
    for (const name of ["registerAsset", "addComponent", "reportDefect", "createRecall"]) {
      assert.ok(future.hasFunction(name));
      assert.equal(current.hasFunction(name), false);
    }
  });
});
