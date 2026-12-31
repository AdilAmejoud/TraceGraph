import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ChevronRight, Layers3, Plus, RotateCw, Search } from "lucide-react";
import { Panel } from "../../components/Panel";
import { AssetType, Role, type AssemblyRelation, type Asset } from "../../types";
import { getReader, simulated } from "../../web3";
import { useRegistry } from "../identity/useRegistry";
import { addComponent, assemblyTotals, availableChildren, canAssemble, quantityOf, transactionError } from "./assemblyApi";

export function AssemblySummary() {
  const [counts, setCounts] = useState<Awaited<ReturnType<typeof assemblyTotals>>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    getReader().then(assemblyTotals).then(value => { if (current) setCounts(value); })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, []);
  return <Panel title="Assemblages" action={<a href="#/assembly" className="text-accent text-sm">Voir les produits</a>}>
    <div className="p-6 flex flex-wrap gap-8 text-sm" role="status">
      {counts ? <>
        <span><strong className="text-xl mr-2">{counts.products}</strong>Produits</span>
        <span><strong className="text-xl mr-2">{counts.links}</strong>Relations de composition</span>
      </> : failed ? "Indicateurs indisponibles." : "Chargement des assemblages…"}
    </div>
  </Panel>;
}

const field = "block w-full mt-2 rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-sm";
const retry = "inline-flex items-center gap-2 text-sm text-accent font-medium disabled:opacity-50";

export function AssemblyProducts({ account }: { account: string }) {
  const registry = useRegistry(account, true);
  const [selected, select] = useState<bigint>();
  const [query, search] = useState("");
  const makers = new Set(registry.actors.filter(a => a.role === Role.MANUFACTURER)
    .map(a => a.account.toLowerCase()));
  const catalogue = registry.assets.filter(a => a.kind === AssetType.PRODUCT ||
    (a.kind === AssetType.COMPONENT && makers.has(a.owner.toLowerCase())));
  const parent = catalogue.find(a => a.id === selected);
  const rows = catalogue.filter(a => (a.name + " " + a.id).toLowerCase().includes(query.trim().toLowerCase()));

  if (registry.loading) return <p role="status">Chargement du registre…</p>;
  if (registry.error) return <p role="alert" className="text-red-700">{registry.error}{" "}
    <button className={retry} onClick={registry.reload}>Réessayer</button></p>;
  if (parent) return <ProductDetails key={parent.id.toString()} parent={parent} registry={registry}
    back={() => select(undefined)}/>;

  return <Panel title="Produits et sous-assemblages" action={
    <button className={retry} onClick={registry.reload}><RotateCw size={15}/>Actualiser</button>}>
    <div className="relative mx-6 my-4">
      <Search className="absolute left-3 top-3 text-slate-400" size={18}/>
      <input type="search" aria-label="Rechercher par nom ou identifiant" className={field + " pl-10"}
        placeholder="Rechercher par nom ou identifiant" value={query} onChange={e => search(e.target.value)}/>
    </div>
    {rows.length === 0 && <p className="p-6 text-slate-500">
      {catalogue.length ? "Aucun résultat." : "Aucun produit ou sous-assemblage enregistré."}</p>}
    {rows.map(item => <button key={item.id.toString()} onClick={() => select(item.id)}
      className="flex items-center gap-4 w-full text-left px-6 py-4 border-t border-slate-100 hover:bg-blue-50">
      <span className="tile shrink-0"><Layers3 size={20}/></span>
      <span className="min-w-0 break-words"><strong>{item.name}</strong>
        <span className="block text-sm text-slate-500">{item.kind === AssetType.PRODUCT ? "Produit" : "Sous-assemblage"}
          {" · ID "}{item.id.toString()}</span></span>
      <ChevronRight className="ml-auto shrink-0 text-accent" size={18}/>
    </button>)}
  </Panel>;
}

