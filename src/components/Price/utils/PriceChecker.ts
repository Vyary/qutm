import { checkOverviews, overviews, ts } from "@/lib/Overviews";
import { fetch } from "@tauri-apps/plugin-http";
import { error, info } from "@tauri-apps/plugin-log";
import { RateLimiter, updateTimes } from "./RateLimiter";
import { Item, Prices } from "./Types";
import { league } from "@/components/Settings/Settings";
import pkg from "../../../../package.json";
import { checkMods } from "./Mods";
import { createSignal } from "solid-js";

export interface Listing {
  indexed: string;
  price: {
    amount: number;
    currency: string;
  };
  fee: number;
}

export interface SearchItem {
  listing: Listing;
}

export interface SearchResponse {
  result: SearchItem[];
}

export interface SearchResult {
  id: string;
  complexity: number;
  result: string[];
  total: number;
  inexact: boolean;
}

export interface PriceCheckResult {
  prices: Prices[];
  timeout: number;
}

export const [fetching, setFetching] = createSignal(false);
export const [fetchStep, setFetchStep] = createSignal(0);
export const maxFetchSteps = 8;

function StaticTimeAgo(timestamp: string) {
  const past = Date.parse(timestamp);
  if (Number.isNaN(past)) return "";

  const s = Math.floor((Date.now() - past) / 1000);
  if (s < 60) return "just now";

  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;

  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;

  return `${Math.floor(h / 24)}d ago`;
}

export const OverviewsPrice = async (item: Item): Promise<Prices[]> => {
  let s = performance.now();
  await checkOverviews();
  await checkMods();
  info(`checking overviews took: ${(performance.now() - s).toFixed(2)}ms`);

  if (item.name === undefined) return [];

  const itemO = overviews[item.name.value];
  if (itemO) {
    const maxCurr = itemO.maxVolumeCurrency;
    return [
      {
        amount:
          itemO.prices[
            maxCurr == "exalted"
              ? "exalted"
              : maxCurr == "chaos"
                ? "chaos"
                : "divine"
          ],
        currency: itemO.maxVolumeCurrency,
        listed: StaticTimeAgo(new Date(ts()).toISOString()),
      },
    ];
  }

  return [];
};

export const PriceCheck = async (query: string): Promise<PriceCheckResult> => {
  setFetching(false);
  setFetchStep(0);
  try {
    setFetching(true);
    let s = performance.now();

    const rateLimit = RateLimiter();
    if (rateLimit) {
      return { prices: [], timeout: rateLimit };
    }
    info(`ratelimiter took: ${(performance.now() - s).toFixed(2)}ms`);

    setFetchStep(1);

    s = performance.now();
    const searchReq = await fetch(
      `https://www.pathofexile.com/api/trade2/search/poe2/${league()}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "User-Agent": `Qutm/${pkg.version} (contact: https://qutm.app)`,
        },
        body: query,
      },
    );
    info(`search request took: ${(performance.now() - s).toFixed(2)}ms`);

    setFetchStep(2);

    const retryAfter = Number(searchReq.headers.get("retry-after"));
    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      info(`retry-after is hit: ${retryAfter}s`);
      return { prices: [], timeout: retryAfter * 1000 };
    }

    s = performance.now();
    const ipState = searchReq.headers.get("x-rate-limit-ip-state");
    updateTimes(ipState ?? "0:10:0,0:60:0,0:300:0,0:21600:0");
    info(`updateTimes took: ${(performance.now() - s).toFixed(2)}ms`);

    if (!searchReq.ok) {
      setFetching(false);
      return { prices: [], timeout: 0 };
    }

    setFetchStep(3);

    const sqData: SearchResult = await searchReq.json();

    setFetchStep(4);

    if (!sqData.result) {
      setFetching(false);
      return { prices: [], timeout: 0 };
    }

    setFetchStep(5);

    s = performance.now();
    const searchRes = await fetch(
      "https://www.pathofexile.com/api/trade2/fetch/" +
        sqData?.result?.slice(0, 10).join(","),
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": `Qutm/${pkg.version} (contact: https://qutm.app)`,
        },
      },
    );
    info(`search result took: ${(performance.now() - s).toFixed(2)}ms`);

    setFetchStep(6);

    const srData: SearchResponse = await searchRes.json();

    setFetchStep(7);

    s = performance.now();
    const prices = srData?.result?.map((r) => {
      return {
        amount: r.listing.price.amount,
        currency: r.listing.price.currency,
        listed: StaticTimeAgo(r.listing.indexed),
      };
    });
    info(`price conversion took: ${(performance.now() - s).toFixed(2)}ms`);

    setFetchStep(8);

    if (prices?.length) {
      return { prices: prices, timeout: 0 };
    }

    setFetching(false);
    return { prices: [], timeout: 0 };
  } catch (e) {
    setFetching(false);
    error(`failed to get prices: ${e}`);
    return { prices: [], timeout: 0 };
  }
};
