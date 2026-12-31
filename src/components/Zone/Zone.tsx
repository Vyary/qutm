import { For, onSettled, Show } from "solid-js";
import { WidgetBase } from "../WidgetBase";
import {
  initTracker,
  removeFlag,
  setFlag,
  stopTracker,
  tracker,
} from "./utils/Tracker";
import {
  content,
  initQuoteTracker,
  isTaskDone,
  stopQuoteTracker,
} from "./utils/Content";
import {
  initTownTracker,
  loadTowns,
  saveTowns,
  stopTownTracker,
  towns,
} from "./utils/Towns";
import { loadGuide, saveGuide } from "./utils/Guide";
import { initCharacterTracker, stopCharacterTracker } from "./utils/Character";
import { ZoneEditor, ZoneEditorSettings } from "./ZoneEditor";
import { LevelWarning } from "./LevelWarning";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { error } from "@tauri-apps/plugin-log";
import {
  dev,
  RTL,
  textSize,
  textSizeSmall,
  textSlider,
} from "../Settings/Settings";
import { createPersistedSignal } from "@/lib/CreatePersistedSignal";
import DOMPurify from "dompurify";
import { passthrough } from "@/lib/Passthrough";

export const [showZone, setShowZone, hydrateZone] = createPersistedSignal(
  "showZone",
  false,
  true,
);

export const safeHtml = (html: string) =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["span", "b", "i", "em", "strong", "br"],
    ALLOWED_ATTR: ["class"],
  });

export function Zone() {
  const onLoad = () => {
    loadTowns();
    loadGuide();

    initTracker();
    initTownTracker();
    initCharacterTracker();
    initQuoteTracker();
  };

  const cleanUp = async () => {
    await saveGuide();
    await saveTowns();

    await stopTracker();
    await stopTownTracker();
    await stopCharacterTracker();

    stopQuoteTracker();
  };

  onSettled(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;

    onLoad();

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

  return (
    <Show when={towns[tracker.zone] || dev()}>
      <WidgetBase
        name="zone"
        defaultPos={{ x: 20, y: 170 }}
        defaultWidth={450}
        defaultTransparency={25}
        transparencySlider
        extraPanel
        extraChildren={<ZoneEditor />}
        id="zone"
      >
        <div
          class={[
            `text-base-content text-shadow-lg leading-relaxed border-b border-base-content/5 px-5 py-3 ${textSize()}`,
            { "text-end": RTL() },
          ]}
        >
          {`${towns[tracker.zone]} - Zone Level: ${tracker.zoneLevel}`}
        </div>

        <LevelWarning />
        <Show when={dev()}>
          <ZoneEditorSettings />
        </Show>

        <div
          id="zone-tasks"
          class={["px-5 py-3", { "space-y-1": textSlider() > 0 }]}
        >
          <For each={content().tasks} keyed={(task) => task.text}>
            {(task, i) => {
              const done = () => isTaskDone(task());
              const isLast = () => content().tasks.length - 1 === i();

              return (
                <div
                  class={[
                    "flex items-center justify-between gap-2",
                    { "flex-row-reverse": RTL() },
                    { hidden: done() && passthrough() },
                  ]}
                >
                  <div
                    class={[
                      "flex items-center gap-2",
                      { "flex-row-reverse": RTL() },
                    ]}
                  >
                    <Show
                      when={
                        !passthrough() &&
                        !task().show &&
                        !task().condition &&
                        !isLast()
                      }
                    >
                      <input
                        type="checkbox"
                        checked={done()}
                        class="checkbox checkbox-xs"
                        onChange={() => {
                          if (!done()) {
                            setFlag(task().text);
                          }
                          if (done()) {
                            removeFlag(task().text);
                          }
                        }}
                      />
                    </Show>
                    <div
                      class={[
                        "leading-6 text-base-content",
                        textSize(),
                        { "line-through": done() },
                      ]}
                      // oxlint-disable-next-line solid/no-innerhtml -- sanitized by safeHtml (DOMPurify)
                      innerHTML={safeHtml(task().text)}
                    />
                  </div>
                  <div
                    class={[
                      "select-none italic ml-5 text-sm flex flex-col",
                      textSizeSmall(),
                      { "line-through": done() },
                      RTL() ? "text-left" : "text-right",
                    ]}
                    // oxlint-disable-next-line solid/no-innerhtml -- sanitized by safeHtml (DOMPurify)
                    innerHTML={safeHtml(task().reward ?? "")}
                  />
                </div>
              );
            }}
          </For>
        </div>
      </WidgetBase>
    </Show>
  );
}
export { RTL };