function ProductDetails({ parent, registry, back }: {
  parent: Asset; registry: ReturnType<typeof useRegistry>; back: () => void
}) {
  const [links, setLinks] = useState<AssemblyRelation[]>();
  const [readError, setReadError] = useState(false);
  const [revision, refresh] = useState(0);
  const [child, setChild] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [pending, setPending] = useState("");
  const [feedback, setFeedback] = useState("");
  const [hash, setHash] = useState("");
  const locked = useRef(false);

  useEffect(() => {
    let current = true;
    setLinks(undefined);
    setReadError(false);
    getReader().then(reader => reader.getComponents(parent.id)).then(value => {
      if (current) setLinks(value);
    }).catch(() => { if (current) setReadError(true); });
    return () => { current = false; };
  }, [parent.id, revision]);

  const allowed = !simulated && canAssemble(registry.actor, parent);
  const choices = availableChildren(registry.assets, parent, links ?? []);
  const candidate = choices.find(asset => asset.id.toString() === child);
  const amount = quantityOf(quantity);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!allowed || !candidate || !amount || !links || locked.current || !registry.actor) return;
    locked.current = true;
    setPending("Confirmez dans MetaMask…");
    setFeedback("");
    setHash("");
    try {
      const confirmed = await addComponent(registry.actor.account, parent.id, candidate.id, amount,
        tx => setPending("Confirmation sur Ganache… " + tx));
      setHash(confirmed);
      setChild("");
      setQuantity("1");
      setLinks(undefined);
      refresh(value => value + 1);
    } catch (error) {
      setFeedback(transactionError(error));
    } finally {
      locked.current = false;
      setPending("");
    }
  }
  const busy = !!pending;
  return <div className="space-y-5">
    <button onClick={back} className={retry} disabled={busy}><ArrowLeft size={16}/>Retour au catalogue</button>
    <Panel title={parent.name + " · ID " + parent.id} action={
      <button className={retry} disabled={busy} onClick={() => refresh(i => i+1)}>
        <RotateCw size={15}/>Actualiser</button>}>
      <div className="p-6 space-y-4">
        <p className="text-sm text-slate-500 break-all">Responsable {parent.owner}</p>
        <h3 className="font-semibold">Composition directe</h3>
        {hash && <p role="status" className="text-emerald-700 break-all">Assemblage confirmé. Transaction {hash}</p>}
        {readError && <p role="alert" className="text-red-700">Lecture impossible. Utilisez Actualiser pour relire la composition.</p>}
        {!links && !readError && <p role="status">Chargement…</p>}
        {links?.length === 0 && <p className="text-slate-500">Composition vide.</p>}
        {!!links?.length && <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-canvas text-slate-600"><tr><th className="p-3">Élément</th>
            <th className="p-3">Type</th><th className="p-3 text-right">Quantité</th></tr></thead>
          <tbody>{links.map(link => {
            const asset = registry.assets.find(a => a.id === link.childId);
            return <tr key={link.childId.toString()} className="border-b border-slate-100">
              <td className="p-3 break-all">{asset?.name} · {link.childId.toString()}</td>
              <td className="p-3">{asset ? asset.kind === AssetType.LOT ? "Lot" : "Composant" : "—"}</td>
              <td className="p-3 text-right break-all">{link.quantity.toString()}</td>
            </tr>;
          })}</tbody>
        </table></div>}
      </div>
    </Panel>
    {!allowed && <p className="text-sm text-slate-600">{simulated ? "Simulation · Lecture seule" :
      !registry.actor ? "Connectez le compte du fabricant responsable pour ajouter un élément." :
      "Seul le fabricant actif responsable de cet assemblage peut le modifier."}</p>}
    {allowed && links && <Panel title="Ajouter un élément">
      {choices.length === 0 ? <p className="p-6">Aucun élément disponible.</p> :
        <form onSubmit={submit} className="p-6 space-y-4">
          <div className="grid sm:grid-cols-[2fr_1fr] gap-4">
            <label className="min-w-0 text-sm font-medium">Composant ou lot
              <select className={field} value={child} onChange={e => setChild(e.target.value)} disabled={busy} required>
                <option value="">Sélectionner</option>
                {choices.map(item => <option key={item.id.toString()} value={item.id.toString()}>
                  {item.name} · {item.id.toString()}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Quantité
              <input className={field} inputMode="numeric" value={quantity} onChange={e => setQuantity(e.target.value)}
                disabled={busy} required aria-invalid={!amount}/>
            </label>
          </div>
          {!amount && <p role="alert" className="text-red-700">Saisissez un entier positif sur 256 bits.</p>}
          <button className="primary" disabled={!candidate || !amount || busy}>
            <Plus size={17}/>Enregistrer l’assemblage</button>
          {pending && <p role="status" className="break-all text-sm">{pending}</p>}
          {feedback && <p role="alert" className="text-red-700">{feedback}</p>}
        </form>}
    </Panel>}
  </div>;
}
