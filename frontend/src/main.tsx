import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Boxes, Box, Network, ShieldCheck, History, Users, Layers3, LayoutGrid, Workflow,
  RotateCw, Wallet, ArrowUpRight, CircleDot, Server, FileCode2, ChevronRight, Radio } from "lucide-react";
import { connectWallet, getReader, network, readContract, simulated } from "./web3";
import { Panel } from "./components/Panel";
import "./style.css";
import { AssemblyProducts, AssemblySummary } from "./features/assembly/AssemblyProducts";
import { Registry } from "./features/identity/Registry";

const routes = [
  ["identity", "Acteurs", Users, "M1", "Identités et permissions", "getActor"],
  ["assets", "Registre", Box, "M1", "Lots, composants et produits", "getAsset"],
  ["assembly", "Assemblages", Layers3, "M2", "Composition et quantités", "getComponents"],
  ["genealogy", "Généalogie", Network, "M3", "Origines et dépendances", "getParents"],
  ["quality", "Qualité", ShieldCheck, "M3", "Défauts et analyse d’impact", "getDefect"],
  ["recalls", "Rappels", RotateCw, "M4", "Suivi des produits concernés", "getRecall"],
  ["audit", "Historique", History, "M4", "Événements et transactions", "logs"]
] as const;

function WalletButton({ account, setAccount }: { account: string; setAccount: (account: string) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const wallet = window.ethereum;
    const reset = () => { setAccount(""); setError(""); };
    const events = ["accountsChanged", "chainChanged", "disconnect"];
    events.forEach(event => wallet?.on(event, reset));
    return () => events.forEach(event => wallet?.removeListener(event, reset));
  }, []);
  async function connect() {
    setBusy(true); setError("");
    try { setAccount(await (await connectWallet()).getAddress()); }
    catch (e) {
      setError(!window.ethereum ? "MetaMask indisponible" :
        e instanceof Error && e.message.startsWith("Sélectionnez") ? e.message : "Connexion refusée ou interrompue");
    } finally { setBusy(false); }
  }
  return <div className="flex flex-wrap items-center gap-3">
    {error && <span role="alert" className="text-sm text-red-700">{error}</span>}
    <button className="primary" title={account || "MetaMask"} disabled={busy || !!account} onClick={connect}>
      <Wallet size={17}/>{account ? account.slice(0,6)+"…"+account.slice(-4) : busy ? "Connexion…" : "Connecter MetaMask"}
    </button>
  </div>;
}

function NetworkPanel() {
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState({ version: "", error: "" });
  useEffect(() => {
    let active = true;
    setStatus({ version: "", error: "" });
    readContract().then(c => c.VERSION()).then(version => {
      if (active) setStatus({ version, error: "" });
    }).catch(() => {
      if (active) setStatus({ version: "", error: network.address ?
        "Contrat inaccessible. Vérifiez Ganache, le réseau et l’adresse." : "Contrat à déployer. Lancez npm run deploy puis redémarrez Vite." });
    });
    return () => { active = false; };
  }, [attempt]);
  return <Panel title="Connexion au contrat" action={<button className="text-accent flex items-center gap-2 text-sm font-medium"
    onClick={() => retry(i => i+1)}><RotateCw size={15}/> Actualiser</button>}>
    <div className="p-6 grid sm:grid-cols-3 gap-6">
      {[[Server,"Réseau local",network.url],[Radio,"Chain ID attendu",String(network.chainId)],
        [FileCode2,"TraceGraph.sol",status.version ? "Version "+status.version : status.error ? "Indisponible" : "Vérification…"]]
        .map(([Icon,label,value]) => <div key={String(label)} className="flex items-center gap-3">
          <span className="tile"><Icon size={21}/></span>
          <div><p className="text-slate-500 text-sm">{String(label)}</p><strong className="text-sm">{String(value)}</strong></div>
        </div>)}
    </div>
    <div className="mx-6 py-4 border-t border-slate-100 text-sm break-all" role="status">
      {status.error ? <span className="text-amber-800">{status.error}</span> :
        status.version && <><span className="text-emerald-700 font-semibold">Lecture confirmée</span>
          <code className="ml-3 text-slate-600">{network.address}</code></>}
    </div>
  </Panel>;
}

