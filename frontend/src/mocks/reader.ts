import { AssetType, Role, type Actor, type Asset, type TraceReader, type Graph } from "../types";

const supplier: Actor = { account: "0x0000000000000000000000000000000000000001",
  name: "Cellules", role: Role.SUPPLIER, active: true };
const maker: Actor = { account: "0x0000000000000000000000000000000000000002",
  name: "Assemblage", role: Role.MANUFACTURER, active: true };
const names = ["LOT-01", "LOT-02", "BAT-01", "BAT-02", "BAT-03", "VEH-01", "VEH-02", "VEH-03"];
export const fixture: Graph = {
  nodes: names.map((name, i): Asset => ({
    id: BigInt(i+1), name, owner: i < 2 ? supplier.account : maker.account,
    kind: i < 2 ? AssetType.LOT : i < 5 ? AssetType.COMPONENT : AssetType.PRODUCT,
    createdAt: 1798502400n
  })),
  edges: [[3n,1n],[4n,1n],[5n,2n],[6n,3n],[7n,4n],[8n,5n]]
    .map(([parentId,childId]) => ({ parentId, childId, quantity: 1n }))
};
function asset(id: bigint) {
  const item = fixture.nodes.find(node => node.id === id);
  if (!item) throw new Error("UnknownId");
  return item;
}
export const mockReader: TraceReader = {
  async getActor(account) {
    const actor = [supplier, maker].find(a => a.account === account.toLowerCase());
    if (!actor) throw new Error("UnknownActor");
    return { ...actor };
  },
  async getAsset(id) { return { ...asset(id) }; },
  async getAssetIds(offset, limit) {
    if (offset < 0n || limit < 1n || limit > 64n) throw new Error("LimitExceeded");
    return fixture.nodes.filter((_, i) => BigInt(i) >= offset && BigInt(i) < offset+limit).map(a => a.id);
  },
  async getComponents(id) { asset(id); return fixture.edges.filter(e => e.parentId === id); },
  async getParents(id) { asset(id); return fixture.edges.filter(e => e.childId === id); },
  async getDefect(id) {
    if (id !== 1n) throw new Error("UnknownId");
    return { id, assetId: 1n, description: "Cellules à contrôler", reporter: "0x0000000000000000000000000000000000000003", createdAt: 1798506000n };
  },
  async getDefectsByAsset(id) { asset(id); return id === 1n ? [1n] : []; },
  async getRecall() { throw new Error("UnknownId"); }
};
