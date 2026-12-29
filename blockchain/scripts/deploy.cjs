const { ethers } = require("hardhat");
const { writeFileSync, mkdirSync } = require("node:fs");
const { chainId } = require("../network.cjs");

async function deploy() {
  if ((await ethers.provider.getNetwork()).chainId !== BigInt(chainId))
    throw new Error("Unexpected network");
  const contract = await ethers.deployContract("TraceGraph");
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  const version = await contract.VERSION();
  mkdirSync("cache", { recursive: true });
  writeFileSync("cache/local.json", JSON.stringify({ address, chainId, version }));
  console.log({ address, chainId, version });
}
deploy().catch(error => { console.error(error); process.exitCode = 1; });
