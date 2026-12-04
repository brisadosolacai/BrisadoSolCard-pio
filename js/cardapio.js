/**
 * Brisa do Sol Açaí — Cardápio / Loja com Filtros Interativos
 */
(function () {
  window.BRISA_STORE.mountSharedChrome("cardapio");

  const params = new URLSearchParams(window.location.search);
  const initialCat = params.get("cat") || "todos";

  const state = {
    category: initialCat,
    search: "",
    maxPrice: 25,
    sort: "featured",
    view: "grid"
  };

  const catalog = window.BRISA_DATA.CATALOG;
  const catListEl = document.getElementById("catFilterList");
  const gridEl = document.getElementById("shopProductsGrid");
  const emptyEl = document.getElementById("shopEmptyState");
  const countEl = document.getElementById("shopResultsCount");
  const searchInput = document.getElementById("shopSearchInput");
  const priceRange = document.getElementById("priceMaxRange");
  const priceMaxValue = document.getElementById("priceMaxValue");
  const sortSelect = document.getElementById("shopSortSelect");
  const gridViewBtn = document.getElementById("gridViewBtn");
  const listViewBtn = document.getElementById("listViewBtn");
  const resetBtn = document.getElementById("resetShopFiltersBtn");

  const filterOptions = [
    { id: "todos", label: "Todos os Produtos", count: catalog.length },
    { id: "premium", label: "Linha Premium Trufado", count: catalog.filter((p) => p.category === "premium").length },
    { id: "tradicional", label: "Açaí Tradicional", count: catalog.filter((p) => p.category === "tradicional").length },
    { id: "gourmet", label: "Açaí Gourmet", count: catalog.filter((p) => p.category === "gourmet").length },
    { id: "especiais", label: "Garrafa & Milk Shake", count: catalog.filter((p) => p.category === "especiais").length }
  ];

  function renderSidebarCategories() {
    if (!catListEl) return;
    catListEl.innerHTML = filterOptions
      .map(
        (opt) => `
      <button type="button" class="cat-filter-btn ${state.category === opt.id ? "active" : ""}" data-cat="${opt.id}">
        <span class="radio-ring" aria-hidden="true"></span>
        <span>${opt.label} (${opt.count})</span>
      </button>
    `
      )
      .join("");

    catListEl.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        renderSidebarCategories();
        renderProducts();
      });
    });
  }

  function renderSidebarFeatured() {
    const container = document.getElementById("sidebarFeaturedList");
    if (!container) return;
    const picks = ["premium-pistache", "premium-ferrero", "gour-300", "acai-garrafa-400"]
      .map((id) => catalog.find((p) => p.id === id))
      .filter(Boolean);

    container.innerHTML = picks
      .map(
        (item) => `
      <a href="${item.detailUrl}" class="featured-mini-item">
        <div class="featured-mini-thumb" style="background:${item.tileBg}">
          <img src="${item.image}" alt="${item.name}" loading="lazy">
        </div>
        <div>
          <strong>${item.name}</strong>
          <span>${window.BRISA_STORE.money(item.price)}</span>
        </div>
      </a>
    `
      )
      .join("");
  }

  function renderProducts() {
    let filtered = catalog.filter((item) => {
      if (state.category !== "todos" && item.category !== state.category) return false;
      if (item.price > state.maxPrice) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = `${item.name} ${item.categoryLabel} ${item.shortDesc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (state.sort === "name-asc") {
      filtered.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    }

    if (countEl) {
      countEl.textContent = `Exibindo ${filtered.length} de ${catalog.length} produtos`;
    }

    if (!filtered.length) {
      gridEl.innerHTML = "";
      emptyEl.classList.remove("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    gridEl.classList.toggle("list-view", state.view === "list");
    gridEl.innerHTML = filtered.map(window.BRISA_STORE.renderProductCard).join("");
    window.BRISA_STORE.bindProductCardEvents(gridEl);
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      state.search = searchInput.value.trim();
      renderProducts();
    });
  }

  if (priceRange) {
    priceRange.addEventListener("input", () => {
      state.maxPrice = Number(priceRange.value);
      if (priceMaxValue) priceMaxValue.textContent = window.BRISA_STORE.money(state.maxPrice);
      renderProducts();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      state.sort = sortSelect.value;
      renderProducts();
    });
  }

  if (gridViewBtn && listViewBtn) {
    gridViewBtn.addEventListener("click", () => {
      state.view = "grid";
      gridViewBtn.classList.add("active");
      listViewBtn.classList.remove("active");
      renderProducts();
    });

    listViewBtn.addEventListener("click", () => {
      state.view = "list";
      listViewBtn.classList.add("active");
      gridViewBtn.classList.remove("active");
      renderProducts();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.category = "todos";
      state.search = "";
      state.maxPrice = 25;
      state.sort = "featured";
      if (searchInput) searchInput.value = "";
      if (priceRange) priceRange.value = "25";
      if (priceMaxValue) priceMaxValue.textContent = window.BRISA_STORE.money(25);
      if (sortSelect) sortSelect.value = "featured";
      renderSidebarCategories();
      renderProducts();
    });
  }

  renderSidebarCategories();
  renderSidebarFeatured();
  renderProducts();
})();
