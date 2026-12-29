import { filePath, selectFile } from "@/lib/File";
import { createSignal, For, Match, onSettled, Show, Switch } from "solid-js";
import { ShortcutRecorder } from "../ShortcutRecorder";
import {
  character,
  resetCharacter,
  setCharacterName,
} from "../Zone/utils/Character";
import { setShowZone, showZone } from "../Zone/Zone";
import { setShowLayout, showLayout } from "../Layout/Layout";
import { setShowInventory, showInventory } from "../Inventory/Inventory";
import { setShowPrice, showPrice } from "../Price/Price";
import { setShowNotes, showNotes } from "../Notes/Notes";
import { JSX } from "@solidjs/web/jsx-runtime";
import { autoUpdate, setAutoUpdate } from "../Updater";
import { WidgetToggle } from "./WidgetToggle";
import { enablePassthrough } from "@/lib/Passthrough";
import { clearInventory } from "../Inventory/InventoryState";
import { startTour } from "../Help/Tour";
import { createPersistedSignal } from "@/lib/CreatePersistedSignal";
import { resetTracker } from "../Zone/utils/Tracker";
import { resetLayoutZone } from "../Layout/LayoutState";
import { resetSession } from "../Sessions/SessionsState";
import {
  fmtDuration,
  playtime,
  setShowSession,
  showSession,
} from "../Sessions/Sessions";
import {
  activeProfile,
  saveProfile,
  loadProfile,
  profiles,
  removeProfile,
} from "@/lib/Profiles";
import { checkKwinRule, offerKwin } from "@/lib/KWin";
import { KWinRuleCard } from "./KWinRuleCard";

const TEXT_SIZES = [
  "text-xs",
  "text-sm",
  "text-base",
  "text-lg",
  "text-xl",
] as const;

