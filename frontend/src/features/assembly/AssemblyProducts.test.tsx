import { beforeEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MaxUint256 } from "ethers";
import { AssetType, Role, type Actor } from "../../types";
import { fixture, mockReader } from "../../mocks/reader";
import { AssemblyProducts } from "./AssemblyProducts";
import { addComponent, assemblyTotals, availableChildren, canAssemble, quantityOf, transactionError } from "./assemblyApi";

const wallet = vi.hoisted(() => ({ write: vi.fn() }));
vi.mock("../../web3", () => ({ writeContract: wallet.write, simulated: false }));
vi.mock("../identity/useRegistry", () => ({
  useRegistry: () => ({ assets: fixture.nodes, actors: [maker], actor: maker })
}));
const maker: Actor = { account: fixture.nodes[5].owner, name: "Atelier", active: true, role: Role.MANUFACTURER };

beforeEach(() => wallet.write.mockReset());

it("renders products and manufactured components from the shared assets", () => {
  const html = renderToStaticMarkup(<AssemblyProducts account={maker.account}/>);
  expect(html).toContain("VEH-01");
  expect(html).toContain("BAT-01");
  expect(html).not.toContain("LOT-01");
});

it("counts each relation once and filters unavailable children", async () => {
  expect(await assemblyTotals(mockReader)).toEqual({ products: 3, links: 6 });
  const parent = fixture.nodes[5];
  const choices = availableChildren(fixture.nodes, parent, await mockReader.getComponents(parent.id));
  expect(choices.map(a => a.id)).toEqual([1n, 2n, 4n, 5n]);
  expect(availableChildren(fixture.nodes, fixture.nodes[2], [])).not.toContain(fixture.nodes[2]);
});

it("requires an active manufacturer who owns the parent", () => {
  const parent = fixture.nodes[5];
  expect(canAssemble(maker, parent)).toBe(true);
  expect(canAssemble({ ...maker, active: false }, parent)).toBe(false);
  expect(canAssemble({ ...maker, role: Role.QUALITY }, parent)).toBe(false);
  expect(canAssemble(maker, { ...parent, owner: fixture.nodes[0].owner })).toBe(false);
  expect(canAssemble(maker, { ...parent, kind: AssetType.LOT })).toBe(false);
});

it("preserves uint256 precision and rejects invalid quantities", () => {
  for (const value of ["", "0", "-1", "1.5", "2e3", String(MaxUint256 + 1n)]) {
    expect(quantityOf(value)).toBeNull();
  }
  expect(quantityOf("9007199254740993")).toBe(9007199254740993n);
  expect(quantityOf(String(MaxUint256))).toBe(MaxUint256);
});

it("uses the expected signer and reports success only after the receipt", async () => {
  const onSent = vi.fn();
  const wait = vi.fn().mockResolvedValue({ status: 1, hash: "confirmed" });
  const send = vi.fn().mockResolvedValue({ hash: "sent", wait });
  wallet.write.mockResolvedValue({ getFunction: (name: string) => {
    expect(name).toBe("addComponent");
    return send;
  } });
  expect(await addComponent(maker.account, 6n, 3n, 2n, onSent)).toBe("confirmed");
  expect(wallet.write).toHaveBeenCalledWith(maker.account);
  expect(send).toHaveBeenCalledWith(6n, 3n, 2n);
  expect(onSent).toHaveBeenCalledWith("sent");
  expect(wait).toHaveBeenCalledOnce();
  for (const receipt of [null, { status: 0 }]) {
    wait.mockResolvedValue(receipt);
    await expect(addComponent(maker.account, 6n, 3n, 2n, onSent)).rejects.toThrow("non confirmée");
  }
});

it("reports signature refusal, network mismatch and invalid relations", () => {
  expect(transactionError({ code: 4001 })).toContain("refusée");
  expect(transactionError(new Error("Sélectionnez le réseau 1337"))).toContain("1337");
  expect(transactionError({ revert: { name: "InvalidRelation" } })).toContain("cycles");
});
