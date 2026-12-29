import { it, expect, vi, beforeAll, afterAll } from "vitest";
import { MaxUint256, ZeroAddress, type ContractTransactionReceipt } from "ethers";
import { allowed, message, parseAccount, parseId, parseName } from "./rules";
import { Role, type Actor } from "../../types";

beforeAll(() => vi.stubGlobal("__NETWORK__", { chainId: 1337 }));
afterAll(() => vi.unstubAllGlobals());

it("preserves uint256 precision and rejects unsafe form input", () => {
  expect(parseId(String(MaxUint256))).toBe(MaxUint256);
  for (const bad of ["0","-1","01","1e2","1.2",String(MaxUint256+1n)]) expect(() => parseId(bad)).toThrow();
  expect(parseName(" B-001 ")).toBe("B-001");
  for (const bad of ["  ","é".repeat(49)]) expect(() => parseName(bad)).toThrow();
  for (const bad of ["0x123",ZeroAddress]) expect(() => parseAccount(bad)).toThrow();
});

it("uses the permitted types for each active role", () => {
  const actor: Actor = { name: "Atlas", account: "0x0000000000000000000000000000000000000001",
    role: Role.SUPPLIER, active:true };
  expect(allowed(actor)).toEqual([0,1]);
  expect(allowed({...actor,role:Role.MANUFACTURER})).toEqual([1,2]);
  for (const role of [Role.ADMIN,Role.QUALITY]) expect(allowed({...actor,role})).toEqual([]);
  expect(allowed({...actor,active:false})).toEqual([]);
  expect(allowed()).toEqual([]);
});

it("waits for successful receipts and translates wallet errors", async () => {
  const { confirmed } = await import("./useRegistry");
  const receipt = (status: number) => ({ status, hash: "fixture" }) as ContractTransactionReceipt;
  await expect(confirmed({wait: async () => null})).rejects.toThrow();
  await expect(confirmed({wait: async () => receipt(0)})).rejects.toThrow();
  expect(await confirmed({wait: async () => receipt(1)})).toBe("fixture");
  expect(message({code:4001})).toContain("refusée");
  expect(message({revert:{name:"DuplicateId"}})).toContain("déjà utilisé");
});

it("disallows wallet operations in simulation", async () => {
  vi.resetModules();
  vi.stubEnv("VITE_USE_MOCKS","true");
  try {
    const { writeContract, getReader } = await import("../../web3");
    await expect(writeContract()).rejects.toThrow("lecture seule");
    expect((await (await getReader()).getAsset(1n)).name).toBe("LOT-01");
  } finally { vi.unstubAllEnvs(); vi.resetModules(); }
});
