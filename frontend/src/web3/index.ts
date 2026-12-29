import { BrowserProvider, Contract, JsonRpcProvider, getAddress, type Eip1193Provider } from "ethers";
import { abi } from "../../../artifacts/blockchain/contracts/TraceGraph.sol/TraceGraph.json";
import type { TraceReader } from "../types";

declare const __NETWORK__: { url: string; chainId: number; address: string };
export const network = __NETWORK__;
export const simulated = import.meta.env.VITE_USE_MOCKS === "true";
type Wallet = Eip1193Provider & {
  on(event: string, fn: () => void): void;
  removeListener(event: string, fn: () => void): void;
};
declare global { interface Window { ethereum?: Wallet } }

export function checkNetwork(actual: bigint) {
  if (actual !== BigInt(network.chainId)) throw new Error("Sélectionnez le réseau " + network.chainId);
}

export async function readContract() {
  if (!network.address) throw new Error("Déploiement requis");
  const provider = new JsonRpcProvider(network.url, undefined, { staticNetwork: true });
  checkNetwork(BigInt(await provider.send("eth_chainId", [])));
  const address = getAddress(network.address);
  if (await provider.getCode(address) === "0x") throw new Error("Contrat introuvable");
  return new Contract(address, abi, provider);
}

export async function connectWallet() {
  if (!window.ethereum) throw new Error("MetaMask indisponible");
  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  checkNetwork((await provider.getNetwork()).chainId);
  return provider.getSigner();
}

export async function writeContract(expectedAccount?: string) {
  if (simulated) throw new Error("Mode simulation en lecture seule");
  const signer = await connectWallet();
  if (expectedAccount && getAddress(expectedAccount) !== signer.address)
    throw new Error("Le compte a changé. Reconnectez le portefeuille.");
  const contract = await readContract();
  const address = await contract.getAddress();
  if (await signer.provider.getCode(address) !== await contract.runner!.provider!.getCode(address))
    throw new Error("Le contrat du portefeuille ne correspond pas au réseau local");
  return contract.connect(signer);
}

// Only the deployed ABI can enable a read. Never substitute a mock after an RPC error.
export function createReader(contract: Contract): TraceReader {
  const call = async (method: keyof TraceReader, ...args: unknown[]) => {
    if (!contract.interface.hasFunction(method)) throw new Error("Module indisponible : " + method);
    return contract.getFunction(method).staticCall(...args);
  };
  return {
    async getActor(address) { const a = await call("getActor", address); return { ...a.toObject(), role: Number(a.role) }; },
    async getAsset(id) { const a = await call("getAsset", id); return { ...a.toObject(), kind: Number(a.kind) }; },
    getAssetIds: (offset, limit) => call("getAssetIds", offset, limit),
    getComponents: id => call("getComponents", id),
    getParents: id => call("getParents", id),
    getDefect: id => call("getDefect", id),
    getDefectsByAsset: id => call("getDefectsByAsset", id),
    async getRecall(id) { const r = await call("getRecall", id); return { ...r.toObject(), status: Number(r.status) }; }
  };
}
export async function getReader(): Promise<TraceReader> {
  return simulated ? (await import("../mocks/reader")).mockReader : createReader(await readContract());
}
