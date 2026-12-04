/**
 * Brisa do Sol Açaí — Estado Global (Carrinho, Favoritos, Abas Flutuantes e UI Compartilhada)
 */
window.BRISA_STORE = (function () {
  const CART_KEY = "brisa_sol_cart_v2";
  const WISHLIST_KEY = "brisa_sol_wishlist_v2";

  function money(value) {
    return Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateHeaderBadges();
    renderFloatingCart();
    window.dispatchEvent(new CustomEvent("brisa:cart-updated", { detail: items }));
  }

  function getWishlist() {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function toggleWishlist(productId, productName) {
    const list = getWishlist();
    const exists = list.includes(productId);
    const next = exists ? list.filter((id) => id !== productId) : [...list, productId];
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
    showToast(
      exists
        ? `"${productName}" removido dos favoritos.`
        : `"${productName}" salvo nos favoritos!`
    );
    window.dispatchEvent(new CustomEvent("brisa:wishlist-updated", { detail: next }));
    return !exists;
  }

  function isWishlisted(productId) {
    return getWishlist().includes(productId);
  }

  function addItem(item) {
    const cart = getCart();
    const signature = item.signature || `${item.productId}::${item.size || ""}::${(item.details || []).join("|")}`;
    const qtyToAdd = Math.max(1, Number(item.qty || 1));
    const existing = cart.find((entry) => entry.signature === signature);

    if (existing) {
      existing.qty += qtyToAdd;
    } else {
      cart.push({
        uid: "it_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        signature,
        productId: item.productId || "custom",
        name: item.name,
        subtitle: item.subtitle || "",
        size: item.size || "",
        image: item.image || "assets/images/hero-acai.jpg",
        tileBg: item.tileBg || "#F7F2F7",
        unitPrice: Number(item.unitPrice || 0),
        qty: qtyToAdd,
        details: Array.isArray(item.details) ? item.details : [],
        isAdvanceOrder: Boolean(item.isAdvanceOrder)
      });
    }

    saveCart(cart);
    showToast(`${item.name} adicionado ao carrinho!`);
    openCartDrawer();
  }

  function updateQty(uid, delta) {
    const cart = getCart();
    const idx = cart.findIndex((i) => i.uid === uid);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      cart.splice(idx, 1);
    }
    saveCart(cart);
  }

  function removeItem(uid) {
    const cart = getCart().filter((i) => i.uid !== uid);
    saveCart(cart);
    showToast("Item removido do carrinho.");
  }

  function clearCart() {
    saveCart([]);
    showToast("Carrinho esvaziado.");
  }

  function getTotals() {
    const cart = getCart();
    const count = cart.reduce((acc, item) => acc + item.qty, 0);
    const subtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.qty, 0);
    return { count, subtotal };
  }

  function quickAddProduct(productId) {
    const item = window.BRISA_DATA.CATALOG.find((p) => p.id === productId);
    if (!item) return;

    if (item.actionType === "premium") {
      addItem({
        productId: item.id,
        name: `Copo Trufado ${item.name}`,
        subtitle: "Linha Premium • 400 ml",
        size: "400 ml",
        image: item.image,
        tileBg: item.tileBg,
        unitPrice: item.price,
        qty: 1,
        details: ["Base padrão: Açaí"]
      });
      return;
    }

    if (item.actionType === "garrafa") {
      addItem({
        productId: item.id,
        name: "Açaí na Garrafa 400 ml",
        subtitle: "Pronto para levar • 400 ml",
        size: "400 ml",
        image: item.image,
        tileBg: item.tileBg,
        unitPrice: item.price,
        qty: 1,
        details: ["Açaí + Leite em Pó + Leite Condensado"]
      });
      return;
    }

    // Itens personalizáveis redirecionam para o Montador com pré-seleção
    window.location.href = item.detailUrl || "montar.html";
  }

  // Toast notification
  let toastTimeout = null;
  function showToast(message) {
    let el = document.getElementById("brisaToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "brisaToast";
      el.className = "brisa-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.innerHTML = `
      <span class="toast-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      </span>
      <span>${escapeHtml(message)}</span>
    `;
    el.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateHeaderBadges() {
    const { count, subtotal } = getTotals();
    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
      badge.textContent = count;
      badge.classList.toggle("has-items", count > 0);
    });
    document.querySelectorAll("[data-cart-subtotal]").forEach((el) => {
      el.textContent = money(subtotal);
    });
  }

  // Floating Cart Drawer ("aba flutuante lateral")
  function openCartDrawer() {
    const drawer = document.getElementById("floatingCartDrawer");
    const backdrop = document.getElementById("floatingBackdrop");
    if (!drawer || !backdrop) return;
    renderFloatingCart();
    drawer.classList.add("open");
    backdrop.classList.add("open");
    document.body.classList.add("no-scroll");
  }

  function closeCartDrawer() {
    const drawer = document.getElementById("floatingCartDrawer");
    const backdrop = document.getElementById("floatingBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
    document.body.classList.remove("no-scroll");
  }

  function renderFloatingCart() {
    const listEl = document.getElementById("drawerCartList");
    const footerEl = document.getElementById("drawerCartFooter");
    const countLabel = document.getElementById("drawerCartCountLabel");
    if (!listEl) return;

    const cart = getCart();
    const { count, subtotal } = getTotals();

    if (countLabel) {
      countLabel.textContent = `${count} ${count === 1 ? "item" : "itens"}`;
    }

    if (cart.length === 0) {
      listEl.innerHTML = `
        <div class="drawer-empty">
          <div class="drawer-empty-icon" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          </div>
          <h4>Sua sacola está vazia</h4>
          <p>Escolha um Copo Trufado da Linha Premium ou monte seu Açaí do seu jeito!</p>
          <div class="drawer-empty-actions">
            <a href="montar.html" class="btn btn-pink btn-sm">Montar Açaí</a>
            <a href="premium.html" class="btn btn-purple-outline btn-sm">Linha Premium</a>
          </div>
        </div>
      `;
      if (footerEl) footerEl.classList.add("hidden");
      return;
    }

    if (footerEl) footerEl.classList.remove("hidden");

    listEl.innerHTML = cart
      .map(
        (item) => `
      <div class="drawer-item">
        <div class="drawer-item-thumb" style="background:${escapeHtml(item.tileBg)}">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
        </div>
        <div class="drawer-item-info">
          <div class="drawer-item-top">
            <h5>${escapeHtml(item.name)}</h5>
            <button type="button" class="drawer-remove" data-remove-uid="${escapeHtml(item.uid)}" aria-label="Remover item">×</button>
          </div>
          ${item.details.length ? `<p class="drawer-item-meta">${escapeHtml(item.details.slice(0, 2).join(" • "))}${item.details.length > 2 ? "…" : ""}</p>` : ""}
          <div class="drawer-item-bottom">
            <div class="qty-pill qty-pill-sm">
              <button type="button" data-qty-uid="${escapeHtml(item.uid)}" data-delta="-1" aria-label="Diminuir">−</button>
              <span>${item.qty}</span>
              <button type="button" data-qty-uid="${escapeHtml(item.uid)}" data-delta="1" aria-label="Aumentar">+</button>
            </div>
            <strong class="drawer-item-price">${money(item.unitPrice * item.qty)}</strong>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    const subEl = document.getElementById("drawerSubtotal");
    if (subEl) subEl.textContent = money(subtotal);

    listEl.querySelectorAll("[data-qty-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateQty(btn.dataset.qtyUid, Number(btn.dataset.delta));
      });
    });

    listEl.querySelectorAll("[data-remove-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        removeItem(btn.dataset.removeUid);
      });
    });
  }

  // Floating Quick Search Modal
  function openSearchOverlay() {
    const modal = document.getElementById("floatingSearchModal");
    if (!modal) return;
    modal.classList.add("open");
    document.body.classList.add("no-scroll");
    const input = document.getElementById("floatingSearchInput");
    if (input) {
      input.value = "";
      renderSearchResults("");
      setTimeout(() => input.focus(), 80);
    }
  }

  function closeSearchOverlay() {
    const modal = document.getElementById("floatingSearchModal");
    if (!modal) return;
    modal.classList.remove("open");
    document.body.classList.remove("no-scroll");
  }

  function renderSearchResults(query) {
    const container = document.getElementById("floatingSearchResults");
    if (!container) return;
    const q = (query || "").trim().toLowerCase();
    const matches = window.BRISA_DATA.CATALOG.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q)
      );
    }).slice(0, 6);

    if (!matches.length) {
      container.innerHTML = `<p class="search-empty">Nenhum produto encontrado para "<strong>${escapeHtml(query)}</strong>".</p>`;
      return;
    }

    container.innerHTML = matches
      .map(
        (item) => `
      <a href="${escapeHtml(item.detailUrl)}" class="search-result-row">
        <div class="search-result-thumb" style="background:${escapeHtml(item.tileBg)}">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
        </div>
        <div class="search-result-body">
          <span class="search-cat">${escapeHtml(item.categoryLabel)}</span>
          <strong>${escapeHtml(item.name)}</strong>
          <small>${escapeHtml(item.shortDesc)}</small>
        </div>
        <span class="search-price">${money(item.price)}</span>
      </a>
    `
      )
      .join("");
  }

  // Build WhatsApp Message
  function buildWhatsAppMessage(checkoutInfo) {
    const cart = getCart();
    const { subtotal } = getTotals();
    const lines = [
      `☀️ *NOVO PEDIDO — ${window.BRISA_DATA.STORE.name.toUpperCase()}*`,
      `_${window.BRISA_DATA.STORE.slogan}_`,
      ``,
      `🛒 *ITENS DO PEDIDO:*`
    ];

    cart.forEach((item, index) => {
      lines.push(
        `*${index + 1}. ${item.qty}x ${item.name}* — ${money(item.unitPrice * item.qty)}`
      );
      if (item.details && item.details.length) {
        item.details.forEach((d) => lines.push(`   • ${d}`));
      }
      if (item.isAdvanceOrder) {
        lines.push(`   ⚠️ _Encomenda de base alternativa (1 dia de antecedência)_`);
      }
    });

    lines.push(``);
    lines.push(`💰 *Subtotal dos produtos:* ${money(subtotal)}`);
    lines.push(`📦 *Modalidade:* ${checkoutInfo.mode === "delivery" ? "Delivery (Entrega)" : "Retirada no Local"}`);

    if (checkoutInfo.mode === "delivery") {
      lines.push(`📍 *Endereço:* ${checkoutInfo.address}`);
      if (checkoutInfo.neighborhood) lines.push(`🏘️ *Bairro:* ${checkoutInfo.neighborhood}`);
      if (checkoutInfo.reference) lines.push(`🧭 *Referência:* ${checkoutInfo.reference}`);
      lines.push(`🛵 _Taxa de entrega a confirmar no atendimento._`);
    }

    lines.push(`👤 *Cliente:* ${checkoutInfo.name}`);
    lines.push(`💳 *Pagamento:* ${checkoutInfo.payment}`);
    if (checkoutInfo.payment === "Dinheiro" && checkoutInfo.changeFor) {
      lines.push(`💵 *Troco para:* ${checkoutInfo.changeFor}`);
    }
    if (checkoutInfo.notes) {
      lines.push(`📝 *Observações:* ${checkoutInfo.notes}`);
    }

    return lines.join("\n");
  }

  // Shared Shell Renderer (Header with floating dropdowns + Floating Drawer + Search Modal + Footer)
  function mountSharedChrome(activePage) {
    const headerSlot = document.getElementById("siteHeader");
    const footerSlot = document.getElementById("siteFooter");

    const isCatalogGroup = ["cardapio", "premium"].includes(activePage);
    const isPagesGroup = ["carrinho", "sobre", "faq"].includes(activePage);

    if (headerSlot) {
      headerSlot.innerHTML = `
        <header class="site-header" id="mainHeader">
          <div class="container header-inner">
            <a href="index.html" class="brand-logo" aria-label="Brisa do Sol Açaí — Início">
              <span class="brand-emblem" aria-hidden="true">
                <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
                  <circle cx="20" cy="14" r="7.5" fill="#FBAB2A"/>
                  <path d="M20 2.5v3M20 22.5v2M9.5 14h-3M33.5 14h-3M12.2 6.2l2.1 2.1M27.8 6.2l-2.1 2.1" stroke="#FBAB2A" stroke-width="2.2" stroke-linecap="round"/>
                  <path d="M9 19.5C9 18.67 9.67 18 10.5 18h19c.83 0 1.5.67 1.5 1.5 0 6.6-4.92 12-11 12s-11-5.4-11-12Z" fill="#683292"/>
                  <path d="M12.5 18c1.4-2.8 4.2-4.2 7.5-4.2s6.1 1.4 7.5 4.2H12.5Z" fill="#F83D8E"/>
                  <path d="M14 34.5h12" stroke="#683292" stroke-width="2.6" stroke-linecap="round"/>
                </svg>
              </span>
              <span class="brand-wordmark">
                <span class="brand-title"><span class="brand-pink">Brisa</span><span class="brand-purple">doSol</span></span>
                <small class="brand-sub">Açaí • Sabor que vem da Praia</small>
              </span>
            </a>

            <nav class="main-nav" aria-label="Navegação principal">
              <ul class="nav-list">
                <li class="nav-item">
                  <a href="index.html" class="nav-link ${activePage === "home" ? "active" : ""}">Início</a>
                </li>

                <li class="nav-item has-dropdown">
                  <a href="cardapio.html" class="nav-link ${isCatalogGroup ? "active" : ""}" aria-haspopup="true" aria-expanded="false">
                    Cardápio
                    <svg class="caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                  </a>
                  <ul class="floating-dropdown" role="menu">
                    <li><a href="cardapio.html" class="${activePage === "cardapio" ? "active" : ""}">Todo o Cardápio</a></li>
                    <li><a href="premium.html" class="${activePage === "premium" ? "active" : ""}">Linha Premium • Trufado 400ml</a></li>
                    <li><a href="cardapio.html?cat=tradicional">Açaí Tradicional</a></li>
                    <li><a href="cardapio.html?cat=gourmet">Açaí Gourmet</a></li>
                    <li><a href="cardapio.html?cat=especiais">Garrafa &amp; Milk Shake</a></li>
                  </ul>
                </li>

                <li class="nav-item">
                  <a href="montar.html" class="nav-link ${activePage === "montar" ? "active" : ""}">Montar Açaí</a>
                </li>

                <li class="nav-item has-dropdown">
                  <a href="sobre.html" class="nav-link ${isPagesGroup ? "active" : ""}" aria-haspopup="true" aria-expanded="false">
                    Páginas
                    <svg class="caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                  </a>
                  <ul class="floating-dropdown" role="menu">
                    <li><a href="premium.html" class="${activePage === "premium" ? "active" : ""}">Copos Trufados 400ml</a></li>
                    <li><a href="montar.html" class="${activePage === "montar" ? "active" : ""}">Montador Interativo</a></li>
                    <li><a href="carrinho.html" class="${activePage === "carrinho" ? "active" : ""}">Carrinho de Compras</a></li>
                    <li><a href="sobre.html" class="${activePage === "sobre" ? "active" : ""}">Sobre a Brisa do Sol</a></li>
                    <li><a href="sobre.html#faq">Dúvidas Frequentes</a></li>
                    <li><a href="contato.html" class="${activePage === "contato" ? "active" : ""}">Delivery &amp; Retirada</a></li>
                  </ul>
                </li>

                <li class="nav-item">
                  <a href="contato.html" class="nav-link ${activePage === "contato" ? "active" : ""}">Contato</a>
                </li>
              </ul>
            </nav>

            <div class="header-actions">
              <button type="button" class="icon-btn" id="openSearchBtn" aria-label="Buscar produtos">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </button>

              <button type="button" class="icon-btn bag-btn" id="openCartDrawerBtn" aria-label="Abrir sacola de compras">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                <span class="bag-badge" data-cart-count>0</span>
              </button>

              <a href="carrinho.html" class="btn btn-pink header-cta">
                <span>Fazer Pedido</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </a>

              <button type="button" class="mobile-menu-btn" id="openMobileNavBtn" aria-label="Abrir menu">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </button>
            </div>
          </div>
        </header>

        <!-- Menu Mobile -->
        <div class="mobile-nav-drawer" id="mobileNavDrawer" aria-hidden="true">
          <div class="mobile-nav-header">
            <span class="brand-title"><span class="brand-pink">Brisa</span><span class="brand-purple">doSol</span></span>
            <button type="button" class="close-circle-btn" id="closeMobileNavBtn" aria-label="Fechar menu">×</button>
          </div>
          <nav class="mobile-nav-links">
            <a href="index.html" class="${activePage === "home" ? "active" : ""}">Início</a>
            <a href="cardapio.html" class="${activePage === "cardapio" ? "active" : ""}">Todo o Cardápio</a>
            <a href="premium.html" class="${activePage === "premium" ? "active" : ""}">Linha Premium • Trufado 400ml</a>
            <a href="montar.html" class="${activePage === "montar" ? "active" : ""}">Montar Açaí</a>
            <a href="carrinho.html" class="${activePage === "carrinho" ? "active" : ""}">Carrinho de Compras</a>
            <a href="sobre.html" class="${activePage === "sobre" ? "active" : ""}">Sobre &amp; Dúvidas</a>
            <a href="contato.html" class="${activePage === "contato" ? "active" : ""}">Contato &amp; Delivery</a>
          </nav>
          <div class="mobile-nav-footer">
            <a href="https://wa.me/${window.BRISA_DATA.STORE.whatsapp}" target="_blank" rel="noopener" class="btn btn-pink btn-full">WhatsApp ${window.BRISA_DATA.STORE.whatsappDisplay}</a>
          </div>
        </div>
      `;
    }

    // Floating Cart Drawer + Backdrop + Search Overlay + Back-to-top
    if (!document.getElementById("floatingCartDrawer")) {
      const overlays = document.createElement("div");
      overlays.innerHTML = `
        <div class="floating-backdrop" id="floatingBackdrop"></div>

        <aside class="floating-cart-drawer" id="floatingCartDrawer" aria-label="Sacola rápida">
          <div class="drawer-head">
            <div>
              <h3>Sua Sacola</h3>
              <span id="drawerCartCountLabel">0 itens</span>
            </div>
            <button type="button" class="close-circle-btn" id="closeCartDrawerBtn" aria-label="Fechar sacola">×</button>
          </div>
          <div class="drawer-body" id="drawerCartList"></div>
          <div class="drawer-footer hidden" id="drawerCartFooter">
            <div class="drawer-subtotal-row">
              <span>Subtotal</span>
              <strong id="drawerSubtotal">R$ 0,00</strong>
            </div>
            <p class="drawer-note">Exclusivo para Retirada ou Delivery • Pedido via WhatsApp</p>
            <a href="carrinho.html" class="btn btn-pink btn-full">
              <span>Ir para o Carrinho</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </a>
          </div>
        </aside>

        <div class="floating-search-modal" id="floatingSearchModal" role="dialog" aria-modal="true" aria-label="Buscar no cardápio">
          <div class="floating-search-card">
            <div class="search-modal-head">
              <div class="search-input-wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                <input type="search" id="floatingSearchInput" placeholder="Buscar por Ferrero, Pistache, Gourmet, Garrafa, Milk Shake..." autocomplete="off">
              </div>
              <button type="button" class="close-circle-btn" id="closeSearchBtn" aria-label="Fechar busca">×</button>
            </div>
            <div class="search-results-list" id="floatingSearchResults"></div>
          </div>
        </div>

        <button type="button" class="back-to-top" id="backToTopBtn" aria-label="Voltar ao topo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
        </button>
      `;
      document.body.appendChild(overlays);
    }

    if (footerSlot) {
      footerSlot.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div class="footer-brand-col">
                <a href="index.html" class="brand-logo brand-logo-light">
                  <span class="brand-emblem" aria-hidden="true">
                    <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
                      <circle cx="20" cy="14" r="7.5" fill="#FBAB2A"/>
                      <path d="M20 2.5v3M20 22.5v2M9.5 14h-3M33.5 14h-3M12.2 6.2l2.1 2.1M27.8 6.2l-2.1 2.1" stroke="#FBAB2A" stroke-width="2.2" stroke-linecap="round"/>
                      <path d="M9 19.5C9 18.67 9.67 18 10.5 18h19c.83 0 1.5.67 1.5 1.5 0 6.6-4.92 12-11 12s-11-5.4-11-12Z" fill="#FFFFFF"/>
                      <path d="M12.5 18c1.4-2.8 4.2-4.2 7.5-4.2s6.1 1.4 7.5 4.2H12.5Z" fill="#F83D8E"/>
                      <path d="M14 34.5h12" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
                    </svg>
                  </span>
                  <span class="brand-wordmark">
                    <span class="brand-title"><span class="brand-pink">Brisa</span><span class="brand-white">doSol</span></span>
                    <small class="brand-sub-light">Açaí • Sabor que vem da Praia</small>
                  </span>
                </a>
                <p class="footer-desc">
                  Açaí cremoso artesanal, cremes exclusivos e a nossa Linha Premium de Copos Trufados 400ml. Feito fresquinho na hora para Retirada ou Delivery.
                </p>
              </div>

              <div class="footer-nav-col">
                <h4>Navegação</h4>
                <div class="footer-links-2col">
                  <ul>
                    <li><a href="index.html">Início</a></li>
                    <li><a href="cardapio.html">Cardápio</a></li>
                    <li><a href="premium.html">Linha Premium</a></li>
                    <li><a href="montar.html">Montar Açaí</a></li>
                  </ul>
                  <ul>
                    <li><a href="carrinho.html">Carrinho</a></li>
                    <li><a href="sobre.html">Sobre Nós</a></li>
                    <li><a href="sobre.html#faq">Dúvidas</a></li>
                    <li><a href="contato.html">Contato</a></li>
                  </ul>
                </div>
              </div>

              <div class="footer-info-col">
                <h4>Atendimento</h4>
                <div class="footer-info-item">
                  <span class="footer-icon-badge" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                  </span>
                  <div>
                    <strong>Modalidade</strong>
                    <span>Exclusivo para Retirada ou Delivery</span>
                  </div>
                </div>
                <div class="footer-info-item">
                  <span class="footer-icon-badge" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                  </span>
                  <div>
                    <strong>Instagram</strong>
                    <a href="${window.BRISA_DATA.STORE.instagramUrl}" target="_blank" rel="noopener">${window.BRISA_DATA.STORE.instagramHandle}</a>
                  </div>
                </div>
              </div>

              <div class="footer-contact-col">
                <div class="footer-phone-row">
                  <span class="footer-icon-badge" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  </span>
                  <div>
                    <a href="https://wa.me/${window.BRISA_DATA.STORE.whatsapp}" target="_blank" rel="noopener" class="footer-phone-number">${window.BRISA_DATA.STORE.whatsappDisplay}</a>
                    <span>Peça direto pelo WhatsApp</span>
                  </div>
                </div>
                <p class="footer-extra-note">Acréscimo de qualquer ingrediente: <strong>R$ 2,00</strong></p>
                <div class="footer-socials">
                  <a href="${window.BRISA_DATA.STORE.instagramUrl}" target="_blank" rel="noopener" class="social-circle" aria-label="Instagram">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                  </a>
                  <a href="https://wa.me/${window.BRISA_DATA.STORE.whatsapp}" target="_blank" rel="noopener" class="social-circle" aria-label="WhatsApp">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                  </a>
                </div>
              </div>
            </div>

            <div class="footer-bottom">
              <p>Copyright © ${new Date().getFullYear()} <strong>Brisa do Sol Açaí</strong> — Sabor que vem da Praia. Todos os direitos reservados.</p>
            </div>
          </div>
        </footer>
      `;
    }

    bindChromeEvents();
    updateHeaderBadges();
    renderFloatingCart();
  }

  function bindChromeEvents() {
    const header = document.getElementById("mainHeader");
    const backBtn = document.getElementById("backToTopBtn");

    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (header) header.classList.toggle("scrolled", y > 16);
      if (backBtn) backBtn.classList.toggle("visible", y > 320);
    }, { passive: true });

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const openCartBtn = document.getElementById("openCartDrawerBtn");
    const closeCartBtn = document.getElementById("closeCartDrawerBtn");
    const backdrop = document.getElementById("floatingBackdrop");

    if (openCartBtn) openCartBtn.addEventListener("click", openCartDrawer);
    if (closeCartBtn) closeCartBtn.addEventListener("click", closeCartDrawer);
    if (backdrop) {
      backdrop.addEventListener("click", () => {
        closeCartDrawer();
        closeMobileNav();
      });
    }

    const openSearchBtn = document.getElementById("openSearchBtn");
    const closeSearchBtn = document.getElementById("closeSearchBtn");
    const searchModal = document.getElementById("floatingSearchModal");
    const searchInput = document.getElementById("floatingSearchInput");

    if (openSearchBtn) openSearchBtn.addEventListener("click", openSearchOverlay);
    if (closeSearchBtn) closeSearchBtn.addEventListener("click", closeSearchOverlay);
    if (searchModal) {
      searchModal.addEventListener("click", (e) => {
        if (e.target === searchModal) closeSearchOverlay();
      });
    }
    if (searchInput) {
      searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));
    }

    const openMobileBtn = document.getElementById("openMobileNavBtn");
    const closeMobileBtn = document.getElementById("closeMobileNavBtn");
    if (openMobileBtn) openMobileBtn.addEventListener("click", openMobileNav);
    if (closeMobileBtn) closeMobileBtn.addEventListener("click", closeMobileNav);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeCartDrawer();
        closeSearchOverlay();
        closeMobileNav();
      }
    });
  }

  function openMobileNav() {
    const nav = document.getElementById("mobileNavDrawer");
    const backdrop = document.getElementById("floatingBackdrop");
    if (nav) {
      nav.classList.add("open");
      nav.setAttribute("aria-hidden", "false");
    }
    if (backdrop) backdrop.classList.add("open");
    document.body.classList.add("no-scroll");
  }

  function closeMobileNav() {
    const nav = document.getElementById("mobileNavDrawer");
    const backdrop = document.getElementById("floatingBackdrop");
    if (nav) {
      nav.classList.remove("open");
      nav.setAttribute("aria-hidden", "true");
    }
    if (backdrop) backdrop.classList.remove("open");
    document.body.classList.remove("no-scroll");
  }

  // Reusable Product Card renderer matching IceDelights style
  function renderProductCard(product) {
    const wished = isWishlisted(product.id);
    const isDirectAdd = product.actionType === "premium" || product.actionType === "garrafa";
    const btnTitle = isDirectAdd ? "Adicionar ao carrinho" : "Personalizar e adicionar";

    return `
      <article class="product-card" data-product-id="${escapeHtml(product.id)}">
        <div class="product-thumb" style="background:${escapeHtml(product.tileBg)}">
          <button type="button" class="wishlist-btn ${wished ? "active" : ""}" data-wishlist-id="${escapeHtml(product.id)}" data-wishlist-name="${escapeHtml(product.name)}" aria-label="Favoritar ${escapeHtml(product.name)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          </button>
          ${product.badge ? `<span class="product-pill-badge">${escapeHtml(product.badge)}</span>` : ""}
          <a href="${escapeHtml(product.detailUrl)}" class="product-img-link">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
          </a>
        </div>
        <div class="product-card-body">
          <div class="product-head-row">
            <h3><a href="${escapeHtml(product.detailUrl)}">${escapeHtml(product.name)}</a></h3>
            <span class="product-rating" aria-label="Avaliação ${escapeHtml(product.rating)} de 5">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="#FBAB2A" stroke="#FBAB2A" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              ${escapeHtml(product.rating)}/5
            </span>
          </div>
          <p class="product-short-desc">${escapeHtml(product.shortDesc)}</p>
          <div class="product-foot-row">
            <span class="product-price">${money(product.price)}</span>
            <button type="button" class="circle-cart-btn" data-quick-add="${escapeHtml(product.id)}" title="${btnTitle}" aria-label="${btnTitle}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function bindProductCardEvents(root) {
    const scope = root || document;
    scope.querySelectorAll("[data-wishlist-id]").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        const nowWished = toggleWishlist(btn.dataset.wishlistId, btn.dataset.wishlistName);
        btn.classList.toggle("active", nowWished);
        const svg = btn.querySelector("svg");
        if (svg) svg.setAttribute("fill", nowWished ? "currentColor" : "none");
      });
    });

    scope.querySelectorAll("[data-quick-add]").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        quickAddProduct(btn.dataset.quickAdd);
      });
    });
  }

  return {
    money,
    escapeHtml,
    getCart,
    saveCart,
    addItem,
    updateQty,
    removeItem,
    clearCart,
    getTotals,
    quickAddProduct,
    getWishlist,
    toggleWishlist,
    isWishlisted,
    showToast,
    openCartDrawer,
    closeCartDrawer,
    openSearchOverlay,
    closeSearchOverlay,
    buildWhatsAppMessage,
    mountSharedChrome,
    renderProductCard,
    bindProductCardEvents
  };
})();
