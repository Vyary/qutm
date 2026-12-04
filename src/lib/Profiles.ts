import {
  Session,
  session,
  setSession,
} from "@/components/Sessions/SessionsState";
import {
  Character,
  character,
  setCharacter,
} from "@/components/Zone/utils/Character";
import { setTracker, Tracker, tracker } from "@/components/Zone/utils/Tracker";
import { store } from "./Store";
import { createSignal, createStore, flush, snapshot } from "solid-js";

interface Profile {
  character: Character;
  tracker: Tracker;
  session: Session[];
  savedAt: number;
}

export const [profiles, setProfiles] = createStore<Record<string, Profile>>({});
export const [activeProfile, setActiveProfile] = createSignal<string>();

export const addProfile = () => {
  setProfiles((s) => {
    s[character.name] = {
      character: snapshot(character),
      tracker: snapshot(tracker),
      session: snapshot(session()),
      savedAt: Date.now(),
    };
  });
};

export const loadProfile = (charName: string) => {
  setCharacter(() => profiles[charName].character);
  setTracker(() => profiles[charName].tracker);
  setSession(() => profiles[charName].session);
  setActiveProfile(charName);
};

export const removeProfile = (charName: string) => {
  setProfiles((s) => {
    delete s[charName];
  });
};

export const saveProfiles = async () => {
  addProfile();
  flush();
  await store.set("profiles", profiles);
  await store.save();
};

export const loadProfiles = async () => {
  const p = await store.get<Record<string, Profile>>("profiles");
  if (p) setProfiles(() => p);
};
