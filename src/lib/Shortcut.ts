import {
  isRegistered,
  register,
  unregister,
} from "@tauri-apps/plugin-global-shortcut";
import {
  createEffect,
  createRoot,
  createStore,
  onSettled,
  snapshot,
  untrack,
} from "solid-js";
import { showOverlay } from "./ShowOverlay";
import { error, info } from "@tauri-apps/plugin-log";
import { store } from "./Store";
import { getCurrentWindow } from "@tauri-apps/api/window";

interface Shortcut {
  key: string;
  global: boolean;
  action: () => void;
}

export const [shortcuts, setShortcuts] = createStore<Record<string, Shortcut>>(
  {},
);
export const [errors, setErrors] = createStore<Record<string, boolean>>({});
const users = new Map<string, number>();

const registerShortcut = async (name: string, sc: Shortcut) => {
  if (!sc.action) return;

  try {
    await register(sc.key, (e) => {
      if (e.state !== "Released") return;
      sc.action();
    });

    setErrors((s) => {
      s[name] = false;
    });
  } catch (e) {
    setErrors((s) => {
      s[name] = true;
    });

    error(`failed to register ${name}: ${e}`);
  }
};
const unregisterShortcut = async (key: string) => {
  try {
    const isReg = await isRegistered(key);
    if (isReg) {
      await unregister(key);
    }
  } catch (e) {
    error(`failed to unregister ${key}: ${e}`);
  }
};

const cleanUp = async (name: string) => {
  await store.set(`${name}Sc`, shortcuts[name]);
  info(`saved sc: ${shortcuts[name].key}`);
  await store.save();
  unregisterShortcut(shortcuts[name].key);
  users.delete(name);
};

createRoot(() => {
  createEffect(
    () => {
      const visible = showOverlay();
      const list = untrack(() =>
        Object.entries(shortcuts).map(([name, sc]) => ({
          name,
          key: sc.key,
          global: sc.global,
          action: sc.action,
        })),
      );
      return { visible, list };
    },
    ({ visible, list }) => {
      for (const sc of list) {
        if (sc.global) continue;
        if (visible) registerShortcut(sc.name, sc);
        else unregisterShortcut(sc.key);
      }
    },
  );

  onSettled(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;

    getCurrentWindow()
      .onCloseRequested(async () => {
        for (const name of Object.keys(snapshot(shortcuts))) {
          await cleanUp(name);
        }
      })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch((e) => error(String(e)));
    return () => {
      disposed = true;
      unlisten?.();
    };
  });
});

export const updateShortcut = async (
  name: string,
  shortcut: string,
  global?: boolean,
) => {
  const prev = shortcuts[name];
  if (!prev) return;

  const nextGlobal = global ?? prev.global;

  const isReg = await isRegistered(prev.key);
  if (isReg) await unregisterShortcut(prev.key);

  setShortcuts((s) => {
    s[name].key = shortcut;
    s[name].global = nextGlobal;
  });

  if (nextGlobal || showOverlay()) {
    await registerShortcut(name, {
      key: shortcut,
      global: nextGlobal,
      action: prev.action,
    });
  }
};

export const createShortcut = (
  name: string,
  shortcut: string,
  global: boolean,
  action: () => void,
) => {
  onSettled(() => {
    const count = users.get(name) ?? 0;
    users.set(name, count + 1);
    if (count > 0) return;

    (async () => {
      const saved = await store.get<Shortcut>(`${name}Sc`);
      const oldSc = await store.get<string>(name);

      const resolvedKey = saved?.key ? saved.key : shortcut;
      const resolvedGlobal = saved?.global ?? global;

      if (resolvedGlobal || showOverlay()) {
        registerShortcut(name, {
          key: resolvedKey,
          global: resolvedGlobal,
          action: action,
        });
      }

      setShortcuts((s) => {
        s[name] = {
          key: resolvedKey,
          global: resolvedGlobal,
          action: action,
        };
      });

      if (oldSc) {
        await new Promise((r) => setTimeout(r, 1000));
        updateShortcut(name, oldSc);
        await store.delete(name);
        await store.save();
      }
    })();

    return () => {
      const count = users.get(name) ?? 0;
      users.set(name, count - 1);
      if (count > 1) return;

      (async () => cleanUp(name))();
    };
  });
};
