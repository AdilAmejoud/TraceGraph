import { describe, it, expect, vi } from "vitest";
import { Contract, Interface } from "ethers";
import { mockReader } from "./mocks/reader";
import { abi } from "../../artifacts/blockchain/contracts/shared/ITraceGraph.sol/ITraceGraph.json";
import { abi as current } from "../../artifacts/blockchain/contracts/TraceGraph.sol/TraceGraph.json";
import { AssetType } from "./types";

describe("shared integration", () => {
  it("encodes a mock asset with the compiled tuple", async () => {
    const api = new Interface(abi);
    const data = api.encodeFunctionResult("getAsset", [await mockReader.getAsset(1n)]);
    const [asset] = api.decodeFunctionResult("getAsset", data);
    expect(asset.kind).toBe(BigInt(AssetType.LOT));
    expect(asset.name).toBe("LOT-01");
    for (const method of Object.keys(mockReader)) expect(api.hasFunction(method)).toBe(true);
  });
  it("distinguishes a shared lot from an independent one", async () => {
    expect((await mockReader.getParents(1n)).map(e => e.parentId)).toEqual([3n,4n]);
    expect((await mockReader.getComponents(5n))[0].childId).toBe(2n);
    expect(await mockReader.getAssetIds(6n, 5n)).toEqual([7n,8n]);
    await expect(mockReader.getAsset(0n)).rejects.toThrow("UnknownId");
  });
  it("rejects a different chain and never substitutes mocks for missing methods", async () => {
    vi.stubGlobal("__NETWORK__", { chainId: 1337 });
    const { createReader, checkNetwork } = await import("./web3");
    expect(() => checkNetwork(1n)).toThrow("1337");
    const reader = createReader(new Contract("0x0000000000000000000000000000000000000001", current));
    await expect(reader.getDefectsByAsset(1n)).rejects.toThrow("indisponible");
    vi.unstubAllGlobals();
  });
});
