import {
  OverlayFocus,
  resetSession,
  Session,
  session,
  setSession,
} from "@/components/Sessions/SessionsState";
import {
  Character,
  character,
  resetCharacter,
  setCharacter,
} from "@/components/Zone/utils/Character";
import {
  AreaEntered,
  changeZone,
  removeLastZone,
  resetTracker,
  setTracker,
  Tracker,
  tracker,
} from "@/components/Zone/utils/Tracker";
import { store } from "./Store";
import { createSignal, createStore, flush, snapshot } from "solid-js";
import { listen } from "@tauri-apps/api/event";
import { error } from "@tauri-apps/plugin-log";
import {
  resetLayoutZone,
  setLayoutZone,
} from "@/components/Layout/LayoutState";

interface Profile {
  character: Character;
  tracker: Tracker;
  session: Session[];
  savedAt: number;
}

export const [profiles, setProfiles] = createStore<Record<string, Profile>>({});
export const [activeProfile, setActiveProfile] = createSignal<string>();
let listeningArea: Promise<() => void> | undefined;
let listeningGame: Promise<() => void> | undefined;

const clone = <T>(value: T): T => structuredClone(snapshot(value));

export const saveProfile = () => {
  setProfiles((s) => {
    s[character.name] = {
      character: clone(character),
      tracker: clone(tracker),
      session: clone(session()),
      savedAt: Date.now(),
    };
  });
};

export const loadProfile = (charName: string) => {
  const p = profiles[charName];
  if (!p) return;
  setCharacter(() => clone(p.character));
  setTracker(() => clone(p.tracker));
  setSession(() => clone(p.session));
  setActiveProfile(charName);
};

export const removeProfile = (charName: string) => {
  setProfiles((s) => {
    delete s[charName];
  });
};

export const characterSwitch = () => {
  removeLastZone();
  saveProfile();
  resetTracker();
  resetLayoutZone();
  resetCharacter();
  resetSession();
  changeZone("G1_1");
  setLayoutZone("G1_1");
};

export const initZoneChecker = () => {
  listeningArea ??= listen<AreaEntered>("area-entered", (e) => {
    if (e.payload.code === "G1_1") {
      characterSwitch();
    }
  }).catch((e) => {
    error(String(e));
    listeningArea = undefined;
    return () => {};
  });

  listeningGame ??= listen<OverlayFocus>("show-overlay", (e) => {
    if (e.payload.source === "close") {
      saveProfile();
    }
  }).catch((e) => {
    error(String(e));
    listeningArea = undefined;
    return () => {};
  });
};

export const stopZoneChecker = () => {
  const p = listeningArea;
  listeningArea = undefined;
  p?.then((unlisten) => unlisten());
  const po = listeningGame;
  listeningArea = undefined;
  po?.then((unlisten) => unlisten());
};

export const saveProfiles = async () => {
  saveProfile();
  flush();
  await store.set("profiles", profiles);
  await store.save();
};

export const loadProfiles = async () => {
  const p = await store.get<Record<string, Profile>>("profiles");
  if (p) setProfiles(() => p);
};