const TABS = [
  {
    id: "general",
    label: "General",
    description: "Shortcuts, character, appearance and application options.",
  },
  {
    id: "widgets",
    label: "Widgets",
    description: "Enable and configure the overlay widgets.",
  },
  {
    id: "profiles",
    label: "Profiles",
    description: "Save and switch between characters.",
  },
  {
    id: "privacy",
    label: "Data & privacy",
    description: "What Qutm reads, sends and stores on your machine.",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export const [textSlider, setTextSlider, hydrateTextSlider] =
  createPersistedSignal("textSize", 1, 1);
export const [RTL, setRTL, hydrateRTL] = createPersistedSignal(
  "RTL",
  false,
  false,
);
export const [dev, setDev, hydrateDev] = createPersistedSignal(
  "dev",
  false,
  false,
);
export const [league, setLeague, hydrateLeague] = createPersistedSignal(
  "league",
  "Conquerors of Wraeclast",
  "Conquerors of Wraeclast",
);
export const [autoWidgetWidth, setAutoWidgetWidth, hydrateAutoWidgetWidth] =
  createPersistedSignal("autoWidgetWidth", false, true);

export const textSize = () => TEXT_SIZES[textSlider()];
export const textSizeSmall = () => TEXT_SIZES[Math.max(textSlider() - 1, 0)];

export const [showSettings, setShowSettings] = createSignal(false);

export function Settings() {
  const [tab, setTab] = createSignal<TabId>("general");
  const activeTab = () => TABS.find((item) => item.id === tab()) ?? TABS[0];

  const saveAndClose = () => {
    setShowSettings(false);
    enablePassthrough();
  };

  const escape = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    saveAndClose();
  };

  onSettled(() => {
    void checkKwinRule();

    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });

  return (
    <div
      class={[
        "absolute top-1/2 left-1/2 z-20 flex h-[min(860px,calc(100dvh-2rem))] w-[min(960px,95vw)] -translate-x-1/2 -translate-y-1/2 select-none flex-col overflow-hidden rounded-box border border-base-content/10 bg-base-200 shadow-2xl",
        { hidden: !showSettings() },
      ]}
    >
      <header class="flex shrink-0 items-center justify-between border-b border-base-content/10 px-5 py-4">
        <div class="flex items-baseline gap-3">
          <h2 class="text-sm font-semibold uppercase tracking-widest opacity-80">
            Settings
          </h2>
          <span class="text-xs text-base-content/50">v0.9.13</span>
        </div>
        <span class="text-xs text-base-content/40">Esc to close</span>
      </header>

      <div class="flex min-h-0 flex-1">
        <nav class="flex w-44 shrink-0 flex-col border-r border-base-content/10 p-3 justify-between">
          <div class="flex flex-col gap-1">
            <For each={TABS}>
              {(item) => (
                <button
                  type="button"
                  aria-current={tab() === item.id ? "page" : undefined}
                  class={[
                    "rounded-field px-3 py-2 text-left text-sm transition-colors",
                    tab() === item.id
                      ? "bg-primary/15 font-medium text-primary"
                      : "text-base-content/60 hover:bg-base-content/5 hover:text-base-content",
                  ]}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                </button>
              )}
            </For>
          </div>
          <div class="flex flex-wrap gap-2">
            <a
              href="https://discord.com/invite/TfpK2fnCmF"
              target="_blank"
              rel="noopener noreferrer"
              class="w-full btn btn-sm border-none bg-[#5865F2] text-white hover:bg-[#4752c4]"
            >
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
              </svg>
              Discord
            </a>
            <a
              href="https://patreon.com/qutm"
              target="_blank"
              rel="noopener noreferrer"
              class="w-full btn btn-sm border-none bg-black text-white hover:bg-neutral-800"
            >
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46 3.765.047 4.326-4.804 6.068-7.141 1.24-1.662 2.836-2.132 4.801-2.618 3.376-.836 5.678-3.501 5.673-7.031Z" />
              </svg>
              Patreon
            </a>
          </div>
        </nav>

        <div class="flex min-h-0 flex-1 flex-col p-5">
          <div class="mb-4 shrink-0">
            <h3 class="text-base font-semibold">{activeTab().label}</h3>
            <p class="mt-0.5 text-xs text-base-content/50">
              {activeTab().description}
            </p>
          </div>

          <div class="settings-scroll min-h-0 flex-1 overflow-y-auto pr-1">
            <Switch>
              <Match when={tab() === "general"}>
                <GeneralSettings />
              </Match>
              <Match when={tab() === "widgets"}>
                <WidgetsSettings />
              </Match>
              <Match when={tab() === "profiles"}>
                <ProfilesCard />
              </Match>
              <Match when={tab() === "privacy"}>
                <PrivacySettings onOpenWidgets={() => setTab("widgets")} />
              </Match>
            </Switch>
          </div>
        </div>
      </div>

      <footer class="flex shrink-0 items-center justify-between gap-3 border-t border-base-content/10 bg-base-200 px-5 py-3">
        <p class="w-full text-[10px] leading-relaxed text-base-content/40">
          This product isn't affiliated with or endorsed by Grinding Gear Games
          in any way.
        </p>
        <div class="flex items-center gap-3">
          <Show when={!filePath()}>
            <span class="text-xs text-base-content/50">
              Select your Client.txt to continue
            </span>
          </Show>
          <button
            class="btn btn-primary btn-sm min-w-24"
            disabled={!filePath()}
            onClick={saveAndClose}
          >
            Save
          </button>
        </div>
      </footer>
    </div>
  );
}

function GeneralSettings() {
  let detailsRef!: HTMLDetailsElement;

  return (
    <div class="grid grid-cols-2 items-start gap-4">
      <div class="flex flex-col gap-4">
        <Card title="Overlay Shortcut">
          <ShortcutRecorder name="overlay" description="Show or hide overlay" />
        </Card>
        <AppearanceCard />
      </div>

      <div class="flex flex-col gap-4">
        <Card title="League">
          <label class="flex flex-col gap-1.5">
            <details ref={detailsRef} class="dropdown dropdown-center">
              <summary class="btn btn-sm btn-primary btn-soft w-full">
                {league()}
              </summary>
              <ul class="menu dropdown-content bg-base-200 border border-base-content/5 rounded-box z-1 p-2 shadow-sm min-w-70">
                <For
                  each={
                    [
                      "Conquerors of Wraeclast",
                      "HC Conquerors of Wraeclast",
                      "Standard",
                      "Hardcore",
                    ] as const
                  }
                >
                  {(choice) => (
                    <li>
                      <a
                        onClick={() => {
                          detailsRef.removeAttribute("open");
                          setLeague(choice);
                        }}
                      >
                        {choice}
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </details>
          </label>
        </Card>
        <Card title="Character Name">
          <label class="flex flex-col gap-1.5">
            <input
              type="text"
              placeholder="Enter character name"
              class="input input-sm w-full"
              disabled={!showZone()}
              value={character.name}
              onInput={(e) => setCharacterName(e.currentTarget.value.trim())}
            />
          </label>
        </Card>

        <Card title="Application">
          <ToggleRow
            label="Developer options"
            description="Enable additional debugging options"
            checked={dev()}
            onChange={setDev}
          />
          <WidgetToggle
            label="Auto-Update"
            description="Install updates automatically"
            show={autoUpdate}
            setShow={setAutoUpdate}
          />
        </Card>
      </div>
      <div class="col-span-2 flex flex-col gap-4">
        <Show when={offerKwin()}>
          <KWinRuleCard />
        </Show>
        <ClientFileField />
      </div>
    </div>
  );
}

function WidgetsSettings() {
  return (
    <div class="flex flex-col gap-4">
      <div class="grid grid-cols-2 items-start gap-4">
        <div class="flex flex-col gap-4">
          <Card title="Leveling">
            <WidgetToggle
              label="Zone"
              description="Zone Widget showing text guide for act progression"
              show={showZone}
              setShow={setShowZone}
            />
            <Show when={showZone()}>
              <div>
                <button
                  class="btn btn-soft btn-sm"
                  onClick={() => {
                    resetTracker();
                    resetLayoutZone();
                    resetCharacter();
                    resetSession();
                  }}
                >
                  Clear Progression
                </button>
              </div>
            </Show>
            <div class="border-t border-base-content/10" />
            <WidgetToggle
              label="Layout"
              description="Layout Widget showing points of interest"
              show={showLayout}
              setShow={setShowLayout}
            />
            <div class="border-t border-base-content/10" />
            <WidgetToggle
              label="Session"
              description="Tracks active playtime, excluding menus and alt-tabbing"
              show={showSession}
              setShow={setShowSession}
              badge="Beta"
            />
          </Card>
          <Card title="Utility">
            <WidgetToggle
              label="Notes"
              description="Keep notes or regexes"
              show={showNotes}
              setShow={setShowNotes}
              badge="Beta"
            />
          </Card>
        </div>
        <Card title="Item Price">
          <WidgetToggle
            label="Price"
            description="Check item price"
            show={showPrice}
            setShow={setShowPrice}
          />
          <Show when={showPrice()}>
            <ShortcutRecorder name="itemScan" description="Check item price" />
          </Show>
          <div class="border-t border-base-content/10" />
          <WidgetToggle
            label="Inventory"
            description="Scan and View inventory prices"
            show={showInventory}
            setShow={setShowInventory}
            badge="Beta"
          />
          <Show when={showInventory()}>
            <div class="flex gap-2">
              <button class="btn btn-primary btn-xs" onClick={clearInventory}>
                Clear Inventory
              </button>
            </div>
            <ShortcutRecorder
              name="scanAndAdd"
              description="Scan and add item to the inventory"
            />
          </Show>
        </Card>
      </div>
      <HelpAndTutorialsCard />
    </div>
  );
}

function Card(props: {
  title: string;
  badge?: string;
  class?: string;
  children: JSX.Element;
}) {
  return (
    <section
      class={[
        "flex flex-col gap-4 rounded-box border border-base-content/10 bg-base-100/40 p-4",
        props.class,
      ]}
    >
      <header class="flex items-center justify-between">
        <h3 class="text-xs font-semibold uppercase tracking-wider opacity-60">
          {props.title}
        </h3>
        <Show when={props.badge}>
          <span class="badge badge-warning badge-sm font-semibold">
            {props.badge}
          </span>
        </Show>
      </header>
      {props.children}
    </section>
  );
}

function ToggleRow(props: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label class="flex cursor-pointer items-center justify-between gap-4">
      <div class="flex min-w-0 flex-col">
        <span class="text-sm font-medium">{props.label}</span>
        <Show when={props.description}>
          <span class="text-xs text-base-content/50">{props.description}</span>
        </Show>
      </div>
      <input
        type="checkbox"
        class="toggle toggle-sm toggle-success"
        checked={props.checked}
        onChange={(e) => props.onChange(e.currentTarget.checked)}
      />
    </label>
  );
}

const isClientTxt = (path: string) => /(^|[\\/])Client\.txt$/.test(path);

function ClientFileField() {
  return (
    <Card title="Client file">
      <div class="flex flex-col gap-1.5">
        <div class="join w-full">
          <button class="btn btn-soft btn-sm join-item" onClick={selectFile}>
            Browse
          </button>
          <input
            type="text"
            class="input input-sm join-item flex-1 truncate font-mono"
            placeholder="Client.txt Location"
            value={filePath()}
          />
        </div>
        <Show when={!isClientTxt(filePath())}>
          <p class="text-xs text-warning">
            Locate Client.txt to enable the overlay
          </p>
        </Show>
      </div>
    </Card>
  );
}

function ProfilesCard() {
  const names = () => Object.keys(profiles);
  const [confirming, setConfirming] = createSignal<string>();

  return (
    <Card title="Saved profiles" class="h-full">
      <Show
        when={names().length}
        fallback={
          <div class="flex flex-1 flex-col items-center justify-center gap-1 rounded-field border border-dashed border-base-content/10 p-6 text-center">
            <p class="text-sm font-medium text-base-content/70">
              No saved profiles yet
            </p>
            <p class="text-xs text-base-content/50">
              Save your current character to switch between them later.
            </p>
          </div>
        }
      >
        <ul class="settings-scroll grid min-h-0 flex-1 grid-cols-2 content-start gap-1 overflow-y-auto pr-1">
          <For each={names()}>
            {(name) => {
              const p = () => profiles[name];
              return (
                <li class="flex items-center gap-2 rounded-field px-2 py-1.5 transition-colors hover:bg-base-200/60">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <span class="truncate text-sm font-medium">{name}</span>
                      <Show when={activeProfile() === name}>
                        <span class="badge badge-success badge-xs">
                          Current
                        </span>
                      </Show>
                    </div>
                    <div class="truncate text-xs text-base-content/50">
                      {p().character.class || "—"} · {p().character.level}
                      {" · "}
                      {p().tracker.zone || "No progress"}
                      {" · "}
                      {fmtDuration(0, playtime(p().session))}
                    </div>
                  </div>
                  <div class="flex shrink-0 items-center gap-1">
                    <Show
                      when={confirming() === name}
                      fallback={
                        <button
                          class="btn btn-ghost btn-square btn-sm text-base-content/35 transition-colors hover:bg-error/10 hover:text-error"
                          title={`Delete ${name}`}
                          aria-label={`Delete ${name}`}
                          onClick={() => setConfirming(name)}
                        >
                          <svg
                            class="h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            aria-hidden="true"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              d="M6 7h12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m1 0v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V7"
                            />
                          </svg>
                        </button>
                      }
                    >
                      <button
                        class="btn btn-error btn-sm"
                        onClick={() => {
                          removeProfile(name);
                          setConfirming(undefined);
                        }}
                      >
                        Delete
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        onClick={() => setConfirming(undefined)}
                      >
                        Cancel
                      </button>
                    </Show>
                    <Show when={confirming() !== name}>
                      <button
                        class="btn btn-soft btn-primary btn-sm"
                        aria-label={`Load ${name}`}
                        onClick={() => loadProfile(name)}
                      >
                        Load
                      </button>
                    </Show>
                  </div>
                </li>
              );
            }}
          </For>
        </ul>
      </Show>
      <div class="flex shrink-0 items-center justify-between gap-4">
        <p class="text-xs text-base-content/50">
          Saves character, progress and session.
        </p>
        <button
          class="btn btn-primary btn-sm shrink-0"
          onClick={saveProfile}
          disabled={!character.name}
        >
          Save current profile
        </button>
      </div>
    </Card>
  );
}

function Fact(props: { label: string; children: JSX.Element }) {
  return (
    <div class="flex flex-col gap-1">
      <dt class="text-xs font-medium text-base-content/80">{props.label}</dt>
      <dd class="text-xs leading-relaxed text-base-content/55">
        {props.children}
      </dd>
    </div>
  );
}

function PrivacySettings(props: { onOpenWidgets: () => void }) {
  return (
    <div class="flex flex-col gap-4">
      <Card title="Summary">
        <p class="text-sm leading-relaxed text-base-content/60">
          Qutm runs locally. It has no account, no telemetry, and no backend
          that stores your data.
        </p>
        <div>
          <button
            type="button"
            class="btn btn-soft btn-sm"
            onClick={() => props.onOpenWidgets()}
          >
            Widget settings
          </button>
        </div>
      </Card>

      <div class="grid grid-cols-2 items-start gap-4">
        <Card title="Reads & input">
          <dl class="flex flex-col gap-3">
            <Fact label="Client.txt">
              Read-only, used for zones, level-ups and overlay visibility.
            </Fact>
            <Fact label="Clipboard">
              One <code>Ctrl+C</code> and one clipboard read per price-check or
              inventory scan.
            </Fact>
            <Fact label="Alt+Tab">
              One press when you click out of the price check to return to the
              game.
            </Fact>
            <Fact label="Never">
              Game memory, injection, screen capture, or repeated input.
            </Fact>
          </dl>
        </Card>

        <Card title="Storage">
          <dl class="flex flex-col gap-3">
            <Fact label="Local data">
              Settings, profiles, sessions and inventory stay in a local json
              file and log file for debugging.
            </Fact>
            <Fact label="Delete">
              Remove the app to erase everything or use the factory reset to
              delete the data only.
            </Fact>
          </dl>
        </Card>
      </div>
    </div>
  );
}

function AppearanceCard() {
  return (
    <Card title="Text & layout">
      <div class="flex flex-col gap-2">
        <div class="flex items-baseline justify-between">
          <div class="flex flex-col">
            <span class="text-sm font-medium">Text size</span>
            <span class="text-xs text-base-content/50">
              Adjust the overlay's text
            </span>
          </div>
          <span class="text-xs tabular-nums opacity-60">
            {textSlider() + 1} / {TEXT_SIZES.length}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max={TEXT_SIZES.length - 1}
          value={textSlider()}
          class="range range-xs w-full"
          onInput={(e) => setTextSlider(Number(e.currentTarget.value))}
        />
        <div class="flex justify-between text-[11px] opacity-40">
          <span>Small</span>
          <span>Medium</span>
          <span>Large</span>
        </div>
      </div>
      <ToggleRow
        label="Right-to-left layout"
        description="Change the Zone Widget text direction"
        checked={RTL()}
        onChange={setRTL}
      />
      <ToggleRow
        label="Auto widget width"
        description="Let widget choose their width automatically"
        checked={autoWidgetWidth()}
        onChange={setAutoWidgetWidth}
      />
    </Card>
  );
}

const TOUR_ICONS = {
  complete: "m8 5 11 7-11 7V5Z",
  zone: "M9 20l-5.447-2.724A1 1 0 0 1 3 16.382V5.618a1 1 0 0 1 1.447-.894L9 7m0 13 6-3m-6 3V7m6 10 5.447 2.724A1 1 0 0 0 21 18.382V7.618a1 1 0 0 0-.553-.894L15 4m0 13V4m0 0L9 7",
  layout: "M3 3h18v18H3V3Zm0 6h18M9 21V9",
  price:
    "M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82ZM7 7h.01",
  inventory:
    "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16ZM3.3 7l8.7 5 8.7-5M12 22V12",
  session: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2",
} as const;

function TourIcon(props: { d: string; class?: string }) {
  return (
    <svg
      class={props.class ?? "h-3.5 w-3.5"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={props.d} />
    </svg>
  );
}

function TourButton(props: {
  label: string;
  icon: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      class="group flex items-center gap-1.5 rounded-field border border-base-content/10 bg-base-100/30 px-2.5 py-1.5 text-xs font-medium text-base-content/70 transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-base-content"
      onClick={() => props.onClick()}
    >
      <span class="text-base-content/40 transition-colors group-hover:text-primary">
        <TourIcon d={props.icon} />
      </span>
      {props.label}
    </button>
  );
}

function HelpAndTutorialsCard() {
  const hasWidgetTours = () =>
    showZone() ||
    showLayout() ||
    showPrice() ||
    showInventory() ||
    showSession();

  return (
    <Card title="Help & tutorials">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-field border border-primary/15 bg-primary/5 px-3 py-2">
        <div class="flex min-w-0 items-center gap-2.5">
          <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
            <TourIcon d={TOUR_ICONS.complete} class="h-4 w-4" />
          </span>
          <div class="min-w-0">
            <p class="text-sm font-medium">Take the full tour</p>
            <p class="truncate text-xs text-base-content/50">
              A guided walkthrough of every enabled widget.
            </p>
          </div>
        </div>
        <button
          type="button"
          class="btn btn-primary btn-sm gap-1.5"
          onClick={() => {
            setShowSettings(false);
            startTour("complete");
          }}
        >
          <TourIcon d={TOUR_ICONS.complete} />
          Start tour
        </button>
      </div>

      <Show
        when={hasWidgetTours()}
        fallback={
          <p class="text-xs text-base-content/50">
            Enable a widget to unlock its tour.
          </p>
        }
      >
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-base-content/40">
            Widget tours
          </span>
          <Show when={showZone()}>
            <TourButton
              label="Zone"
              icon={TOUR_ICONS.zone}
              onClick={() => {
                setShowSettings(false);
                startTour("zone");
              }}
            />
          </Show>
          <Show when={showLayout()}>
            <TourButton
              label="Layout"
              icon={TOUR_ICONS.layout}
              onClick={() => {
                setShowSettings(false);
                startTour("layout");
              }}
            />
          </Show>
          <Show when={showPrice()}>
            <TourButton
              label="Price"
              icon={TOUR_ICONS.price}
              onClick={() => {
                setShowSettings(false);
                startTour("price");
              }}
            />
          </Show>
          <Show when={showInventory()}>
            <TourButton
              label="Inventory"
              icon={TOUR_ICONS.inventory}
              onClick={() => {
                setShowSettings(false);
                startTour("inventory");
              }}
            />
          </Show>
          <Show when={showSession()}>
            <TourButton
              label="Session"
              icon={TOUR_ICONS.session}
              onClick={() => {
                setShowSettings(false);
                startTour("session");
              }}
            />
          </Show>
        </div>
      </Show>
    </Card>
  );
}
