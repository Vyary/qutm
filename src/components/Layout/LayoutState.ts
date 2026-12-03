import { store } from "@/lib/Store";
import { listen } from "@tauri-apps/api/event";
import { createSignal, createStore } from "solid-js";
import layoutsJson from "@/assets/layouts.json";
import { save, open } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { error, info } from "@tauri-apps/plugin-log";

interface AreaEntered {
  level: number;
  code: string;
}

type LayoutIcon = {
  id: string;
  label?: string;
  x: number;
  y: number;
};

type LayoutLine = {
  fromIconId: number;
  toIconId: number;
};

export type ZoneLayout = {
  name: string;
  image?: string;
  icons: LayoutIcon[];
  lines: LayoutLine[];
};

type Layouts = Record<string, ZoneLayout[]>;

export const [layouts, setLayouts] = createStore<Layouts>({});
export const [layoutZone, setLayoutZone] = createSignal("");

let listening: Promise<() => void> | undefined;
let loadingLayouts: Promise<void> | undefined;

export const initLayoutTracker = () => {
  loadLayouts();

  listening ??= listen<AreaEntered>("area-entered", (e) => {
    if (!e.payload.code.toLowerCase().includes("hideout")) {
      setLayoutZone(() => e.payload.code);
    }
  }).catch((e) => {
    error(String(e));
    listening = undefined;
    return () => {};
  });
};

export const stopLayoutTracker = async () => {
  const p = listening;
  listening = undefined;
  p?.then((unlisten) => unlisten());
  await saveLayouts();
};

export const changeLayout = (zone: string) => {
  setLayoutZone(() => zone);
};

export const changeLayoutName = (layoutIndex: number, name: string) => {
  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layout = s[zone]?.[layoutIndex];
    if (!layout) return;
    layout.name = name;
  });
};

export const changeDefaultLayout = (layoutIndex: number) => {
  if (layoutIndex === 0) return;

  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layouts = s[zone];
    if (!layouts || !layouts[layoutIndex]) return;

    const primary = layouts[0];
    layouts[0] = layouts[layoutIndex];
    layouts[layoutIndex] = primary;
  });
};

export const copyLayout = (layoutIndex: number) => {
  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layouts = s[zone];
    const source = layouts?.[layoutIndex];
    if (!layouts || !source) return;

    layouts.push({
      ...source,
      icons: source.icons.map((icon) => ({ ...icon })),
      lines: source.lines.map((line) => ({ ...line })),
    });
  });
};

export const addEmptyLayout = () => {
  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layouts = s[zone] ?? (s[zone] = []);
    layouts.push({
      name: "1",
      image: "",
      icons: [],
      lines: [],
    });
  });
};

export const deleteLayout = (layoutIndex: number) => {
  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layouts = s[zone];
    if (!layouts) return;

    layouts.splice(layoutIndex, 1);

    if (layouts.length === 0) {
      layouts.push({
        name: "1",
        image: "",
        icons: [],
        lines: [],
      });
    }
  });
};

export const addIcon = (
  layoutIndex: number,
  iconType: string,
  iconLabel: string,
) => {
  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layout = s[zone]?.[layoutIndex];
    if (!layout) return;

    layout.icons.push({
      id: iconType,
      label: iconLabel,
      x: 0.5,
      y: 0.5,
    });
  });
};

export const removeIcon = (layoutIndex: number, iconIndex: number) => {
  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layout = s[zone]?.[layoutIndex];
    if (!layout || !layout.icons[iconIndex]) return;

    layout.icons.splice(iconIndex, 1);
    layout.lines = layout.lines
      .filter(
        (line) => line.fromIconId !== iconIndex && line.toIconId !== iconIndex,
      )
      .map((line) => ({
        fromIconId:
          line.fromIconId > iconIndex ? line.fromIconId - 1 : line.fromIconId,
        toIconId: line.toIconId > iconIndex ? line.toIconId - 1 : line.toIconId,
      }));
  });
};

export const addLine = (layoutIndex: number, start: number, end: number) => {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start === end) {
    return;
  }

  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layout = s[zone]?.[layoutIndex];
    if (!layout || !layout.icons[start] || !layout.icons[end]) return;

    const exists = layout.lines.some(
      (line) =>
        (line.fromIconId === start && line.toIconId === end) ||
        (line.fromIconId === end && line.toIconId === start),
    );
    if (exists) return;

    layout.lines.push({
      fromIconId: start,
      toIconId: end,
    });
  });
};

export const deleteLines = (layoutIndex: number) => {
  const zone = layoutZone();
  if (!zone) return;

  setLayouts((s) => {
    const layout = s[zone]?.[layoutIndex];
    if (!layout) return;
    layout.lines = [];
  });
};

export const resetLayoutZone = () => {
  setLayoutZone("");
  store.delete("layoutZone");
};

export const saveLayouts = async () => {
  await store.set("layouts", layouts);
  await store.set("layoutZone", layoutZone());
  await store.save();
  info("layouts saved");
};

export const loadLayouts = () =>
  (loadingLayouts ??= Promise.all([
    store.get<Layouts>("layouts"),
    store.get<string>("layoutZone"),
  ])
    .then(([layouts, layoutZone]) => {
      if (layoutZone) {
        setLayoutZone(() => layoutZone);
      }

      if (layouts) {
        setLayouts(() => layouts);
        return;
      }

      setLayouts(() => layoutsJson);
      saveLayouts();
    })
    .catch((e) => {
      error(String(e));
      loadingLayouts = undefined;
    }));

export const exportLayouts = async () => {
  try {
    const filePath = await save({
      filters: [
        {
          name: "JSON",
          extensions: ["json"],
        },
      ],
      defaultPath: "layouts.json",
    });

    if (!filePath) {
      info("export cancelled");
      return;
    }

    await writeTextFile(filePath, JSON.stringify(layouts));
  } catch (e) {
    error("exporting layouts: " + e);
  }
};

export const importLayouts = async () => {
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

    setLayouts(() => file);
    saveLayouts();
  } catch (e) {
    error("importing layouts: " + e);
  }
};
