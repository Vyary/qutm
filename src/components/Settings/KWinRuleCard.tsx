import { applyKwinRule, kwinBusy, kwinError } from "@/lib/KWin";
import { Show } from "solid-js";

export function KWinRuleCard() {
  return (
    <section class="flex flex-col gap-4 rounded-box border border-base-content/10 bg-base-100/40 p-4">
      <header class="flex items-center justify-between">
        <h3 class="text-xs font-semibold uppercase tracking-wider opacity-60">
          KDE window rule
        </h3>
        <span class="badge badge-primary badge-sm font-semibold">
          Recommended
        </span>
      </header>

      <p class="text-sm leading-relaxed text-base-content/70">
        On KDE Plasma with Wayland the game can cover the overlay. A window rule
        keeps Qutm above other windows. You can remove it later in System
        Settings → Window Rules.
      </p>

      <Show when={kwinError()}>
        <div role="alert" class="alert alert-error alert-soft py-2 text-sm">
          <span>{kwinError()}</span>
        </div>
      </Show>

      <div class="flex items-center justify-between gap-3">
        <span class="text-xs text-base-content/50">
          Applied immediately, no restart needed.
        </span>
        <button
          type="button"
          class="btn btn-primary btn-sm min-w-32"
          disabled={kwinBusy()}
          onClick={() => void applyKwinRule()}
        >
          {kwinBusy() ? "Applying…" : "Apply rule"}
        </button>
      </div>
    </section>
  );
}
