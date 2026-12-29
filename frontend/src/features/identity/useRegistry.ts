import { useCallback, useEffect, useRef, useState } from "react";
import { EventLog, type ContractTransactionResponse } from "ethers";
import type { Actor, Address, Asset } from "../../types";
import { createReader, getReader, readContract, simulated, writeContract } from "../../web3";
import { message } from "./rules";

export type Mutation = ["registerActor", Address, string, number] | ["assignRole", Address, number]
  | ["setActorActive", Address, boolean] | ["registerAsset", bigint, number, string];

async function loadRegistry(includeAssets: boolean) {
  const contract = simulated ? null : await readContract();
  const reader = contract ? createReader(contract) : await getReader();
  const accounts = new Set<Address>();
  if (contract) {
    const logs = await contract.queryFilter(contract.filters.ActorRegistered(), 0, "latest");
    for (const log of logs) if (log instanceof EventLog) accounts.add(log.args.account);
  } else {
    const { fixture } = await import("../../mocks/reader");
    fixture.nodes.forEach(node => accounts.add(node.owner));
  }
  const actors = await Promise.all(Array.from(accounts, a => reader.getActor(a)));
  const ids = includeAssets ? await reader.getAssetIds(0n, 64n) : [];
  const assets = await Promise.all(ids.map(id => reader.getAsset(id)));
  return { actors, assets };
}

export async function confirmed(tx: Pick<ContractTransactionResponse,"wait">) {
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) throw new Error("Transaction non confirmée.");
  return receipt.hash;
}

export function useRegistry(account: string, includeAssets: boolean) {
  const [data, setData] = useState<{ actors: Actor[]; assets: Asset[] }>({ actors: [], assets: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hash, setHash] = useState("");
  const [pending, setPending] = useState("");
  const [revision, setRevision] = useState(0);
  const locked = useRef(false);
  const reload = useCallback(() => setRevision(i => i+1), []);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    loadRegistry(includeAssets).then(result => { if (current) setData(result); })
      .catch(e => { if (current) setError(message(e)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [revision, includeAssets, account]);

  const actor = data.actors.find(a => a.account.toLowerCase() === account.toLowerCase());
  async function send([method, ...args]: Mutation) {
    if (locked.current || !actor?.active || loading || error || simulated)
      throw new Error("Écriture indisponible. Actualisez votre compte.");
    locked.current = true;
    setHash("");
    setPending("Confirmez dans MetaMask…");
    try {
      const contract = await writeContract(account);
      const tx = await contract.getFunction(method)(...args);
      setPending("Confirmation sur Ganache…");
      setHash(await confirmed(tx));
      reload();
    } finally {
      setPending("");
      locked.current = false;
    }
  }
  return { ...data, actor, reload, loading, error, hash, pending, send };
}
