import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Role, type Actor } from "../../types";
import { Registry } from "./Registry";

const state = vi.hoisted(() => ({ actor: undefined as Actor | undefined }));
vi.mock("../../web3", () => ({ simulated: false }));
vi.mock("./useRegistry", () => ({
  useRegistry: () => ({ actors: state.actor ? [state.actor] : [], assets: [], actor: state.actor })
}));

const supplier: Actor = {
  account: "0x0000000000000000000000000000000000000001",
  name: "Fournisseur test", role: Role.SUPPLIER, active: false
};

it.each([true, false])("announces a disabled account before the list (assetsMode=%s)", assetsMode => {
  const render = () => renderToStaticMarkup(<Registry account={supplier.account} assetsMode={assetsMode}/>);
  state.actor = supplier;
  const html = render();
  expect(html).toContain('role="alert"');
  expect(html.indexOf("Compte désactivé")).toBeGreaterThan(0);
  expect(html.indexOf("Compte désactivé")).toBeLessThan(html.indexOf("Rechercher"));
  expect(html).not.toContain("Nouvel actif");
  state.actor = { ...supplier, active: true };
  expect(render()).not.toContain("Compte désactivé");
  if (assetsMode) expect(render()).toContain("Nouvel actif");
  state.actor = undefined;
  expect(render()).not.toContain("Compte désactivé");
});
