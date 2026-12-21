import { error, info, warn } from "@tauri-apps/plugin-log";
import {
  Item,
  ItemMod,
  MinMax,
  PoeStatGroup,
  PoeTradeQueryPayload,
  Toggleable,
} from "./Types";
import { createMemo } from "solid-js";
import { mods } from "./Mods";
import { ITEM_CLASSES } from "./ItemClasses";

const convertToCategory = (itemClass: string) => {
  const c = ITEM_CLASSES[itemClass];
  if (c) return c.id;

  error(`--> no category found for: ${itemClass} <--`);
  return "";
};

export const findModId = (modType: string, modText: string) => {
  const id = mods?.[modType]?.[modText];

  if (id) info(`[${modType}][${modText}] -> id=${id}`);
  if (id) return id;

  warn(`[${modType}][${modText}] -> no id found`);
};

const modIdExceptions = (
  id: string,
  category: string,
  rarity: string,
): string => {
  // explicit.stat_2704225257 - is never used
  if (id == "explicit.stat_2704225257") {
    return "explicit.stat_3981240776";
  }

  // maximum Energy Shield / maximum Energy Shield (Local)
  if (
    id == "explicit.stat_3489782002" &&
    category != "Amulets" &&
    category != "Jewel"
  ) {
    return "explicit.stat_4052037485";
  }

  // # to Evasion Rating / # to Evasion Rating (local)
  if (
    id == "explicit.stat_2144192055" &&
    category != "Amulets" &&
    category != "Rings"
  ) {
    return "explicit.stat_53045048";
  }

  // # to Accuracy Rating / # to Accuracy Rating (Local)
  if (
    id == "explicit.stat_803737631" &&
    category != "Gloves" &&
    category != "Helmet" &&
    category != "Rings" &&
    category != "Quiver" &&
    category != "Amulets"
  ) {
    return "explicit.stat_691932474";
  }

  // increased Evasion Rating / increased Evasion Rating (Local)
  if (
    id == "explicit.stat_2106365538" &&
    category != "Amulets" &&
    category != "Rings"
  ) {
    return "explicit.stat_124859000";
  }

  // # to Armour / # to Armour (Local)
  if (
    id == "explicit.stat_809229260" &&
    category != "Belts" &&
    category != "Bows"
  ) {
    return "explicit.stat_3484657501";
  }

  // increased Armour / increased Armour (Local)
  if (
    id == "explicit.stat_2866361420" &&
    category != "Amulets" &&
    category != "Rings"
  ) {
    return "explicit.stat_1062208444";
  }

  // increased Attack Speed / increased Attack Speed (Local)
  if (
    id == "explicit.stat_681332047" &&
    category != "Quiver" &&
    category != "Jewel" &&
    category != "Rings" &&
    category != "Gloves"
  ) {
    return "explicit.stat_210067635";
  }

  // #% increased Block chance // #% increased Block chance (Local)
  if (
    id == "explicit.stat_4147897060" &&
    category != "Amulets" &&
    category != "Jewel"
  ) {
    return "explicit.stat_2481353198";
  }

  // Crown of Thorns - Pain Attunement
  if (id == "explicit.stat_3831171903|7" && category == "Helmets") {
    return "explicit.stat_98977150";
  }

  if (id == "explicit.stat_1416406066" && category != "Amulets") {
    return "explicit.stat_3984865854";
  }

  // Decompose has 2 variants for a wep and boots
  if (id == "skill.corpse_cloud" && category == "Boots") {
    id = "skill.corpse_cloud_triggered";
  }

  // to all Attributes
  if (
    id == "explicit.stat_2897413282" &&
    (category == "Amulets" || category == "Rings")
  ) {
    id = "explicit.stat_1379411836";
  }

  // Grants Skill: Level # Blink
  if (id == "skill.blink_reservation" && category == "Body Armours") {
    id = "skill.blink";
  }

  // # to all Attributes
  if (
    id == "explicit.stat_2897413282" &&
    (category == "Body Armours" || category == "Amulets") &&
    rarity == "Unique"
  ) {
    id = "explicit.stat_1379411836";
  }

  // #% more Spell Damage
  if (id == "explicit.stat_3217704906" && category == "Wands") {
    id = "explicit.stat_586295982";
  }

  // #% more Spell Damage
  if (id == "explicit.stat_3217704906" && category == "Staves") {
    id = "explicit.stat_2886964002";
  }

  // Blood Magic on jewel and uniques is different
  if (id == "explicit.stat_3831171903|5" && category != "Jewels") {
    id = "explicit.stat_2801937280";
  }

  // Enemies in your Presence are Blinded - 2 variants body and helmet
  if (id == "explicit.stat_1464727508" && category != "Helmets") {
    id = "explicit.stat_2080373320";
  }

  // Vaal Pact
  if (id == "explicit.stat_3831171903|20" && category != "Jewels") {
    id = "explicit.stat_2257118425";
  }

  // Unwavering Stance
  if (id == "explicit.stat_3831171903|3" && category != "Jewels") {
    id = "explicit.stat_1683578560";
  }

  return id;
};

// Item key -> trade API key, for filter groups whose names differ.
const MAP_KEYS: Record<string, string> = {
  bonus: "map_bonus",
  iir: "map_iir",
  magicMonsters: "map_magic_monsters",
  packsize: "map_packsize",
  rareMonsters: "map_rare_monsters",
  revives: "map_revives",
  tier: "map_tier",
};

