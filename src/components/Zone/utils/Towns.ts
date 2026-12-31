import townsJson from "@/assets/towns.json";
import { store } from "@/lib/Store";
import { createSignal, createStore, flush } from "solid-js";
import { error, info } from "@tauri-apps/plugin-log";
import { listen } from "@tauri-apps/api/event";
import { AreaEntered } from "./Tracker";
import { save, open } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";

type Towns = Record<string, string>;
export const [towns, setTowns] = createStore<Towns>({});
const [zoneCode, setZoneCode] = createSignal<string>("");

let listeningArea: Promise<() => void> | undefined;
let listeningZoneName: Promise<() => void> | undefined;
let loading: Promise<void> | undefined;

export const initTownTracker = () => {
  listeningArea ??= listen<AreaEntered>("area-entered", (e) => {
    setZoneCode(e.payload.code);
  }).catch((e) => {
    error(String(e));
    listeningArea = undefined;
    return () => {};
  });

  listeningZoneName ??= listen<string>("zone-name", (e) => {
    const exists = towns[zoneCode()];
    if (!exists) {
      setTowns((s) => {
        s[zoneCode()] = e.payload;
        info(`-> added new town: ${e.payload} <-`);
      });
    }
  }).catch((e) => {
    error(String(e));
    listeningZoneName = undefined;
    return () => {};
  });
};

export const stopTownTracker = async () => {
  const p = listeningArea;
  listeningArea = undefined;
  p?.then((unlisten) => unlisten());

  const p2 = listeningZoneName;
  listeningZoneName = undefined;
  p2?.then((unlisten) => unlisten());
};

export const saveTowns = async () => {
  flush();
  await store.set("towns", towns);
  await store.save();
  info("towns saved");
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
      saveTowns();
    })
    .catch((e) => {
      error(String(e));
      loading = undefined;
    }));

export const exportTowns = async () => {
  try {
    const filePath = await save({
      filters: [
        {
          name: "JSON",
          extensions: ["json"],
        },
      ],
      defaultPath: "towns.json",
    });

    if (!filePath) {
      info("export cancelled");
      return;
    }

    await writeTextFile(filePath, JSON.stringify(towns));
  } catch (e) {
    error("exporting layouts: " + e);
  }
};

export const importTowns = async () => {
  try {
    const filePath = await open({
      multiple: false,
      directory: false,
      filters: [
        {
          name: "JSON",
          extensions: ["json"],
        },
      ],
    });

    if (!filePath) {
      info("import cancelled");
      return;
    }

    const rawFile = await readTextFile(filePath);
    const file = JSON.parse(rawFile);

    setTowns(() => file);
    saveTowns();
  } catch (e) {
    error("importing towns: " + e);
  }
};
