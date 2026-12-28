import { TrayIcon, TrayIconEvent } from "@tauri-apps/api/tray";
import { Menu, PredefinedMenuItem, Submenu } from "@tauri-apps/api/menu";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { defaultWindowIcon } from "@tauri-apps/api/app";
import { error } from "@tauri-apps/plugin-log";
import { disablePassthrough, togglePassthrough } from "./Passthrough";
import { store } from "./Store";
import { exit, relaunch } from "@tauri-apps/plugin-process";
import { exportGuide, importGuide } from "@/components/Zone/utils/Guide";
import {
  exportLayouts,
  importLayouts,
  resetLayoutZone,
} from "@/components/Layout/LayoutState";
import { setShowSettings } from "@/components/Settings/Settings";
import { resetTracker } from "@/components/Zone/utils/Tracker";
import { resetCharacter } from "@/components/Zone/utils/Character";
import { startTour } from "@/components/Help/Tour";
import { setShowZone } from "@/components/Zone/Zone";
import { setShowLayout } from "@/components/Layout/Layout";
import { setShowPrice } from "@/components/Price/Price";
import { setShowInventory } from "@/components/Inventory/Inventory";
import { updateCheck } from "@/components/Updater";
import { resetSession } from "@/components/Sessions/SessionsState";
import { exportTowns, importTowns } from "@/components/Zone/utils/Towns";

export async function trayIcon() {
  try {
    const sep = await PredefinedMenuItem.new({ item: "Separator" });

    const exportImportSubmenu = await Submenu.new({
      text: "Export/Import Options...",
      items: [
        {
          id: "export_guide",
          text: "Export Guide",
          action: exportGuide,
        },
        {
          id: "import_guide",
          text: "Import Guide",
          action: importGuide,
        },
        {
          id: "export_layouts",
          text: "Export Layouts",
          action: exportLayouts,
        },
        {
          id: "import_layouts",
          text: "Import Layouts",
          action: importLayouts,
        },
        {
          id: "export_towns",
          text: "Export Towns",
          action: exportTowns,
        },
        {
          id: "import_towns",
          text: "Import Towns",
          action: importTowns,
        },
      ],
    });

    const tourMenu = await Submenu.new({
      text: "Tour Options...",
      items: [
        {
          id: "complete_tour",
          text: "Complete tour",
          action: () => {
            setShowSettings(false);
            disablePassthrough();
            startTour("complete");
          },
        },
        {
          id: "zone_tour",
          text: "Zone widget",
          action: () => {
            setShowZone(true);
            setShowSettings(false);
            disablePassthrough();
            startTour("zone");
          },
        },
        {
          id: "layout_tour",
          text: "Layout widget",
          action: () => {
            setShowLayout(true);
            setShowSettings(false);
            disablePassthrough();
            startTour("layout");
          },
        },
        {
          id: "price_tour",
          text: "Price widget",
          action: () => {
            setShowPrice(true);
            setShowSettings(false);
            disablePassthrough();
            startTour("price");
          },
        },
        {
          id: "inventory_tour",
          text: "Inventory widget",
          action: async () => {
            setShowInventory(true);
            setShowSettings(false);
            disablePassthrough();
            startTour("inventory");
          },
        },
      ],
    });

    const dataSubmenu = await Submenu.new({
      text: "Advanced Storage Options...",
      items: [
        {
          id: "clear_progression",
          text: "Clear Progression",
          action: () => {
            resetTracker();
            resetLayoutZone();
            resetCharacter();
            resetSession();
          },
        },
        {
          id: "clear_all_data",
          text: "Factory Reset All Data",
          action: async () => {
            store.clear();
            await relaunch();
          },
        },
      ],
    });

    const menu = await Menu.new({
      items: [
        {
          id: "settings",
          text: "Settings",
          action: () => {
            setShowSettings(true);
            disablePassthrough();
          },
        },

        tourMenu,
        sep,
        exportImportSubmenu,
        sep,
        dataSubmenu,
        sep,
        {
          id: "update-check",
          text: "Check for Updates",
          action: () => {
            void updateCheck();
          },
        },
        {
          id: "quit",
          text: "Quit",
          action: async () => {
            await getCurrentWindow().close();
            await getCurrentWindow().minimize();
            await new Promise((r) => setTimeout(r, 800));
            await exit(0);
          },
        },
        {
          id: "",
          text: "",
        },
      ],
    });

    const options = {
      menu,
      menuOnLeftClick: true,
      icon: (await defaultWindowIcon()) ?? undefined,
      action: async (e: TrayIconEvent) => {
        if (e.type === "DoubleClick" && e.button === "Left")
          togglePassthrough();
      },
    };

    await TrayIcon.new(options);
  } catch (e) {
    error(`failed to initiate tray icon: ${e}`);
  }
}
