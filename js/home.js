/**
 * Brisa do Sol Açaí — Página Inicial
 */
(function () {
  window.BRISA_STORE.mountSharedChrome("home");

  // 1. Linha Premium (5 Copos Trufados)
  const premiumGrid = document.getElementById("homePremiumGrid");
  if (premiumGrid) {
    const premiumItems = window.BRISA_DATA.CATALOG.filter((p) => p.category === "premium");
    premiumGrid.innerHTML = premiumItems.map(window.BRISA_STORE.renderProductCard).join("");
    window.BRISA_STORE.bindProductCardEvents(premiumGrid);
  }

  // 2. Categorias (4 cards com barra branca flutuante)
  const catGrid = document.getElementById("homeCategoriesGrid");
  if (catGrid) {
    catGrid.innerHTML = window.BRISA_DATA.CATEGORIES.map(
      (cat) => `
      <a href="${cat.url}" class="category-card">
        <img src="${cat.image}" alt="${cat.name}" loading="lazy">
        <div class="category-floating-bar">
          <div>
            <strong>${cat.shortName}</strong>
            <span>${cat.tagline}</span>
          </div>
          <span class="category-arrow" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </span>
        </div>
      </a>
    `
    ).join("");
  }

  // 3. Mais Pedidos (4 produtos destaque fora da Linha Premium)
  const bestGrid = document.getElementById("homeBestSellersGrid");
  if (bestGrid) {
    const featuredIds = ["trad-300", "gour-500", "acai-garrafa-400", "milk-shake-400"];
    const featured = featuredIds
      .map((id) => window.BRISA_DATA.CATALOG.find((p) => p.id === id))
      .filter(Boolean);
    bestGrid.innerHTML = featured.map(window.BRISA_STORE.renderProductCard).join("");
    window.BRISA_STORE.bindProductCardEvents(bestGrid);
  }

  // 4. Carrossel de Depoimentos
  const testimonials = window.BRISA_DATA.TESTIMONIALS;
  const quoteEl = document.getElementById("testimonialQuote");
  const authorEl = document.getElementById("testimonialAuthor");
  const roleEl = document.getElementById("testimonialRole");
  const dotsEl = document.getElementById("testimonialDots");
  let activeIndex = 0;

  function renderTestimonial(idx) {
    activeIndex = idx;
    const item = testimonials[idx];
    if (!item || !quoteEl) return;
    quoteEl.textContent = item.quote;
    authorEl.textContent = item.author;
    roleEl.textContent = item.role;

    if (dotsEl) {
      dotsEl.querySelectorAll(".dot-btn").forEach((btn, i) => {
        btn.classList.toggle("active", i === idx);
        btn.setAttribute("aria-selected", i === idx ? "true" : "false");
      });
    }
  }

  if (dotsEl && testimonials.length) {
    dotsEl.innerHTML = testimonials
      .map(
        (_, i) =>
          `<button type="button" class="dot-btn ${i === 0 ? "active" : ""}" role="tab" aria-label="Depoimento ${i + 1}" data-idx="${i}"></button>`
      )
      .join("");

    dotsEl.querySelectorAll(".dot-btn").forEach((btn) => {
      btn.addEventListener("click", () => renderTestimonial(Number(btn.dataset.idx)));
    });

    renderTestimonial(0);
    setInterval(() => {
      renderTestimonial((activeIndex + 1) % testimonials.length);
    }, 6500);
  }
})();
