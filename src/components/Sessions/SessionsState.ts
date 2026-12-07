import { store } from "@/lib/Store";
import { listen } from "@tauri-apps/api/event";
import { error, info } from "@tauri-apps/plugin-log";
import { createSignal, flush } from "solid-js";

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
let inZone = false;
let menuOpen = false;

export const initSessionTracker = () => {
  listeningArea ??= listen<{ code: string }>("area-entered", (e) => {
    const isHideout = e.payload.code.toLowerCase().includes("hideout");
    inZone = !isHideout;

    if (currentSession === undefined) {
      if (!isHideout) {
        currentSession = {
          startZone: e.payload.code,
          start: Date.now(),
          endZone: "",
          end: 0,
        };
      }

      return;
    }

    currentSession.endZone = e.payload.code;
    currentSession.end = Date.now();
    const finished = currentSession;
    setSession((prev) => [...prev, finished]);

    currentSession = isHideout
      ? undefined
      : {
          startZone: e.payload.code,
          start: Date.now(),
          endZone: "",
          end: 0,
        };
  }).catch((e) => {
    error(String(e));
    listeningArea = undefined;
    return () => {};
  });

  listeningGame ??= listen<OverlayFocus>("show-overlay", (e) => {
    if (e.payload.show === false) {
      if (currentSession !== undefined) {
        currentSession.endZone =
          e.payload.source === "close" ? "GameClosed" : "GameUnfocused";
        currentSession.end = Date.now();
        const finished = currentSession;
        setSession((prev) => [...prev, finished]);
        currentSession = undefined;
      }

      if (e.payload.source === "start" || e.payload.source === "close") {
        inZone = false;
        menuOpen = false;
      } else if (e.payload.source === "menu") {
        menuOpen = true;
      }

      return;
    }

    if (e.payload.source === "start") {
      inZone = false;
      menuOpen = false;
      return;
    }

    if (e.payload.source === "menuClosed") {
      menuOpen = false;
    }

    if (inZone && !menuOpen) {
      currentSession ??= {
        startZone: "GameFocused",
        start: Date.now(),
        endZone: "",
        end: 0,
      };
    }
  }).catch((e) => {
    error(String(e));
    listeningGame = undefined;
    return () => {};
  });
};

export const stopSessionTracker = () => {
  const p = listeningArea;
  listeningArea = undefined;
  p?.then((unlisten) => unlisten());
  const po = listeningGame;
  listeningGame = undefined;
  po?.then((unlisten) => unlisten());
  inZone = false;
  menuOpen = false;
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