function Samples() {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    getReader().then(async reader => Promise.all((await reader.getAssetIds(0n, 64n))
      .map(async id => (await reader.getAsset(id)).name))).then(setNames).catch(() => setNames(["Erreur de simulation"]));
  }, []);
  return <div className="rounded-xl bg-amber-50 text-amber-900 p-4">
    <strong>Simulation · Lecture seule</strong><p>{names.join(" · ")}</p></div>;
}

function App() {
  const [account, setAccount] = useState("");
  const [path, setPath] = useState(location.hash.slice(2));
  useEffect(() => {
    const sync = () => setPath(location.hash.slice(2));
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const route = routes.find(([key]) => key === path);
  return <div className="min-h-screen lg:grid lg:grid-cols-[245px_1fr]">
    <aside className="bg-navy text-white p-5 lg:flex lg:flex-col">
      <a href="#/" className="flex items-center gap-3 text-xl font-bold tracking-tight px-2 py-2">
        <Boxes size={30} className="text-blue-400"/>TraceGraph</a>
      <nav className="flex gap-1 overflow-x-auto lg:flex-col mt-5 lg:mt-12" aria-label="Modules">
        <a href="#/" aria-current={!route ? "page" : undefined}><LayoutGrid/>Vue d’ensemble</a>
        <p className="hidden lg:block text-[11px] tracking-[.18em] text-slate-400 mt-8 mb-3 pl-3">TRAÇABILITÉ</p>
        {routes.map(([key,name,Icon]) => <a key={key} href={"#/"+key} aria-current={route?.[0]===key ? "page" : undefined}>
          <Icon/>{name}</a>)}
      </nav>
      <p className="hidden lg:flex items-center gap-2 mt-auto pt-10 text-xs text-slate-300"><CircleDot size={16}/>Ethereum local</p>
    </aside>
    <div className="min-w-0">
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 flex flex-wrap items-center justify-between gap-3 py-4">
        <span className="flex items-center gap-2 text-sm text-slate-500"><Workflow size={18}/>Espace technique
          <ChevronRight size={15}/>{route?.[1] || "Accueil"}</span><WalletButton account={account} setAccount={setAccount}/>
      </header>
      <main className="max-w-6xl mx-auto px-5 lg:px-10 py-10 space-y-6">
        <div><p className="text-accent text-xs tracking-[.16em] font-bold mb-2">{route?.[3] || "TRACEGRAPH"} / {simulated ? "SIMULATION" : "GANACHE"}</p>
          <h1 className="text-3xl font-bold tracking-tight">{route?.[1] || "Vue d’ensemble"}</h1>
          <p className="text-slate-500 mt-2">{route?.[4] || "Vérifiez le déploiement local et explorez les interfaces des modules."}</p>
        </div>
        {!route && <AssemblySummary/>}
        {route?.[3] !== "M1" && route?.[3] !== "M2" && (simulated ? <Samples/> : <NetworkPanel/>)}
        {route?.[3] === "M1" ? <Registry key={path+account} account={account} assetsMode={path==="assets"}/> :
        path === "assembly" ? <AssemblyProducts key={account} account={account}/> :
        route ? <Panel title="Interface prévue"><div className="p-6 space-y-4">
          <code className="text-accent">{route[5]}</code>
          <p>Écran métier en attente d’intégration par l’équipe {route[3]}.</p>
          <a href="#/" className="text-accent">Retour à la vue d’ensemble</a>
        </div></Panel> :
        <Panel title="Modules" action={<span className="text-sm text-slate-500">M1 et M2 intégrés · M3 et M4 en préparation</span>}>
          {routes.map(([key,name,Icon,team,description]) =>
            <a key={key} href={"#/"+key} className="flex items-center gap-4 px-6 py-4 border-b last:border-0 border-slate-100 hover:bg-blue-50">
              <Icon size={20} className="text-accent"/><strong className="sm:w-36 text-sm">{name}</strong>
              <span className="hidden md:block text-sm text-slate-500">{description}</span>
              <span className="ml-auto bg-slate-100 text-slate-600 text-xs font-semibold px-2 py-1 rounded">{team}</span>
              <ArrowUpRight size={16} className="text-slate-400"/>
            </a>)}
        </Panel>}
      </main>
    </div>
  </div>;
}
createRoot(document.getElementById("root")!).render(<App/>);
