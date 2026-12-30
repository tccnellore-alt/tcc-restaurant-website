/* Customer menu availability overlay — always reconcile both states from Order Desk. */
(function () {
  const style = document.createElement("style");
  style.textContent = ".menu-page .m-item.tcc-menu-sold-out{opacity:.55!important;filter:grayscale(.72);cursor:not-allowed!important}.menu-page .m-item .availability-status{display:inline-flex;align-items:center;margin-left:7px;padding:3px 7px;border-radius:999px;background:#a8322b;color:#fff;font:800 9px/1.2 Arial,sans-serif;letter-spacing:.04em;vertical-align:middle}.menu-page .m-item.tcc-menu-sold-out button{opacity:.5}.tcc-combo-card.tcc-combo-sold-out{opacity:.58;filter:grayscale(.65)}.tcc-combo-availability{display:inline-flex;margin:0 0 9px;padding:5px 9px;border-radius:999px;background:#fff0ef;color:#b42318;font:800 10px/1.2 Arial,sans-serif}.tcc-combo-card.tcc-combo-sold-out .tcc-combo-select{background:#ddd!important;color:#777!important;cursor:not-allowed!important}";
  document.head.append(style);

  const API = "https://pcxsdypqlavtulidpydn.supabase.co/functions/v1/tcc-orders?action=menu-availability";
  const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjeHNkeXBxbGF2dHVsaWRweWRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2NzM3MjcsImV4cCI6MjExMDI0OTcyN30.RJ6Q8gcGbC-cfX93oG-6Y7-YGpNkUCDzkrDioTHgM_A";
  const clean = value => (value || "").replace(/\\s+/g, " ").trim();
  const legacyName = name => name === "Coleslaw Sandwich" ? "Cold Sandwich" : name;
  const normaliseName = name => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  function nameOf(card) {
    const heading = card.querySelector("h3");
    const clone = heading?.cloneNode(true);
    clone?.querySelectorAll(".tcc-bestseller-badge,.tcc-new-arrival-badge,.tcc-special-badge,.tcc-sales-proof-badge,.food-badge,.availability-status,[aria-label='TCC Special'],[class*='bestseller'],[class*='best-seller']").forEach(node => node.remove());
    return clean(clone?.textContent || heading?.textContent);
  }

  function setCardAvailability(card, soldOut) {
    card.classList.toggle("tcc-menu-sold-out", soldOut);
    let badge = card.querySelector(".availability-status");

    if (soldOut) {
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "availability-status";
        badge.textContent = "Temporarily Sold Out";
        card.querySelector("h3")?.append(" ", badge);
      }
      card.querySelectorAll("button,[role='button']").forEach(button => {
        if (!("tccAvailabilityWasDisabled" in button.dataset)) {
          button.dataset.tccAvailabilityWasDisabled = String(button.disabled);
          button.dataset.tccAvailabilityAria = button.hasAttribute("aria-disabled") ? button.getAttribute("aria-disabled") : "__unset__";
        }
        button.disabled = true;
        button.setAttribute("aria-disabled", "true");
      });
      return;
    }

    badge?.remove();
    card.querySelectorAll("button,[role='button']").forEach(button => {
      if ("tccAvailabilityWasDisabled" in button.dataset) {
        button.disabled = button.dataset.tccAvailabilityWasDisabled === "true";
        const previousAria = button.dataset.tccAvailabilityAria;
        if (previousAria === "__unset__") button.removeAttribute("aria-disabled");
        else button.setAttribute("aria-disabled", previousAria);
        delete button.dataset.tccAvailabilityWasDisabled;
        delete button.dataset.tccAvailabilityAria;
      }
    });
  }

  async function apply() {
    const cards = [...document.querySelectorAll(".menu-page .m-item")];
    cards.forEach(card => {
      const category = clean(card.closest(".menu-group[data-group],.menu-section[data-group]")?.getAttribute("data-group") || "Menu");
      card.dataset.productKey = (category + "|" + legacyName(nameOf(card))).toLowerCase();
    });

    try {
      const response = await fetch(API, {
        headers: { apikey: KEY, Authorization: "Bearer " + KEY },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Availability request failed: " + response.status);

      const data = await response.json();
      const records = data.overrides || data.items || [];
      const byKey = new Map(records.map(item => [String(item.product_key || "").toLowerCase(), item]));
      const byName = new Map();
      records.forEach(item => {
        const key = normaliseName(String(item.product_key || "").split("|").pop());
        if (!byName.has(key)) byName.set(key, []);
        byName.get(key).push(item);
      });

      cards.forEach(card => {
        const nameKey = normaliseName(legacyName(nameOf(card)));
        const exact = byKey.get(card.dataset.productKey);
        const candidates = byName.get(nameKey) || [];
        // Only use name fallback when it is unambiguous; never let another
        // category's duplicate product name override this card's own state.
        const item = exact || (candidates.length === 1 ? candidates[0] : null);
        setCardAvailability(card, item?.availability === "sold_out");
      });

      const sold = name => (byName.get(normaliseName(name)) || []).some(item => item.availability === "sold_out");
      document.querySelectorAll(".tcc-combo-card").forEach(combo => {
        const name = clean(combo.querySelector("h3")?.textContent);
        const key = ("TCC Combos|" + name).toLowerCase();
        const override = byKey.get(key);
        const isPizza = combo.dataset.comboId === "pizza-and-chill";
        const autoSold = isPizza && !override && sold("The Farmer’s Pizza") && sold("BBQ Chicken Pizza");
        const isSold = override ? override.availability === "sold_out" : autoSold;

        combo.classList.toggle("tcc-combo-sold-out", isSold);
        let badge = combo.querySelector(".tcc-combo-availability");
        if (isSold) {
          if (!badge) {
            badge = document.createElement("span");
            badge.className = "tcc-combo-availability";
            badge.textContent = "Temporarily Sold Out";
            combo.querySelector(".tcc-combo-content")?.prepend(badge);
          }
        } else {
          badge?.remove();
        }

        const button = combo.querySelector(".tcc-combo-select");
        if (button) {
          if (!button.dataset.defaultLabel) button.dataset.defaultLabel = button.textContent;
          button.disabled = isSold;
          button.setAttribute("aria-disabled", String(isSold));
          button.textContent = isSold ? "Temporarily Sold Out" : button.dataset.defaultLabel;
        }
      });
    } catch (error) {
      console.warn("TCC menu availability refresh failed", error);
    }
  }

  document.addEventListener("click", event => {
    if (event.target.closest(".m-item.tcc-menu-sold-out")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply, { once: true });
  else apply();
})();
