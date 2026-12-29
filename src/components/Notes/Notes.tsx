import {
  createSignal,
  createStore,
  For,
  onSettled,
  Show,
  snapshot,
} from "solid-js";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { WidgetBase } from "../WidgetBase";
import { createPersistedSignal } from "@/lib/CreatePersistedSignal";
import { store } from "@/lib/Store";

export const [showNotes, setShowNotes, hydrateNotes] = createPersistedSignal(
  "showNotes",
  false,
  false,
);

type Note = { id: string; title: string; body: string };

const [notes, setNotes] = createStore<Note[]>([]);
let loaded = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

const persist = async () => {
  await store.set("notes", snapshot(notes));
  await store.save();
};

const save = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void persist(), 300);
};

const load = async () => {
  const saved = await store.get<Note[]>("notes");
  if (saved) setNotes(() => saved);
};

export function Notes() {
  const [copied, setCopied] = createSignal<string>();
  const [confirming, setConfirming] = createSignal<string>();
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  onSettled(() => {
    if (!loaded) {
      loaded = true;
      void load();
    }

    return () => {
      clearTimeout(saveTimer);
      void persist();
    };
  });

  const addNote = () => {
    setNotes((s) => {
      s.push({ id: crypto.randomUUID(), title: "", body: "" });
    });
    save();
  };

  const updateNote = (id: string, field: "title" | "body", value: string) => {
    setNotes((s) => {
      const note = s.find((n) => n.id === id);
      if (note) note[field] = value;
    });
    save();
  };

  const removeNote = (id: string) => {
    setNotes((s) => {
      const i = s.findIndex((n) => n.id === id);
      if (i !== -1) s.splice(i, 1);
    });
    save();
  };

  const copyBody = async (note: Note) => {
    await writeText(note.body);
    setCopied(note.id);
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => setCopied(undefined), 1000);
  };

  return (
    <WidgetBase
      id="notes"
      name="notes"
      defaultPos={{ x: 20, y: 500 }}
      defaultWidth={320}
      defaultTransparency={85}
      transparencySlider
    >
      <div class="flex flex-col gap-2 p-3">
        <div class="flex items-center justify-between">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-base-content/50">
            Notes
          </h2>
          <button class="btn btn-soft btn-xs" onClick={addNote}>
            Add note
          </button>
        </div>

        <For
          each={notes}
          keyed={(note) => note.id}
          fallback={
            <p class="text-xs text-base-content/50">
              No notes yet. Add one to get started.
            </p>
          }
        >
          {(note) => (
            <div class="flex flex-col gap-1 rounded-xl border border-base-content/10 bg-base-content/5 p-2">
              <div class="flex items-center gap-1">
                <input
                  type="text"
                  placeholder="Title"
                  class="input input-ghost input-sm flex-1 font-semibold"
                  value={note().title}
                  onInput={(e) =>
                    updateNote(note().id, "title", e.currentTarget.value)
                  }
                />
                <Show
                  when={confirming() === note().id}
                  fallback={
                    <button
                      class="btn btn-ghost btn-xs"
                      aria-label="Remove note"
                      onClick={() => setConfirming(note().id)}
                    >
                      Remove
                    </button>
                  }
                >
                  <button
                    class="btn btn-error btn-xs"
                    onClick={() => {
                      removeNote(note().id);
                      setConfirming(undefined);
                    }}
                  >
                    Confirm
                  </button>
                  <button
                    class="btn btn-ghost btn-xs"
                    onClick={() => setConfirming(undefined)}
                  >
                    Cancel
                  </button>
                </Show>
              </div>
              <div class="relative">
                <textarea
                  rows={1}
                  placeholder="Body"
                  class="textarea textarea-ghost textarea-sm min-h-0 h-8 resize-none pr-9"
                  value={note().body}
                  onInput={(e) =>
                    updateNote(note().id, "body", e.currentTarget.value)
                  }
                />
                <button
                  class="btn btn-ghost btn-xs btn-square absolute right-1 top-1"
                  aria-label="Copy body"
                  title="Copy body"
                  onClick={() => void copyBody(note())}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    {copied() === note().id ? (
                      <path d="M20 6 9 17l-5-5" />
                    ) : (
                      <>
                        <rect width="14" height="14" x="8" y="8" rx="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>
          )}
        </For>
      </div>
    </WidgetBase>
  );
}
