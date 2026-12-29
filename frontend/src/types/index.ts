export type Address = `0x${string}`;
export enum Role { ADMIN, SUPPLIER, MANUFACTURER, QUALITY }
export enum AssetType { LOT, COMPONENT, PRODUCT }
export enum RecallStatus { OPEN, IN_PROGRESS, CLOSED }
export type Actor = { account: Address; name: string; role: Role; active: boolean };
export type Asset = { id: bigint; kind: AssetType; name: string; owner: Address; createdAt: bigint };
export type AssemblyRelation = { parentId: bigint; childId: bigint; quantity: bigint };
export type Defect = { id: bigint; assetId: bigint; description: string; reporter: Address; createdAt: bigint };
export type Recall = { id: bigint; defectId: bigint; productIds: bigint[]; status: RecallStatus;
  author: Address; createdAt: bigint; updatedAt: bigint };
export type Graph = { nodes: Asset[]; edges: AssemblyRelation[] };

export interface TraceReader {
  getActor(account: Address): Promise<Actor>;
  getAsset(id: bigint): Promise<Asset>;
  getAssetIds(offset: bigint, limit: bigint): Promise<bigint[]>;
  getComponents(parentId: bigint): Promise<AssemblyRelation[]>;
  getParents(childId: bigint): Promise<AssemblyRelation[]>;
  getDefect(id: bigint): Promise<Defect>;
  getDefectsByAsset(assetId: bigint): Promise<bigint[]>;
  getRecall(id: bigint): Promise<Recall>;
}
