import { store } from "@/lib/Store";
import { listen } from "@tauri-apps/api/event";
import { error, info } from "@tauri-apps/plugin-log";
import { createSignal, flush } from "solid-js";
import { tracker } from "../Zone/utils/Tracker";

export interface Session {
  startZone: string;
  start: number;
  endZone: string;
  end: number;
}

export interface OverlayFocus {
  show: boolean;
  source: string;
}

export const [session, setSession] = createSignal<Session[]>([]);
let listeningArea: Promise<() => void> | undefined;
let listeningGame: Promise<() => void> | undefined;
let currentSession: Session | undefined;

export const initSessionTracker = () => {
  listeningArea ??= listen<{ code: string }>("area-entered", (e) => {
    if (currentSession === undefined) {
      currentSession ??= {
        startZone: e.payload.code,
        start: Date.now(),
        endZone: "",
        end: 0,
      };

      return;
    }

    currentSession.endZone = e.payload.code;
    currentSession.end = Date.now();
    setSession([...session(), currentSession]);

    currentSession = {
      startZone: e.payload.code,
      start: Date.now(),
      endZone: "",
      end: 0,
    };

    if (e.payload.code.toLowerCase().includes("hideout")) {
      currentSession = undefined;
    }
  }).catch((e) => {
    error(String(e));
    listeningArea = undefined;
    return () => {};
  });

  listeningGame ??= listen<OverlayFocus>("show-overlay", (e) => {
    if (e.payload.show === false && currentSession !== undefined) {
      currentSession.endZone = "GameUnfocused";
      currentSession.end = Date.now();
      setSession([...session(), currentSession]);
      currentSession = undefined;
    }

    if (
      e.payload.show === true &&
      e.payload.source !== "start" &&
      tracker.zone !== ""
    ) {
      currentSession ??= {
        startZone: e.payload.source === "close" ? "GameClosed" : "GameFocused",
        start: Date.now(),
        endZone: "",
        end: 0,
      };
    }
  }).catch((e) => {
    error(String(e));
    listeningArea = undefined;
    return () => {};
  });
};

export const stopSessionTracker = () => {
  const p = listeningArea;
  listeningArea = undefined;
  p?.then((unlisten) => unlisten());
  const po = listeningGame;
  listeningArea = undefined;
  po?.then((unlisten) => unlisten());
};

export const resetSession = () => {
  setSession(() => []);
  currentSession = undefined;
  store.delete("session");
};

export const saveSession = async () => {
  if (currentSession !== undefined) {
    currentSession.startZone = "OverlayClosed";
    currentSession.end = Date.now();
    setSession([...session(), currentSession]);
    currentSession = undefined;
  }

  flush();
  await store.set("session", session());
  await store.save();
  info("session saved");
};

export const loadSession = async () => {
  const s = await store.get<Session[]>("session");
  if (s) setSession(() => s);
};
