import { MaxUint256, type ContractTransactionResponse } from "ethers";
import { AssetType, Role, type Actor, type AssemblyRelation, type Asset, type TraceReader } from "../../types";
import { writeContract } from "../../web3";

export function quantityOf(value: string) {
  if (!/^[1-9][0-9]{0,77}$/.test(value)) return null;
  const quantity = BigInt(value);
  return quantity <= MaxUint256 ? quantity : null;
}

export function canAssemble(actor: Actor | undefined, parent: Asset) {
  return !!actor?.active && actor.role === Role.MANUFACTURER &&
    actor.account.toLowerCase() === parent.owner.toLowerCase() && parent.kind !== AssetType.LOT;
}

export function availableChildren(assets: Asset[], parent: Asset, links: AssemblyRelation[]) {
  const used = new Set(links.map(link => link.childId));
  return assets.filter(asset => asset.kind !== AssetType.PRODUCT &&
    asset.id !== parent.id && !used.has(asset.id));
}

export async function assemblyTotals(reader: TraceReader) {
  const ids = await reader.getAssetIds(0n, 64n);
  const assets = await Promise.all(ids.map(id => reader.getAsset(id)));
  const parents = assets.filter(asset => asset.kind !== AssetType.LOT);
  const compositions = await Promise.all(parents.map(asset => reader.getComponents(asset.id)));
  return {
    products: assets.filter(asset => asset.kind === AssetType.PRODUCT).length,
    links: compositions.reduce((sum, links) => sum + links.length, 0)
  };
}

export async function addComponent(account: string, parent: bigint, child: bigint, quantity: bigint,
  onSent: (hash: string) => void) {
  const contract = await writeContract(account);
  const tx: ContractTransactionResponse = await contract.getFunction("addComponent")(parent, child, quantity);
  onSent(tx.hash);
  const receipt = await tx.wait();
  if (receipt?.status !== 1) throw new Error("Transaction non confirmée.");
  return receipt.hash;
}

export function transactionError(error: unknown) {
  const e = error as { code?: string | number; revert?: { name?: string }; message?: string };
  if (e?.code === 4001 || e?.code === "ACTION_REJECTED") return "Signature refusée. Votre saisie est conservée.";
  if (e?.code === "INSUFFICIENT_FUNDS") return "Solde de test insuffisant pour les frais.";
  if (e?.revert?.name === "InvalidRelation") return "Relation refusée. Vérifiez les droits, la composition et les cycles.";
  if (e?.revert?.name === "UnknownId") return "Actif introuvable. Actualisez le registre.";
  if (e?.revert?.name === "LimitExceeded") return "Le graphe a atteint sa limite de 128 relations.";
  if (e?.message?.startsWith("Sélectionnez le réseau") || e?.message?.startsWith("Le compte a changé"))
    return e.message;
  return "Transaction non confirmée. Vérifiez le réseau et le reçu avant de réessayer.";
}
