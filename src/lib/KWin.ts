import { invoke } from "@tauri-apps/api/core";
import { error } from "@tauri-apps/plugin-log";
import { createSignal } from "solid-js";

export const [offerKwin, setOfferKwin] = createSignal(false);
export const [kwinBusy, setKwinBusy] = createSignal(false);
export const [kwinError, setKwinError] = createSignal("");

export async function checkKwinRule() {
  setKwinError("");
  try {
    setOfferKwin(await invoke<boolean>("should_offer_kwin_rule"));
  } catch (e) {
    error(`should_offer_kwin_rule: ${String(e)}`);
  }
}

export async function applyKwinRule() {
  if (kwinBusy()) return;
  setKwinBusy(true);
  setKwinError("");
  try {
    await invoke("install_kwin_rule");
    setOfferKwin(false);
  } catch (e) {
    setKwinError(String(e));
    error(`install_kwin_rule: ${String(e)}`);
  } finally {
    setKwinBusy(false);
  }
}