const MISC_KEYS: Record<string, string> = {
  areaLevel: "area_level",
  corrupted: "corrupted",
  crafted: "crafted",
  desecrated: "desecrated",
  foreseeing: "foreseeing",
  fractured: "fractured_item",
  gemLevel: "gem_level",
  gemSockets: "gem_sockets",
  identified: "identified",
  mirrored: "mirrored",
  mutated: "mutated",
  sanctified: "sanctified",
  sanctumGold: "sanctum_gold",
  stackSize: "stack_size",
  twiceCorrupted: "twice_corrupted",
  unidentifiedTier: "unidentified_tier",
  veiled: "veiled",
};

const EQ_KEYS: Record<string, string> = {
  reloadTime: "reload_time",
  sockets: "total_augment_sockets",
};

const isEnabled = <T>(t?: Toggleable<T>): t is Toggleable<T> =>
  t !== undefined && !t.disabled;

const toRange = (v: MinMax): MinMax => ({ min: v.min, max: v.max });

const applyFilters = (
  target: { filters: Record<string, unknown> },
  source: Record<string, Toggleable<MinMax | boolean | string> | undefined>,
  keyMap: Record<string, string> = {},
): boolean => {
  let any = false;

  for (const [key, t] of Object.entries(source)) {
    if (!isEnabled(t)) continue;

    const apiKey = keyMap[key] ?? key;
    const value = t.value;

    target.filters[apiKey] =
      typeof value === "object" ? toRange(value) : { option: value };
    any = true;
  }

  return any;
};

const toStatFilter = (mod: ItemMod, id: string) => ({
  disabled: mod.disabled,
  id,
  value: { min: mod.min, max: mod.max },
});

export const buildStats = (item: Item): PoeStatGroup[] => {
  const category = item.TypeFilters.filters.category.value;
  const rarity = item.TypeFilters.filters.rarity?.value || "Normal";

  return [
    {
      type: "and",
      filters: [
        ...item.skill.map((m) =>
          toStatFilter(m, modIdExceptions(m.id, category, rarity)),
        ),
        ...item.enhancement.map((m) => toStatFilter(m, m.id)),
        ...item.implicit.map((m) => toStatFilter(m, m.id)),
        ...item.runes.map((m) => toStatFilter(m, m.id)),
      ],
    },
    {
      type: "and",
      filters: item.explicit.map((m) => {
        let id = modIdExceptions(m.id, category, rarity);

        if (m.fractured && !m.fractured.disabled) {
          id = findModId("fractured", m.mod) ?? id;
        }

        return toStatFilter(m, id);
      }),
    },
  ];
};

export const buildQuery = (item: Item): PoeTradeQueryPayload => {
  const category = item.TypeFilters.filters.category.value;
  const { rarity, ilvl, quality } = item.TypeFilters.filters;
  const rarityValue = rarity?.value;

  const payload: PoeTradeQueryPayload = {
    query: {
      filters: {
        equipment_filters: { disabled: true, filters: {} },
        misc_filters: { disabled: true, filters: {} },
        req_filters: { disabled: true, filters: {} },
        type_filters: { filters: {} },
        map_filters: { disabled: true, filters: {} },
      },
      status: { option: "securable" },
    },
    sort: { price: "asc" },
  };

  const query = payload.query!;
  const filters = query.filters!;

  // Name / type / term
  if (isEnabled(item.name) && item.name.value != "") {
    if (rarityValue == "Unique" && item.type?.value) {
      query.name = item.name.value;
    } else if (rarityValue != "Rare") {
      query.term = item.name.value;
    }
  }

  if (isEnabled(item.type) && item.type.value != "") {
    query.type = item.type.value;
  }

  query.stats = buildStats(item);

  // Type filters
  const typeFilters = filters.type_filters!.filters;

  typeFilters.category = { option: convertToCategory(category) };

  if (isEnabled(rarity)) {
    typeFilters.rarity = { option: rarity.value.toLowerCase() };
  }
  if (isEnabled(ilvl)) typeFilters.ilvl = toRange(ilvl.value);
  if (isEnabled(quality)) typeFilters.quality = toRange(quality.value);

  // Equipment filters
  if (
    !item.EquipmentFilters.disabled &&
    applyFilters(
      filters.equipment_filters!,
      item.EquipmentFilters.filters,
      EQ_KEYS,
    )
  ) {
    filters.equipment_filters!.disabled = false;
  }

  // Requirements
  if (
    !item.ReqFilters.disabled &&
    applyFilters(filters.req_filters!, item.ReqFilters.filters)
  ) {
    filters.req_filters!.disabled = false;
  }

  // Map filters
  if (
    !item.MapFilters.disabled &&
    applyFilters(filters.map_filters!, item.MapFilters.filters, MAP_KEYS)
  ) {
    filters.map_filters!.disabled = false;
  }

  // Miscellaneous
  if (
    !item.MiscFilters.disabled &&
    applyFilters(filters.misc_filters!, item.MiscFilters.filters, MISC_KEYS)
  ) {
    filters.misc_filters!.disabled = false;
  }

  return payload;
};

export const createQuery = (item: Item) => createMemo(() => buildQuery(item));
