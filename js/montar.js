/**
 * Brisa do Sol Açaí — Montador Interativo (Tradicional, Gourmet, Garrafa e Milk Shake)
 */
(function () {
  window.BRISA_STORE.mountSharedChrome("montar");

  const D = window.BRISA_DATA;
  const EXTRA = D.STORE.extraPrice;

  const params = new URLSearchParams(window.location.search);
  const urlLine = params.get("linha");
  const urlSize = params.get("tamanho");

  const validLines = ["trad", "gour", "garrafa", "milkshake"];

  const state = {
    line: validLines.includes(urlLine) ? urlLine : "trad",
    sizeKey: ["200", "300", "500"].includes(urlSize) ? urlSize : "200",
    qty: 1,
    cremes: ["Açaí"],
    acompTrad: [],
    acompGour: [],
    recheio: [],
    frutas: [],
    cobertura: []
  };

  let pendingExtraCallback = null;

  const LINE_META = {
    trad: {
      title: "Açaí Tradicional",
      desc: "Monte seu copo com cremes cremosos, acompanhamentos tradicionais e cobertura inclusa. Você também pode acrescentar itens gourmet, recheios ou frutas por + R$ 2,00 cada.",
      image: "assets/images/hero-acai.jpg",
      tileBg: "#F7F2F7"
    },
    gour: {
      title: "Açaí Gourmet",
      desc: "Experiência completa com acompanhamentos tradicionais e gourmet (Bis, Ovomaltine, Canudinho, Gotas), 1 recheio gourmet, 1 fruta fresca e 1 cobertura inclusos.",
      image: "assets/images/acai-gourmet.jpg",
      tileBg: "#FFFAF4"
    },
    garrafa: {
      title: "Açaí na Garrafa 400 ml",
      desc: "Camadas perfeitas de Açaí + Leite em Pó + Leite Condensado na garrafinha prática de 400 ml. Opcionalmente, adicione ingredientes extras por R$ 2,00 cada.",
      image: "assets/images/acai-garrafa.jpg",
      tileBg: "#F7F2F7",
      price: 13.0,
      size: "400 ml"
    },
    milkshake: {
      title: "Milk Shake 400 ml",
      desc: "Milk Shake cremoso de 400 ml! Escolha qualquer um dos nossos 9 sabores de creme e a cobertura que você mais ama.",
      image: "assets/images/milkshake.jpg",
      tileBg: "#FFEEEE",
      price: 13.0,
      size: "400 ml"
    }
  };

  function getCurrentSizeObj() {
    if (state.line === "trad" || state.line === "gour") {
      return (
        D.BUILDER_SIZES[state.line].find((s) => s.sizeKey === state.sizeKey) ||
        D.BUILDER_SIZES[state.line][0]
      );
    }
    return null;
  }

  function getLimits() {
    if (state.line === "trad" || state.line === "gour") {
      return getCurrentSizeObj().limits;
    }
    if (state.line === "milkshake") {
      return { cremes: 1, acomp: 0, recheio: 0, frutas: 0, cobertura: 1 };
    }
    // Garrafa já vem pronta com Açaí + Leite em Pó + Leite Condensado; qualquer adicional é extra
    return { cremes: 0, acomp: 0, recheio: 0, frutas: 0, cobertura: 0 };
  }

  function calculatePricing() {
    const limits = getLimits();
    let basePrice = 13.0;
    if (state.line === "trad" || state.line === "gour") {
      basePrice = getCurrentSizeObj().price;
    }

    let extraCount = 0;

    if (state.line === "trad") {
      extraCount += Math.max(0, state.cremes.length - limits.cremes);
      extraCount += Math.max(0, state.acompTrad.length - limits.acomp);
      extraCount += state.acompGour.length; // Gourmet toppings são extras no Tradicional
      extraCount += state.recheio.length;
      extraCount += state.frutas.length;
      extraCount += Math.max(0, state.cobertura.length - limits.cobertura);
    } else if (state.line === "gour") {
      extraCount += Math.max(0, state.cremes.length - limits.cremes);
      const totalAcomp = state.acompTrad.length + state.acompGour.length;
      extraCount += Math.max(0, totalAcomp - limits.acomp);
      extraCount += Math.max(0, state.recheio.length - limits.recheio);
      extraCount += Math.max(0, state.frutas.length - limits.frutas);
      extraCount += Math.max(0, state.cobertura.length - limits.cobertura);
    } else if (state.line === "milkshake") {
      extraCount += Math.max(0, state.cremes.length - 1);
      extraCount += Math.max(0, state.cobertura.length - 1);
      extraCount += state.acompTrad.length + state.acompGour.length + state.recheio.length + state.frutas.length;
    } else if (state.line === "garrafa") {
      extraCount +=
        state.acompTrad.length +
        state.acompGour.length +
        state.recheio.length +
        state.frutas.length +
        state.cobertura.length;
    }

    const extraTotal = extraCount * EXTRA;
    const unitPrice = basePrice + extraTotal;
    return { basePrice, extraCount, extraTotal, unitPrice };
  }

  function openExtraModal(msg, onConfirm) {
    const overlay = document.getElementById("extraConfirmModal");
    const text = document.getElementById("extraModalText");
    text.textContent = msg;
    pendingExtraCallback = onConfirm;
    overlay.classList.remove("hidden");
  }

  function closeExtraModal() {
    document.getElementById("extraConfirmModal").classList.add("hidden");
    pendingExtraCallback = null;
  }

  function toggleSelection(groupKey, itemName) {
    const arr = state[groupKey];
    if (arr.includes(itemName)) {
      state[groupKey] = arr.filter((x) => x !== itemName);
      renderAll();
      return;
    }

    const limits = getLimits();
    let willBeExtra = false;
    let extraReason = "";

    if (groupKey === "cremes") {
      if (arr.length >= limits.cremes) {
        willBeExtra = true;
        extraReason = `Você já escolheu ${limits.cremes} creme(s) incluso(s). Deseja adicionar "${itemName}" como acréscimo por + R$ 2,00?`;
      }
    } else if (groupKey === "acompTrad") {
      if (state.line === "gour") {
        const total = state.acompTrad.length + state.acompGour.length;
        if (total >= limits.acomp) {
          willBeExtra = true;
          extraReason = `Limite de ${limits.acomp} acompanhamentos inclusos atingido. Adicionar "${itemName}" por + R$ 2,00?`;
        }
      } else if (state.line === "trad") {
        if (arr.length >= limits.acomp) {
          willBeExtra = true;
          extraReason = `Limite de ${limits.acomp} acompanhamentos inclusos atingido. Adicionar "${itemName}" por + R$ 2,00?`;
        }
      } else {
        willBeExtra = true;
        extraReason = `Deseja acrescentar "${itemName}" ao seu pedido por + R$ 2,00?`;
      }
    } else if (groupKey === "acompGour") {
      if (state.line === "gour") {
        const total = state.acompTrad.length + state.acompGour.length;
        if (total >= limits.acomp) {
          willBeExtra = true;
          extraReason = `Limite de ${limits.acomp} acompanhamentos inclusos atingido. Adicionar "${itemName}" por + R$ 2,00?`;
        }
      } else {
        willBeExtra = true;
        extraReason = `"${itemName}" faz parte dos acompanhamentos Gourmet. Deseja adicionar como extra por + R$ 2,00?`;
      }
    } else if (groupKey === "recheio") {
      if (limits.recheio === 0 || arr.length >= limits.recheio) {
        willBeExtra = true;
        extraReason =
          limits.recheio === 0
            ? `Recheio Gourmet é opcional nesta linha. Adicionar "${itemName}" por + R$ 2,00?`
            : `Você já escolheu o recheio incluso. Adicionar "${itemName}" extra por + R$ 2,00?`;
      }
    } else if (groupKey === "frutas") {
      if (limits.frutas === 0 || arr.length >= limits.frutas) {
        willBeExtra = true;
        extraReason =
          limits.frutas === 0
            ? `Fruta fresca é opcional nesta linha. Adicionar "${itemName}" por + R$ 2,00?`
            : `Você já escolheu a fruta inclusa. Adicionar "${itemName}" extra por + R$ 2,00?`;
      }
    } else if (groupKey === "cobertura") {
      if (limits.cobertura === 0 || arr.length >= limits.cobertura) {
        willBeExtra = true;
        extraReason =
          limits.cobertura === 0
            ? `Deseja acrescentar cobertura de "${itemName}" por + R$ 2,00?`
            : `Você já escolheu ${limits.cobertura} cobertura inclusa. Adicionar "${itemName}" extra por + R$ 2,00?`;
      }
    }

    if (willBeExtra) {
      openExtraModal(extraReason, () => {
        state[groupKey].push(itemName);
        renderAll();
      });
    } else {
      state[groupKey].push(itemName);
      renderAll();
    }
  }

  function renderChipGroup(containerId, list, groupKey, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const selectedArr = state[groupKey];

    container.innerHTML = list
      .map((item) => {
        const idx = selectedArr.indexOf(item);
        const isSelected = idx !== -1;
        let isExtraChip = false;

        if (isSelected && typeof options.isItemExtra === "function") {
          isExtraChip = options.isItemExtra(item, idx);
        }

        const showPaidTag = !isSelected && options.alwaysPaid;

        return `
          <button type="button" class="ing-chip ${isSelected ? "selected" : ""} ${isExtraChip ? "is-extra" : ""}" data-group="${groupKey}" data-item="${window.BRISA_STORE.escapeHtml(item)}">
            <span>${window.BRISA_STORE.escapeHtml(item)}</span>
            ${showPaidTag ? `<span class="chip-tag">+ R$ 2</span>` : ""}
            ${isExtraChip ? `<span class="chip-tag">+ R$ 2</span>` : ""}
          </button>
        `;
      })
      .join("");

    container.querySelectorAll(".ing-chip").forEach((btn) => {
      btn.addEventListener("click", () => toggleSelection(btn.dataset.group, btn.dataset.item));
    });
  }

  function renderAll() {
    const meta = LINE_META[state.line];
    const limits = getLimits();
    const pricing = calculatePricing();
    const sizeObj = getCurrentSizeObj();
    const sizeLabel = sizeObj ? sizeObj.size : meta.size;

    // Tabs & gallery thumbs
    document.querySelectorAll("#builderLineTabs .line-pill-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.line === state.line);
    });
    document.querySelectorAll("#builderGalleryThumbs .thumb-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.thumbLine === state.line);
    });

    const mainImg = document.getElementById("builderMainImage");
    const mainBox = document.getElementById("builderMainImageBox");
    if (mainImg) mainImg.src = meta.image;
    if (mainBox) mainBox.style.background = meta.tileBg;

    // Header text
    document.getElementById("configTitle").textContent = sizeObj
      ? `${meta.title} — ${sizeObj.size}`
      : meta.title;
    document.getElementById("configPrice").textContent = window.BRISA_STORE.money(pricing.unitPrice);
    document.getElementById("configDesc").textContent = meta.desc;

    // Show/hide sections by line
    const isCupBuilder = state.line === "trad" || state.line === "gour";
    const isGarrafa = state.line === "garrafa";
    const isMilkShake = state.line === "milkshake";

    document.getElementById("blockSizes").classList.toggle("hidden", !isCupBuilder);
    document.getElementById("blockGarrafaNote").classList.toggle("hidden", !isGarrafa);
    document.getElementById("blockCreams").classList.toggle("hidden", isGarrafa);
    document.getElementById("blockToppings").classList.toggle("hidden", isMilkShake);
    document.getElementById("blockFillings").classList.toggle("hidden", isMilkShake);
    document.getElementById("blockFruits").classList.toggle("hidden", isMilkShake);
    document.getElementById("blockSyrups").classList.remove("hidden");

    // Sizes grid
    if (isCupBuilder) {
      const sizesGrid = document.getElementById("sizeOptionsGrid");
      sizesGrid.innerHTML = D.BUILDER_SIZES[state.line]
        .map(
          (s) => `
        <button type="button" class="size-option-btn ${s.sizeKey === state.sizeKey ? "selected" : ""}" data-size-key="${s.sizeKey}">
          <span class="size-ml">${s.size}</span>
          <span class="size-price">${window.BRISA_STORE.money(s.price)}</span>
          <span class="size-rules">${s.summary}</span>
        </button>
      `
        )
        .join("");

      sizesGrid.querySelectorAll("[data-size-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.sizeKey = btn.dataset.sizeKey;
          renderAll();
        });
      });
    }

    // Badges
    const creamsBadge = document.getElementById("creamsBadge");
    if (creamsBadge) {
      const lim = limits.cremes;
      creamsBadge.textContent = `${state.cremes.length} / ${lim} incluso${lim > 1 ? "s" : ""}`;
      creamsBadge.classList.toggle("over", state.cremes.length > lim);
    }

    const toppingsBadge = document.getElementById("toppingsBadge");
    if (toppingsBadge) {
      if (state.line === "gour") {
        const tot = state.acompTrad.length + state.acompGour.length;
        toppingsBadge.textContent = `${tot} / ${limits.acomp} inclusos`;
        toppingsBadge.classList.toggle("over", tot > limits.acomp);
      } else if (state.line === "trad") {
        toppingsBadge.textContent = `${state.acompTrad.length} / ${limits.acomp} tradicionais inclusos`;
        toppingsBadge.classList.toggle("over", state.acompTrad.length > limits.acomp || state.acompGour.length > 0);
      } else {
        toppingsBadge.textContent = "Extras opcionais (+ R$ 2,00)";
        toppingsBadge.classList.toggle("over", state.acompTrad.length + state.acompGour.length > 0);
      }
    }

    const gourLabel = document.getElementById("toppingsGourmetLabel");
    if (gourLabel) {
      gourLabel.textContent =
        state.line === "gour"
          ? "Gourmet (inclusos no seu limite)"
          : "Gourmet (opcional • + R$ 2,00 cada)";
    }

    const fillingsBadge = document.getElementById("fillingsBadge");
    if (fillingsBadge) {
      fillingsBadge.textContent =
        limits.recheio > 0
          ? `${state.recheio.length} / ${limits.recheio} incluso`
          : "Opcional (+ R$ 2,00 cada)";
      fillingsBadge.classList.toggle("over", state.recheio.length > limits.recheio);
    }

    const fruitsBadge = document.getElementById("fruitsBadge");
    if (fruitsBadge) {
      fruitsBadge.textContent =
        limits.frutas > 0
          ? `${state.frutas.length} / ${limits.frutas} inclusa`
          : "Opcional (+ R$ 2,00 cada)";
      fruitsBadge.classList.toggle("over", state.frutas.length > limits.frutas);
    }

    const syrupsBadge = document.getElementById("syrupsBadge");
    if (syrupsBadge) {
      syrupsBadge.textContent =
        limits.cobertura > 0
          ? `${state.cobertura.length} / ${limits.cobertura} inclusa`
          : "Opcional (+ R$ 2,00 cada)";
      syrupsBadge.classList.toggle("over", state.cobertura.length > limits.cobertura);
    }

    // Chips
    renderChipGroup("creamsChips", D.CREAMS, "cremes", {
      isItemExtra: (_, idx) => idx >= limits.cremes
    });

    renderChipGroup("toppingsTradChips", D.TOPPINGS_TRAD, "acompTrad", {
      alwaysPaid: isGarrafa,
      isItemExtra: (_, idx) => {
        if (state.line === "gour") return idx >= limits.acomp;
        if (state.line === "trad") return idx >= limits.acomp;
        return true;
      }
    });

    renderChipGroup("toppingsGourmetChips", D.TOPPINGS_GOURMET, "acompGour", {
      alwaysPaid: state.line !== "gour",
      isItemExtra: (_, idx) => {
        if (state.line === "gour") return state.acompTrad.length + idx >= limits.acomp;
        return true;
      }
    });

    renderChipGroup("fillingsChips", D.FILLINGS, "recheio", {
      alwaysPaid: limits.recheio === 0,
      isItemExtra: (_, idx) => idx >= limits.recheio
    });

    renderChipGroup("fruitsChips", D.FRUITS, "frutas", {
      alwaysPaid: limits.frutas === 0,
      isItemExtra: (_, idx) => idx >= limits.frutas
    });

    renderChipGroup("syrupsChips", D.SYRUPS, "cobertura", {
      alwaysPaid: limits.cobertura === 0,
      isItemExtra: (_, idx) => idx >= limits.cobertura
    });

    // Live Summary Card
    document.getElementById("summarySizeBadge").textContent = sizeLabel;
    document.getElementById("liveUnitTotal").textContent = window.BRISA_STORE.money(pricing.unitPrice);

    const chipsBox = document.getElementById("liveSummaryChips");
    const chipsHtml = [`<span class="summary-pill">${meta.title}</span>`];
    if (pricing.extraCount > 0) {
      chipsHtml.push(
        `<span class="summary-pill extra">+${pricing.extraCount} extra${pricing.extraCount > 1 ? "s" : ""} (${window.BRISA_STORE.money(pricing.extraTotal)})</span>`
      );
    } else {
      chipsHtml.push(`<span class="summary-pill">Sem extras pagos</span>`);
    }
    chipsBox.innerHTML = chipsHtml.join("");

    const lines = buildDetailLines(pricing);
    const linesBox = document.getElementById("liveSummaryLines");
    linesBox.innerHTML = lines.length
      ? lines.map((l) => `<div>• ${window.BRISA_STORE.escapeHtml(l)}</div>`).join("")
      : `<div>Selecione seus sabores e ingredientes ao lado.</div>`;

    document.getElementById("builderQtyValue").textContent = state.qty;
    document.getElementById("addBtnLabel").textContent = `Adicionar ao Carrinho • ${window.BRISA_STORE.money(
      pricing.unitPrice * state.qty
    )}`;
  }

  function buildDetailLines(pricing) {
    const details = [];
    if (state.line === "garrafa") {
      details.push("Receita base: Açaí + Leite em Pó + Leite Condensado");
    } else if (state.cremes.length) {
      details.push(`Cremes: ${state.cremes.join(", ")}`);
    }

    const allAcomp = [...state.acompTrad, ...state.acompGour];
    if (allAcomp.length) details.push(`Acompanhamentos: ${allAcomp.join(", ")}`);
    if (state.recheio.length) details.push(`Recheio: ${state.recheio.join(", ")}`);
    if (state.frutas.length) details.push(`Frutas: ${state.frutas.join(", ")}`);
    if (state.cobertura.length) details.push(`Cobertura: ${state.cobertura.join(", ")}`);
    if (pricing.extraCount > 0) {
      details.push(`Acréscimos (${pricing.extraCount}x R$ 2,00): + ${window.BRISA_STORE.money(pricing.extraTotal)}`);
    }
    return details;
  }

  function switchLine(newLine) {
    state.line = newLine;
    state.qty = 1;
    state.acompTrad = [];
    state.acompGour = [];
    state.recheio = [];
    state.frutas = [];
    state.cobertura = [];
    state.cremes = newLine === "garrafa" ? [] : ["Açaí"];
    renderAll();
  }

  // Event bindings
  document.querySelectorAll("#builderLineTabs .line-pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchLine(btn.dataset.line));
  });

  document.querySelectorAll("#builderGalleryThumbs .thumb-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchLine(btn.dataset.thumbLine));
  });

  document.getElementById("builderQtyMinus").addEventListener("click", () => {
    state.qty = Math.max(1, state.qty - 1);
    renderAll();
  });

  document.getElementById("builderQtyPlus").addEventListener("click", () => {
    state.qty += 1;
    renderAll();
  });

  document.getElementById("extraCancelBtn").addEventListener("click", closeExtraModal);
  document.getElementById("extraConfirmBtn").addEventListener("click", () => {
    const fn = pendingExtraCallback;
    closeExtraModal();
    if (typeof fn === "function") fn();
  });

  document.getElementById("addBuilderToCartBtn").addEventListener("click", () => {
    if (state.line !== "garrafa" && state.cremes.length === 0) {
      window.BRISA_STORE.showToast("Escolha pelo menos 1 sabor de creme!");
      return;
    }

    const meta = LINE_META[state.line];
    const sizeObj = getCurrentSizeObj();
    const sizeLabel = sizeObj ? sizeObj.size : meta.size;
    const pricing = calculatePricing();
    const details = buildDetailLines(pricing);

    window.BRISA_STORE.addItem({
      productId: sizeObj ? sizeObj.id : state.line,
      name: sizeObj ? `${meta.title} ${sizeObj.size}` : meta.title,
      subtitle: sizeLabel,
      size: sizeLabel,
      image: meta.image,
      tileBg: meta.tileBg,
      unitPrice: pricing.unitPrice,
      qty: state.qty,
      details
    });
  });

  // Secondary tabs below fold
  document.querySelectorAll(".detail-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".detail-tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".detail-tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add("active");
    });
  });

  renderAll();
})();
