import { overviews } from "@/lib/Overviews";
import { store } from "@/lib/Store";
import { invoke } from "@tauri-apps/api/core";
import { error, info } from "@tauri-apps/plugin-log";
import { createMemo, createStore, reconcile, snapshot } from "solid-js";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { togglePassthrough } from "@/lib/Passthrough";

type inventoryRecord = Record<string, number>;

export const [inventory, setInventory] = createStore<inventoryRecord>({});

let loading: Promise<void> | undefined;

export const filtered = createMemo(() =>
  Object.entries(inventory).filter((el) => overviews[el[0]]),
);

const sorted = () =>
  [...filtered()].sort(
    (a, b) =>
      b[1] * (overviews[b[0]]?.prices.divine ?? 0) -
      a[1] * (overviews[a[0]]?.prices.divine ?? 0),
  );

export const inventoryTopTen = createMemo(() => sorted().slice(0, 10));

export const inventoryTotal = createMemo(() => {
  const totals: Record<string, number> = { exalted: 0, chaos: 0, divine: 0 };

  for (const [key, quantity] of filtered()) {
    const item = overviews[key];
    const maxCurr = item.maxVolumeCurrency;
    const bucket =
      maxCurr === "exalted" || maxCurr === "chaos" ? maxCurr : "divine";

    totals[bucket] += quantity * (item.prices[bucket] ?? 0);
  }

  return {
    exalted: Number(totals.exalted.toFixed(2)),
    chaos: Number(totals.chaos.toFixed(2)),
    divine: Number(totals.divine.toFixed(2)),
  };
});

export const addItem = (item: { name: string; quantity: number }) => {
  const overview = overviews[item.name];
  if (!overview?.prices) {
    info(`inventory: skipped unknown item "${item.name}"`);
    return;
  }

  setInventory((s) => {
    s[item.name] = item.quantity;
  });
};

export const removeItem = (name: string) => {
  setInventory((s) => {
    delete s[name];
  });
};

export const clearInventory = async () => {
  await store.delete("inventory");
  await store.save();
  setInventory((s) => {
    reconcile({}, null)(s);
  });
};

export const saveInventory = async () => {
  await store.set("inventory", snapshot(inventory));
  await store.save();
  info("inventory saved");
};

export const loadInventory = () =>
  (loading ??= store
    .get<inventoryRecord>("inventory")
    .then((inv) => {
      if (inv)
        setInventory((s) => {
          reconcile(inv, null)(s);
        });
    })
    .catch((e) => {
      error(String(e));
      loading = undefined;
    }));

const simpleParseItem = (itemString: string) => {
  const lines = itemString
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const item = {
    name: "",
    quantity: 1,
  };

  if (lines.length < 3 || !lines[2] || lines[2].startsWith("---")) return item;

  const isUnique = lines[1] === "Rarity: Unique";
  item.name = isUnique ? `${lines[2]} ${lines[3] ?? ""}`.trim() : lines[2];

  for (const line of lines) {
    if (line.startsWith("Stack Size: ")) {
      const match = line.match(/Stack Size:\s*([\d,]+)/);
      if (match) {
        const quantity = parseInt(match[1].replace(/,/g, ""), 10);
        if (Number.isFinite(quantity)) item.quantity = quantity;
      }

      break;
    }
  }

  return item;
};

export const scanAndAdd = async () => {
  try {
    const itemCopy: string = await invoke("os_copy");
    const item = simpleParseItem(itemCopy);
    addItem(item);
  } catch (e) {
    error(`failed to add item: ${e}`);
  }
};

export const copyName = async (name: string) => {
  await writeText(name);
  togglePassthrough();
};
