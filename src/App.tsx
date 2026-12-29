import { createSignal, onSettled, Show } from "solid-js";
import "./App.css";
import {
  enablePassthrough,
  passthrough,
  togglePassthrough,
} from "./lib/Passthrough";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { createShortcut } from "./lib/Shortcut";
import { trayIcon } from "./lib/TrayIcon";
import { initFileWatch } from "./lib/File";
import { Guard } from "./components/Guard";
import { Updater } from "./components/Updater";
import {
  initShowOverlay,
  showOverlay,
  stopShowOverlay,
} from "./lib/ShowOverlay";
import { Zone, showZone } from "./components/Zone/Zone";
import { Layout, showLayout } from "./components/Layout/Layout";
import { Price, showPrice } from "./components/Price/Price";
import { closeOverlay, setCloseOverlay } from "./lib/CloseOverlay";
import { invoke } from "@tauri-apps/api/core";
import { Inventory, showInventory } from "./components/Inventory/Inventory";
import { SetupFlow, showSetup } from "./components/Settings/SetupFlow";
import { Settings, showSettings } from "./components/Settings/Settings";
import { error, info } from "@tauri-apps/plugin-log";
import { activeTour } from "./components/Help/Tour";
import { HydratePersistedSignals } from "./lib/CreatePersistedSignal";
import { Session, showSession } from "./components/Sessions/Sessions";
import { Notes, showNotes } from "./components/Notes/Notes";
import {
  initZoneChecker,
  loadProfiles,
  saveProfiles,
  stopZoneChecker,
} from "./lib/Profiles";

function App() {
  const [startComplete, setStartComplete] = createSignal(false);
  createShortcut("overlay", "Control+Shift+F", true, togglePassthrough);

  const close = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    if (activeTour() || showSetup()) return;
    e.preventDefault();
    enablePassthrough();
  };

  const onLoad = async () => {
    invoke("cover_monitor")
      .catch((e) => error(String(e)))
      .then(() => enablePassthrough())
      .finally(() => {
        setStartComplete(true);
      });

    trayIcon();
    initFileWatch();
    initShowOverlay();

    HydratePersistedSignals();
    loadProfiles();
    initZoneChecker();

    window.addEventListener("keydown", close);
  };

  const cleanUp = async () => {
    stopShowOverlay();
    window.removeEventListener("keydown", close);
    await saveProfiles();
    stopZoneChecker();
  };

  onSettled(() => {
    info(`app render: ${Date.now().toString()}`);
    const s = performance.now();

    onLoad();

    let disposed = false;
    let unlisten: (() => void) | undefined;

    getCurrentWindow()
      .onCloseRequested(async () => await cleanUp())
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch((e) => error(String(e)));

    info(
      `finished loading initial state in ${(performance.now() - s).toFixed(2)}ms`,
    );
    return () => {
      cleanUp();
      disposed = true;
      unlisten?.();
    };
  });

  return (
    <main
      class={[
        "min-h-dvh min-w-dvw flex items-center justify-center gap-2",
        { "bg-neutral-content/3": !passthrough() },
        {
          "bg-[repeating-linear-gradient(-45deg,rgba(0,0,0,0.25)_0px,rgba(0,0,0,0.25)_2px,transparent_3px,transparent_8px)]":
            !passthrough(),
        },
        { hidden: !startComplete() },
      ]}
    >
      <Show when={closeOverlay() && !passthrough()}>
        <div
          class="min-h-dvh min-w-dvw"
          onClick={() => {
            if (closeOverlay()) {
              invoke("alt_tab");
              enablePassthrough();
              setCloseOverlay(false);
            }
          }}
        />
      </Show>

      <Updater />

      <Guard name="SetupFlow" show={showSetup()}>
        <SetupFlow />
      </Guard>

      <div
        class={{
          hidden: !showOverlay() && passthrough(),
        }}
      >
        <Guard name="Zone" show={showZone()}>
          <Zone />
        </Guard>

        <Guard name="Layout" show={showLayout()}>
          <Layout />
        </Guard>
      </div>

      <div
        class={{
          hidden: passthrough(),
        }}
      >
        <Guard name="Price" show={showInventory()}>
          <Inventory />
        </Guard>

        <Guard name="Price" show={showPrice()}>
          <Price />
        </Guard>

        <Guard name="Session" show={showSession()}>
          <Session />
        </Guard>

        <Guard name="Notes" show={showNotes()}>
          <Notes />
        </Guard>

        <Guard name="Settings" show={showSettings()}>
          <Settings />
        </Guard>
      </div>
    </main>
  );
}

export default App;
