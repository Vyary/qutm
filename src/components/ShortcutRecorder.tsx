import { Show } from "solid-js";
import { formatForDisplay } from "@tanstack/hotkeys";
import { createHotkeyRecorder } from "@/lib/Hotkeys";
import { shortcuts, updateShortcut } from "@/lib/Shortcut";

export function ShortcutRecorder(props: { name: string; description: string }) {
  const shortcut = () => shortcuts[props.name];
  const recorder = createHotkeyRecorder({
    onRecord: (hotkey) => updateShortcut(props.name, formatForDisplay(hotkey)),
  });

  return (
    <div class="flex items-start justify-between gap-3">
      <div class="flex flex-col items-start gap-2">
        <div class="tooltip tooltip-right" data-tip={props.description}>
          <kbd class="kbd kbd-md min-w-20 justify-center border-base-content/15 bg-base-200/70 font-mono shadow-sm">
            {shortcut()?.key}
          </kbd>
        </div>
        <label
          class="tooltip tooltip-right flex cursor-pointer items-center gap-1.5 px-1"
          data-tip="Available in-game or global"
        >
          <input
            type="checkbox"
            checked={shortcut()?.global}
            class="toggle toggle-primary toggle-xs"
            onChange={(e) =>
              updateShortcut(
                props.name,
                shortcut()?.key,
                e.currentTarget.checked,
              )
            }
          />
          <span class="text-xs font-medium uppercase tracking-wider opacity-50">
            Global
          </span>
        </label>
      </div>

      <div class="flex items-center gap-2">
        <button
          class="btn btn-primary btn-xs"
          onClick={recorder.startRecording}
          disabled={recorder.isRecording()}
        >
          {recorder.isRecording() ? "Listening..." : "Change"}
        </button>

        <Show when={recorder.isRecording()}>
          <button
            class="btn btn-ghost btn-xs"
            onClick={recorder.cancelRecording}
          >
            Cancel
          </button>
        </Show>
      </div>
    </div>
  );
}
