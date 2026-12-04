/**
 * Brisa do Sol Açaí — Página Carrinho de Compras (Estilo IceDelights)
 */
(function () {
  window.BRISA_STORE.mountSharedChrome("carrinho");

  let deliveryMode = "delivery";

  const rowsContainer = document.getElementById("cartRowsContainer");
  const tableWrapper = document.getElementById("cartTableWrapper");
  const emptyBox = document.getElementById("cartEmptyBox");
  const bottomLinks = document.getElementById("cartBottomLinks");
  const counterEl = document.getElementById("cartItemsCounter");

  const subEl = document.getElementById("summarySubtotal");
  const delLabelEl = document.getElementById("summaryDeliveryLabel");
  const delValEl = document.getElementById("summaryDeliveryValue");
  const grandEl = document.getElementById("summaryGrandTotal");

  const addressFields = document.getElementById("deliveryAddressFields");
  const paymentSelect = document.getElementById("custPayment");
  const changeGroup = document.getElementById("changeForGroup");

  function renderCartPage() {
    const cart = window.BRISA_STORE.getCart();
    const { count, subtotal } = window.BRISA_STORE.getTotals();

    const paddedCount = String(count).padStart(2, "0");
    counterEl.textContent = `(${paddedCount} ${count === 1 ? "Item" : "Itens"})`;

    subEl.textContent = window.BRISA_STORE.money(subtotal);
    grandEl.textContent = window.BRISA_STORE.money(subtotal);

    if (deliveryMode === "delivery") {
      delLabelEl.textContent = "Entrega (Delivery)";
      delValEl.textContent = "A combinar";
    } else {
      delLabelEl.textContent = "Retirada no Local";
      delValEl.textContent = "Grátis";
    }

    if (cart.length === 0) {
      tableWrapper.classList.add("hidden");
      emptyBox.classList.remove("hidden");
      bottomLinks.classList.add("hidden");
      return;
    }

    tableWrapper.classList.remove("hidden");
    emptyBox.classList.add("hidden");
    bottomLinks.classList.remove("hidden");

    rowsContainer.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-row">
        <div class="cart-prod-cell">
          <div class="cart-thumb-box" style="background:${window.BRISA_STORE.escapeHtml(item.tileBg)}">
            <img src="${window.BRISA_STORE.escapeHtml(item.image)}" alt="${window.BRISA_STORE.escapeHtml(item.name)}">
          </div>
          <div class="cart-prod-meta">
            <h4>${window.BRISA_STORE.escapeHtml(item.name)}</h4>
            <div class="cart-prod-details">
              ${item.size ? `<span><strong>Tamanho:</strong> ${window.BRISA_STORE.escapeHtml(item.size)}</span>` : ""}
              ${item.details.map((d) => `<span>${window.BRISA_STORE.escapeHtml(d)}</span>`).join("")}
            </div>
            ${
              item.isAdvanceOrder
                ? `<span class="cart-advance-tag">Encomenda • 1 dia de antecedência</span>`
                : ""
            }
          </div>
        </div>

        <div class="cart-unit-price">${window.BRISA_STORE.money(item.unitPrice)}</div>

        <div>
          <div class="qty-pill qty-pill-sm" aria-label="Quantidade de ${window.BRISA_STORE.escapeHtml(item.name)}">
            <button type="button" data-cart-qty="${window.BRISA_STORE.escapeHtml(item.uid)}" data-delta="-1" aria-label="Diminuir">−</button>
            <span>${item.qty}</span>
            <button type="button" data-cart-qty="${window.BRISA_STORE.escapeHtml(item.uid)}" data-delta="1" aria-label="Aumentar">+</button>
          </div>
        </div>

        <div class="cart-line-total">${window.BRISA_STORE.money(item.unitPrice * item.qty)}</div>

        <div>
          <button type="button" class="cart-remove-circle" data-cart-remove="${window.BRISA_STORE.escapeHtml(item.uid)}" aria-label="Remover ${window.BRISA_STORE.escapeHtml(item.name)}">×</button>
        </div>
      </div>
    `
      )
      .join("");

    rowsContainer.querySelectorAll("[data-cart-qty]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.BRISA_STORE.updateQty(btn.dataset.cartQty, Number(btn.dataset.delta));
      });
    });

    rowsContainer.querySelectorAll("[data-cart-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.BRISA_STORE.removeItem(btn.dataset.cartRemove);
      });
    });
  }

  function getCheckoutData() {
    return {
      mode: deliveryMode,
      name: (document.getElementById("custName").value || "").trim(),
      address: (document.getElementById("custAddress").value || "").trim(),
      neighborhood: (document.getElementById("custNeighborhood").value || "").trim(),
      reference: (document.getElementById("custReference").value || "").trim(),
      payment: paymentSelect.value,
      changeFor: (document.getElementById("custChange").value || "").trim(),
      notes: (document.getElementById("custNotes").value || "").trim()
    };
  }

  function validateCheckout(data) {
    if (window.BRISA_STORE.getCart().length === 0) {
      window.BRISA_STORE.showToast("Adicione pelo menos 1 produto antes de finalizar.");
      return false;
    }
    if (!data.name) {
      window.BRISA_STORE.showToast("Informe seu nome para identificar o pedido.");
      document.getElementById("custName").focus();
      return false;
    }
    if (data.mode === "delivery" && !data.address) {
      window.BRISA_STORE.showToast("Informe o endereço completo para o Delivery.");
      document.getElementById("custAddress").focus();
      return false;
    }
    return true;
  }

  // Delivery / Retirada toggle
  document.querySelectorAll(".delivery-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      deliveryMode = btn.dataset.mode;
      document.querySelectorAll(".delivery-toggle button").forEach((b) => {
        const active = b.dataset.mode === deliveryMode;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      addressFields.classList.toggle("hidden", deliveryMode !== "delivery");
      renderCartPage();
    });
  });

  if (paymentSelect) {
    paymentSelect.addEventListener("change", () => {
      changeGroup.classList.toggle("hidden", paymentSelect.value !== "Dinheiro");
    });
  }

  document.getElementById("clearCartBtn").addEventListener("click", () => {
    window.BRISA_STORE.clearCart();
  });

  document.getElementById("checkoutWhatsAppBtn").addEventListener("click", () => {
    const data = getCheckoutData();
    if (!validateCheckout(data)) return;
    const msg = window.BRISA_STORE.buildWhatsAppMessage(data);
    const url = `https://wa.me/${window.BRISA_DATA.STORE.whatsapp}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener");
    window.BRISA_STORE.showToast("Pedido formatado! Abrindo WhatsApp...");
  });

  document.getElementById("copyOrderBtn").addEventListener("click", async () => {
    const data = getCheckoutData();
    if (!validateCheckout(data)) return;
    const msg = window.BRISA_STORE.buildWhatsAppMessage(data);
    try {
      await navigator.clipboard.writeText(msg);
      window.BRISA_STORE.showToast("Resumo do pedido copiado!");
    } catch {
      window.BRISA_STORE.showToast("Não foi possível copiar automaticamente.");
    }
  });

  // Upsell strip below cart
  const upsellGrid = document.getElementById("cartUpsellGrid");
  if (upsellGrid) {
    const ids = ["premium-ferrero", "premium-pistache", "acai-garrafa-400", "milk-shake-400"];
    const items = ids
      .map((id) => window.BRISA_DATA.CATALOG.find((p) => p.id === id))
      .filter(Boolean);
    upsellGrid.innerHTML = items.map(window.BRISA_STORE.renderProductCard).join("");
    window.BRISA_STORE.bindProductCardEvents(upsellGrid);
  }

  window.addEventListener("brisa:cart-updated", renderCartPage);
  renderCartPage();
})();
