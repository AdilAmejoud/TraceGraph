import { useEffect, useRef, useState, type FormEvent } from "react";
import { Box, ChevronRight, CircleAlert, Layers3, Plus, RotateCw, Search, Users, X } from "lucide-react";
import { Panel } from "../../components/Panel";
import { Role, type Actor, type Asset } from "../../types";
import { simulated } from "../../web3";
import { allowed, kinds, message, parseAccount, parseId, parseName, roles, short } from "./rules";
import { useRegistry, type Mutation } from "./useRegistry";
import "./registry.css";

type Sheet = { type: "create" } | { type: "actor"; item: Actor } | { type: "asset"; item: Asset };
const date = (timestamp: bigint) => new Date(Number(timestamp)*1000).toLocaleString("fr-FR");

function Dialog({ title, children, close, busy }: {
  title: string; children: React.ReactNode; close: () => void; busy: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="m1-dialog" aria-labelledby="sheet-title"
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <div className="flex items-center justify-between gap-4 mb-5">
      <h2 id="sheet-title" className="text-xl font-semibold">{title}</h2>
      <button aria-label="Fermer" disabled={busy} onClick={close}><X size={20}/></button>
    </div>{children}
  </dialog>;
}

export function Registry({ account, assetsMode }: { account: string; assetsMode: boolean }) {
  const state = useRegistry(account, assetsMode);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [sheet, open] = useState<Sheet | null>(null);
  const [problem, setProblem] = useState("");
  const current = state.actor;
  const admin = current?.active && current.role === Role.ADMIN && !simulated;
  const types = allowed(current);
  const canCreate = !simulated && (assetsMode ? types.length > 0 : admin);
  const title = assetsMode ? "Nouvel actif" : "Nouvel acteur";
  const busy = !!state.pending;
  const editing = sheet?.type === "actor" ? sheet.item : null;
  const asset = sheet?.type === "asset" ? sheet.item : null;
  const match = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase());
  const rows = assetsMode ? state.assets.filter(a => match(a.name+" "+a.id+" "+a.owner) &&
    (!filter || String(a.kind) === filter)) : state.actors.filter(a => match(a.name+" "+a.account) &&
    (!filter || String(a.role) === filter));
  function show(next: Sheet | null) { setProblem(""); open(next); }
  async function transact(action: Mutation) {
    setProblem("");
    try { await state.send(action); show(null); setFilter(""); setQuery(""); }
    catch (error) { setProblem(message(error)); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const field = (key: string) => String(fields.get(key) ?? "");
    try {
      const choice = Number(field("choice"));
      if (editing) {
        if (choice === editing.role) throw new Error("Sélectionnez un autre rôle.");
        return void transact(["assignRole",editing.account,choice]);
      }
      const name = parseName(field("name"));
      if (assetsMode) {
        const id = parseId(field("id"));
        if (state.assets.some(a => a.id === id)) throw new Error("Cet identifiant est déjà utilisé.");
        void transact(["registerAsset",id,choice,name]);
      } else {
        const address = parseAccount(field("address"));
        if (state.actors.some(a => a.account === address)) throw new Error("Cette adresse est déjà enregistrée.");
        void transact(["registerActor",address,name,choice]);
      }
    } catch (e) { setProblem(message(e)); }
  }

  const disabled = !simulated && !state.error && current?.active === false;
  const info = simulated ? "Simulation en lecture seule" : !account ? "Connectez MetaMask pour accéder aux actions autorisées." :
    !current ? "Compte non enregistré" : roles[current.role];
  return <div className="m1 space-y-4">
    {disabled && <section role="alert" aria-labelledby="disabled-title"
      className="flex items-start gap-3 rounded-xl border border-red-200 border-l-4 border-l-red-700 bg-red-50 p-4 sm:gap-4 sm:p-5">
      <CircleAlert aria-hidden="true" size={26} className="mt-0.5 shrink-0 text-red-700"/>
      <div className="min-w-0">
        <h2 id="disabled-title" className="text-lg font-bold leading-7 text-red-900 sm:text-xl">Compte désactivé</h2>
        <p className="mt-1 text-base leading-6 text-red-950">
          Vous pouvez consulter les données, mais vous ne pouvez plus les modifier.
          Contactez un administrateur pour réactiver votre compte.
        </p>
      </div>
    </section>}
    <div className="flex gap-3 items-center flex-wrap justify-between">
      <span className="text-sm text-slate-600">{state.loading ? "Lecture du registre…" : state.error ? "Lecture indisponible" : info}</span>
      <div className="flex items-center gap-4">
        <button className="text-accent text-sm flex gap-2 items-center" disabled={busy || state.loading} onClick={state.reload}>
          <RotateCw size={16}/>Actualiser</button>
        {canCreate && <button className="primary" disabled={state.loading || !!state.error} onClick={() => show({ type:"create" })}>
          <Plus size={18}/>{title}</button>}
      </div>
    </div>
    {state.hash && <p role="status" className="rounded-lg bg-emerald-50 text-emerald-800 p-4 break-all text-sm">
      Transaction confirmée · {state.hash}</p>}
    {state.error ? <p role="alert" className="bg-red-50 text-red-800 p-4 rounded-lg">{state.error}</p> :
    <Panel title={assetsMode ? "Actifs industriels" : "Annuaire des acteurs"}
      action={<span className="text-sm text-slate-500">{rows.length} résultat{rows.length === 1 ? "" : "s"}</span>}>
      <div className="flex flex-wrap gap-3 p-5 border-b border-slate-100">
        <label className="flex-1 min-w-44 relative"><Search className="absolute top-3 left-3 text-slate-400" size={17}/>
          <input type="search" aria-label="Rechercher" value={query} onChange={e => setQuery(e.target.value)}
            placeholder={assetsMode ? "Nom, identifiant ou adresse" : "Nom ou adresse Ethereum"}/></label>
        <select aria-label="Filtrer" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">{assetsMode ? "Tous les types" : "Tous les rôles"}</option>
          {(assetsMode ? kinds : roles).map((value,i) => <option key={value} value={i}>{value}</option>)}
        </select>
      </div>
      {!state.loading && !rows.length && <p className="p-10 text-center text-slate-500">
        {query || filter ? "Aucun résultat pour ces critères." : "Aucun enregistrement sur ce contrat."}</p>}
      {rows.map(item => {
        const isAsset = "kind" in item;
        const Icon = isAsset ? item.kind === 0 ? Layers3 : Box : Users;
        return <button className="m1-row" key={isAsset ? String(item.id) : item.account}
          onClick={() => show(isAsset ? {type:"asset",item} : {type:"actor",item})}>
          <span className="tile shrink-0"><Icon size={20}/></span>
          <span className="flex-1 min-w-0"><strong className="block truncate">{item.name}</strong>
            <span className="text-slate-500 font-mono text-xs break-all">{isAsset ? "#"+item.id : short(item.account)}</span>
          </span>
          <span className="text-slate-600 text-xs sm:text-sm">{isAsset ? kinds[item.kind] : roles[item.role]}</span>
          {!isAsset && <span className={item.active ? "text-emerald-700" : "rounded-full bg-red-100 px-2 py-1 font-semibold text-red-900"}>{item.active ? "Actif" : "Inactif"}</span>}
          <ChevronRight size={16} className="text-slate-400"/>
        </button>;
      })}
    </Panel>}
    {sheet && <Dialog title={asset ? "Fiche de l’actif" : editing ? "Fiche de l’acteur" : title}
      close={() => show(null)} busy={busy}>
      {asset && <dl><dt>Identifiant</dt><dd>{String(asset.id)}</dd><dt>Nom</dt><dd>{asset.name}</dd>
        <dt>Type</dt><dd>{kinds[asset.kind]}</dd><dt>Responsable</dt>
        <dd>{state.actors.find(a => a.account === asset.owner)?.name}
          <code className="block mt-1 text-xs text-slate-600">{asset.owner}</code></dd>
        <dt>Date d’enregistrement</dt><dd>{date(asset.createdAt)}</dd></dl>}
      {editing && <dl><dt>Nom</dt><dd>{editing.name}</dd><dt>Adresse Ethereum</dt><dd>{editing.account}</dd>
        <dt>Rôle et statut</dt><dd>{roles[editing.role]} · {editing.active ? "Actif" : "Inactif"}</dd></dl>}
      {(sheet.type === "create" || (admin && editing && editing.account !== current?.account)) &&
        <form onSubmit={submit}><fieldset disabled={busy} className="space-y-4">
          {!editing && <>
            <label>Nom<input name="name" required placeholder={assetsMode ? "B-001" : "Nom de l’entreprise"}/></label>
            {assetsMode ? <label>Identifiant numérique<input name="id" required inputMode="numeric" placeholder="1"/></label>
              : <label>Adresse Ethereum<input name="address" required placeholder="0x…"/></label>}
          </>}
          <label>{assetsMode ? "Type" : "Rôle"}<select name="choice" defaultValue={editing?.role ?? (assetsMode ? types[0] : Role.SUPPLIER)}>
            {assetsMode ? types.map(i => <option key={i} value={i}>{kinds[i]}</option>) :
              roles.map((role,i) => <option key={i} value={i}>{role}</option>)}
          </select></label>
          <div className="flex flex-wrap gap-4 items-center">
            <button className="primary">{editing ? "Modifier le rôle" : "Enregistrer"}</button>
            {editing && <button type="button" className="text-sm font-medium text-amber-800"
              onClick={() => transact(["setActorActive",editing.account,!editing.active])}>
              {editing.active ? "Désactiver" : "Réactiver"}</button>}
          </div>
        </fieldset></form>}
      {busy && <p role="status" className="mt-4 text-accent">{state.pending}</p>}
      {problem && <p role="alert" className="mt-4 text-red-700">{problem}</p>}
    </Dialog>}
  </div>;
}
