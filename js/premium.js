/**
 * Brisa do Sol Açaí — Página Linha Premium (Copo Trufado 400ml)
 */
(function () {
  window.BRISA_STORE.mountSharedChrome("premium");

  const D = window.BRISA_DATA;
  const EXTRA = D.STORE.extraPrice;
  const cups = D.PREMIUM_CUPS;

  const params = new URLSearchParams(window.location.search);
  const slugParam = params.get("sabor");
  const initialCup = cups.find((c) => c.slug === slugParam) || cups[0];

  const EXTRA_OPTIONS = [
    "Leite em Pó",
    "Granola",
    "Paçoca",
    "Bis",
    "Ovomaltine",
    "Gotas de Chocolate",
    "Banana",
    "Uva",
    "Leite Condensado"
  ];

  const ALT_CREAMS = D.CREAMS.filter((c) => c !== "Açaí");

  const state = {
    cupId: initialCup.id,
    useCustomBase: false,
    customCream: ALT_CREAMS[0],
    extras: [],
    qty: 1
  };

  function getActiveCup() {
    return cups.find((c) => c.id === state.cupId) || cups[0];
  }

  function renderShowcase() {
    const cup = getActiveCup();
    const unitPrice = cup.price + state.extras.length * EXTRA;

    // Thumbs
    const thumbsEl = document.getElementById("premiumThumbs");
    thumbsEl.innerHTML = cups
      .map(
        (c) => `
      <button type="button" class="thumb-tab ${c.id === cup.id ? "active" : ""}" data-cup-id="${c.id}" title="${c.name}">
        <img src="${c.image}" alt="${c.name}">
      </button>
    `
      )
      .join("");

    thumbsEl.querySelectorAll("[data-cup-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cupId = btn.dataset.cupId;
        state.qty = 1;
        renderShowcase();
      });
    });

    // Main image & details
    document.getElementById("premiumMainImg").src = cup.image;
    document.getElementById("premiumMainImg").alt = `Copo Trufado ${cup.name} 400ml`;
    document.getElementById("premiumMainBox").style.background = cup.tileBg;

    document.getElementById("premiumTitle").textContent = `Copo Trufado ${cup.name}`;
    document.getElementById("premiumRatingText").textContent = `(${cup.rating}/5 • Copo Trufado 400 ml)`;
    document.getElementById("premiumPrice").textContent = window.BRISA_STORE.money(unitPrice);
    document.getElementById("premiumDesc").textContent = cup.fullDesc;

    document.getElementById("premiumLayersList").innerHTML = cup.layers
      .map((layer) => `<li>${window.BRISA_STORE.escapeHtml(layer)}</li>`)
      .join("");

    // Flavor chips
    const flavorChipsEl = document.getElementById("premiumFlavorChips");
    flavorChipsEl.innerHTML = cups
      .map(
        (c) => `
      <button type="button" class="ing-chip ${c.id === cup.id ? "selected" : ""}" data-select-cup="${c.id}">
        <span>${c.name}</span>
        <span class="chip-tag">${window.BRISA_STORE.money(c.price)}</span>
      </button>
    `
      )
      .join("");

    flavorChipsEl.querySelectorAll("[data-select-cup]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cupId = btn.dataset.selectCup;
        state.qty = 1;
        renderShowcase();
      });
    });

    // Base toggle
    document.getElementById("baseDefaultBtn").classList.toggle("active", !state.useCustomBase);
    document.getElementById("baseCustomBtn").classList.toggle("active", state.useCustomBase);
    document.getElementById("customCreamSelector").classList.toggle("hidden", !state.useCustomBase);

    const baseBadge = document.getElementById("premiumBaseBadge");
    baseBadge.textContent = state.useCustomBase ? "Sob Encomenda (1 dia)" : "Pronta Entrega";
    baseBadge.classList.toggle("over", state.useCustomBase);

    // Alt creams
    const altEl = document.getElementById("premiumAltCreams");
    altEl.innerHTML = ALT_CREAMS.map(
      (cr) => `
      <button type="button" class="ing-chip ${state.customCream === cr ? "selected" : ""}" data-alt-cream="${window.BRISA_STORE.escapeHtml(cr)}">
        ${window.BRISA_STORE.escapeHtml(cr)}
      </button>
    `
    ).join("");

    altEl.querySelectorAll("[data-alt-cream]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.customCream = btn.dataset.altCream;
        renderShowcase();
      });
    });

    // Extras
    const extraEl = document.getElementById("premiumExtraChips");
    extraEl.innerHTML = EXTRA_OPTIONS.map((item) => {
      const active = state.extras.includes(item);
      return `
        <button type="button" class="ing-chip ${active ? "selected is-extra" : ""}" data-prem-extra="${window.BRISA_STORE.escapeHtml(item)}">
          <span>${window.BRISA_STORE.escapeHtml(item)}</span>
          <span class="chip-tag">+ R$ 2</span>
        </button>
      `;
    }).join("");

    extraEl.querySelectorAll("[data-prem-extra]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.premExtra;
        if (state.extras.includes(val)) {
          state.extras = state.extras.filter((x) => x !== val);
        } else {
          state.extras.push(val);
        }
        renderShowcase();
      });
    });

    document.getElementById("premQtyValue").textContent = state.qty;
    document.getElementById("addPremiumLabel").textContent = `Adicionar ao Carrinho • ${window.BRISA_STORE.money(
      unitPrice * state.qty
    )}`;
  }

  document.getElementById("baseDefaultBtn").addEventListener("click", () => {
    state.useCustomBase = false;
    renderShowcase();
  });

  document.getElementById("baseCustomBtn").addEventListener("click", () => {
    state.useCustomBase = true;
    renderShowcase();
  });

  document.getElementById("premQtyMinus").addEventListener("click", () => {
    state.qty = Math.max(1, state.qty - 1);
    renderShowcase();
  });

  document.getElementById("premQtyPlus").addEventListener("click", () => {
    state.qty += 1;
    renderShowcase();
  });

  document.getElementById("addPremiumBtn").addEventListener("click", () => {
    const cup = getActiveCup();
    const unitPrice = cup.price + state.extras.length * EXTRA;
    const details = [
      state.useCustomBase
        ? `Base de creme: ${state.customCream} (Sob encomenda — 1 dia)`
        : "Base padrão: Açaí"
    ];
    if (state.extras.length) {
      details.push(`Acréscimos (+ R$ 2,00 cada): ${state.extras.join(", ")}`);
    }

    window.BRISA_STORE.addItem({
      productId: cup.id,
      name: `Copo Trufado ${cup.name}`,
      subtitle: "Linha Premium • 400 ml",
      size: "400 ml",
      image: cup.image,
      tileBg: cup.tileBg,
      unitPrice,
      qty: state.qty,
      details,
      isAdvanceOrder: state.useCustomBase
    });
  });

  // Render all 5 cards below
  const allGrid = document.getElementById("allPremiumCardsGrid");
  if (allGrid) {
    const premiumCatalog = D.CATALOG.filter((p) => p.category === "premium");
    allGrid.innerHTML = premiumCatalog.map(window.BRISA_STORE.renderProductCard).join("");
    window.BRISA_STORE.bindProductCardEvents(allGrid);
  }

  renderShowcase();
})();
