import { getAddress, MaxUint256, ZeroAddress } from "ethers";
import { AssetType, Role, type Actor, type Address } from "../../types";

export const roles = ["Administrateur", "Fournisseur", "Fabricant", "Responsable qualité"];
export const kinds = ["Lot", "Composant", "Produit"];
export function allowed(actor?: Actor) {
  if (!actor?.active) return [];
  if (actor.role === Role.SUPPLIER) return [AssetType.LOT, AssetType.COMPONENT];
  if (actor.role === Role.MANUFACTURER) return [AssetType.COMPONENT, AssetType.PRODUCT];
  return [];
}

export function parseId(raw: string) {
  const input = raw.trim();
  if (!/^[1-9][0-9]{0,77}$/.test(input) || BigInt(input) > MaxUint256)
    throw new Error("Saisissez un identifiant entier positif sur 256 bits maximum.");
  return BigInt(input);
}

export function parseName(raw: string) {
  const name = raw.trim();
  if (!name || new TextEncoder().encode(name).length > 96)
    throw new Error("Le nom doit contenir entre 1 et 96 octets UTF-8.");
  return name;
}

export function parseAccount(raw: string): Address {
  const account = raw.trim();
  if (!/^0x[\da-fA-F]{40}$/.test(account) || account === ZeroAddress)
    throw new Error("Adresse Ethereum invalide ou nulle.");
  try { return getAddress(account) as Address; }
  catch { throw new Error("Vérifiez les majuscules de l’adresse Ethereum."); }
}

export const short = (address: string) => address.slice(0,6) + "…" + address.slice(-4);

export function message(error: unknown) {
  const e = error as { code?: string | number; revert?: { name?: string }; message?: string };
  if (e?.code === 4001 || e?.code === "ACTION_REJECTED") return "Signature refusée dans MetaMask.";
  if (e?.code === "INSUFFICIENT_FUNDS") return "Solde de test insuffisant pour les frais.";
  if (e?.code === "NETWORK_ERROR" || e?.code === "SERVER_ERROR") return "Réseau indisponible. Vérifiez Ganache.";
  switch (e?.revert?.name) {
    case "DuplicateId": return "Cet identifiant est déjà utilisé.";
    case "DuplicateActor": return "Cette adresse est déjà enregistrée.";
    case "LimitExceeded": return "Le registre a atteint sa capacité.";
    case "AccessControlUnauthorizedAccount":
    case "AssetForbidden": return "Cette opération est interdite pour votre rôle.";
  }
  return e?.message && !e.code && e.message.length < 130 ? e.message : "Opération non confirmée. Vérifiez le réseau et vos droits.";
}
