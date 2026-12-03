import { listen } from "@tauri-apps/api/event";
import { error } from "@tauri-apps/plugin-log";
import { createSignal } from "solid-js";

interface OverlayFocus {
  show: boolean;
  source: string;
}

export const [showOverlay, setShowOverlay] = createSignal(false);

let listening: Promise<() => void> | undefined;

export const initShowOverlay = () => {
  listening ??= listen<OverlayFocus>("show-overlay", (e) => {
    setShowOverlay(e.payload.show);
  }).catch((e) => {
    error(String(e));
    listening = undefined;
    return () => {};
  });
};

export const stopShowOverlay = () => {
  const p = listening;
  listening = undefined;
  p?.then((unlisten) => unlisten());
};
