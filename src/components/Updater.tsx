import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { createEffect, createSignal, Show } from "solid-js";
import { error, info } from "@tauri-apps/plugin-log";
import { createPersistedSignal } from "@/lib/CreatePersistedSignal";

export const [autoUpdate, setAutoUpdate, hydrateUpdate] = createPersistedSignal(
  "update",
  false,
  true,
);

const [isUpdating, setIsUpdating] = createSignal(false);
const [updateStatus, setUpdateStatus] = createSignal("");
const [downloaded, setDownloaded] = createSignal(0);
const [total, setTotal] = createSignal(0);
let inFlight = false;

export const updateCheck = async () => {
  if (inFlight) return;
  inFlight = true;
  setDownloaded(0);
  setTotal(0);

  try {
    const update = await check();
    info("update check");
    if (!update) return;

    setUpdateStatus(`New version available v${update.version}`);
    setIsUpdating(true);

    await update.downloadAndInstall((event) => {
      switch (event.event) {
        case "Started":
          setTotal(event.data.contentLength || 0);
          break;
        case "Progress":
          setDownloaded((d) => d + event.data.chunkLength);
          break;
        case "Finished":
          setUpdateStatus("Download finished. Installing...");
          break;
      }
    });

    setUpdateStatus("Update installed! Relaunching...");
    await relaunch();
  } catch (e) {
    error(`update check failed: ${String(e)}`);
  } finally {
    inFlight = false;
    setIsUpdating(false);
  }
};

export function Updater() {
  createEffect(
    () => autoUpdate(),
    (value) => {
      if (value === true) void updateCheck();
    },
  );

  return (
    <Show when={isUpdating()}>
      <div class="fixed bottom-50 right-7 z-100 w-72 bg-base-200/30 backdrop-blur-md rounded-2xl ring-1 ring-base-content/5 px-5 py-3">
        <div class="mb-3 flex items-center justify-between">
          <p class="text-sm font-semibold text-base-content">
            {updateStatus()}
          </p>
        </div>
        <progress
          class="progress progress-primary w-full"
          value={downloaded()}
          max={total()}
        />
      </div>
    </Show>
  );
}
