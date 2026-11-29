import townsJson from "@/assets/towns.json";
import { store } from "@/lib/Store";
import { createStore } from "solid-js";
import { error } from "@tauri-apps/plugin-log";

type Towns = Record<string, string>;
export const [towns, setTowns] = createStore<Towns>({});

let loading: Promise<void> | undefined;

const saveTowns = async (t: Towns) => {
  await store.set("towns", t);
  await store.save();
};

export const loadTowns = () =>
  (loading ??= store
    .get<Towns>("towns")
    .then((towns) => {
      if (towns) {
        setTowns(() => towns);
        return;
      }

      setTowns(() => townsJson);
      saveTowns(townsJson);
    })
    .catch((e) => {
      error(String(e));
      loading = undefined;
    }));
