import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import {
  initSessionTracker,
  loadSession,
  saveSession,
  session,
  stopSessionTracker,
  type Session,
} from "./SessionsState";
import { WidgetBase } from "../WidgetBase";
import { passthrough } from "@/lib/Passthrough";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { error } from "@tauri-apps/plugin-log";
import { createPersistedSignal } from "@/lib/CreatePersistedSignal";

export const [showSession, setShowSession, hydrateSession] =
  createPersistedSignal("showSession", false, true);

const fmtTime = (ms: number) =>
  ms
    ? new Date(ms).toLocaleTimeString([], {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";

export const fmtDuration = (start: number, end: number) => {
  if (!end) return "—";
  const secs = Math.max(0, Math.round((end - start) / 1000));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;

  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
};

export const playtime = (s: Session[]) => {
  return s.reduce((sum, s) => sum + (s.end ? s.end - s.start : 0), 0);
};

export function Session() {
  const onLoad = async () => {
    await loadSession().then(() => initSessionTracker());
  };

  const cleanUp = async () => {
    await saveSession();
    stopSessionTracker();
  };

  onSettled(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;

    void onLoad();

    getCurrentWindow()
      .onCloseRequested(async () => await cleanUp())
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch((e) => error(String(e)));

    return () => {
      cleanUp();
      disposed = true;
      unlisten?.();
    };
  });

  const total = createMemo(() => playtime(session()));

  return (
    <Show when={session().length}>
      <WidgetBase
        id="session"
        name="session"
        defaultPos={{ x: 235, y: 850 }}
        defaultWidth={200}
        defaultTransparency={25}
        transparencySlider
        extraPanel
        extraChildren={<TimeTable />}
        startFromBottom={true}
      >
        <div class="flex items-baseline justify-between gap-4 p-3">
          <span class="text-xs font-medium uppercase tracking-wider text-base-content/50">
            Total time:
          </span>
          <span class="font-mono text-lg font-semibold tabular-nums px-4">
            {fmtDuration(0, total())}
          </span>
        </div>

        <TimeTableSettings />
      </WidgetBase>
    </Show>
  );
}

const [showTimesTable, setShowTimesTable] = createSignal(false);

export function TimeTableSettings() {
  return (
    <Show when={!passthrough()}>
      <div
        class={[
          "absolute top-1 h-5 w-1 cursor-pointer p-1 text-base-content/50 hover:text-base-content transition-colors z-11 right-5",
        ]}
        onMouseDown={() => setShowTimesTable((s) => !s)}
      >
        <Show when={!showTimesTable()}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="lucide lucide-square-chevron-right preview-icon"
          >
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="m10 8 4 4-4 4" />
          </svg>
        </Show>
        <Show when={showTimesTable()}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="lucide lucide-square-chevron-left preview-icon"
          >
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="m14 16-4-4 4-4" />
          </svg>
        </Show>
      </div>
    </Show>
  );
}

export function TimeTable() {
  return (
    <Show when={showTimesTable()}>
      <div
        class={{
          hidden: passthrough(),
        }}
      >
        <div class="p-3 text-sm">
          <h2 class="mb-2 text-xs font-semibold uppercase tracking-wider text-base-content/50">
            Session Times
          </h2>

          <Show
            when={session().length > 0}
            fallback={
              <p class="text-base-content/50">
                No sessions yet. Enter an area.
              </p>
            }
          >
            <table class="table table-sm">
              <thead>
                <tr class="border-b border-base-content/10">
                  <th class="text-xs font-medium uppercase tracking-wider text-base-content/50">
                    Start
                  </th>
                  <th class="text-xs font-medium uppercase tracking-wider text-base-content/50">
                    End
                  </th>
                  <th class="text-right text-xs font-medium uppercase tracking-wider text-base-content/50">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody>
                <For each={session().slice().reverse()}>
                  {(s) => (
                    <tr class="border-b border-base-content/5">
                      <td>
                        <div class="font-medium">{s.startZone}</div>
                        <div class="text-xs text-base-content/50">
                          {fmtTime(s.start)}
                        </div>
                      </td>
                      <td>
                        <div class="font-medium">{s.endZone || "—"}</div>
                        <div class="text-xs text-base-content/50">
                          {fmtTime(s.end)}
                        </div>
                      </td>
                      <td class="text-right tabular-nums">
                        {fmtDuration(s.start, s.end)}
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </Show>
        </div>
      </div>
    </Show>
  );
}
