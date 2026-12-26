(function () {
  const CATEGORY_META = {
    kitchen: { label: "Kitchen & Drinkware", icon: "☕" },
    storage: { label: "Storage & Organizers", icon: "🧺" },
    cleaning: { label: "Cleaning & Laundry", icon: "🫧" },
    cozy: { label: "Cozy Bedroom & Living", icon: "🛋️" },
  };

  const data = window.LOLA_STORE || { store: {}, products: [] };
  const products = Array.isArray(data.products) ? data.products : [];

  const state = {
    category: "all",
    budget: "all",
    search: "",
    sort: "featured",
  };

  const gridEl = document.getElementById("product-grid");
  const emptyEl = document.getElementById("empty-state");
  const summaryEl = document.getElementById("results-summary");
  const resetBtn = document.getElementById("reset-filters");
  const emptyResetBtn = document.getElementById("empty-reset-btn");
  const searchInput = document.getElementById("search-input");
  const sortSelect = document.getElementById("sort-select");
  const itemCountPill = document.getElementById("item-count-pill");
  const updatedPill = document.getElementById("updated-pill");
  const categoryButtons = Array.from(document.querySelectorAll("#category-tabs .chip"));
  const budgetButtons = Array.from(document.querySelectorAll(".mini-chip"));

  if (data.store && data.store.updatedLabel) {
    updatedPill.textContent = "Updated " + data.store.updatedLabel;
  }
  itemCountPill.textContent = products.length + " curated finds";

  function parseNumericPrice(item) {
    if (typeof item.priceMin === "number" && !Number.isNaN(item.priceMin)) {
      return item.priceMin;
    }
    const match = String(item.price || "").replace(/,/g, "").match(/[\d.]+/);
    return match ? parseFloat(match[0]) : 0;
  }

  function parseSoldCount(item) {
    const raw = String(item.sold || "").toUpperCase().replace(/,/g, "");
    const match = raw.match(/([\d.]+)\s*([KM]?)/);
    if (!match) return 0;
    const val = parseFloat(match[1]);
    if (match[2] === "M") return val * 1000000;
    if (match[2] === "K") return val * 1000;
    return val;
  }

  function matchesBudget(price, budget) {
    if (budget === "all") return true;
    if (budget === "under300") return price > 0 && price < 300;
    if (budget === "300to700") return price >= 300 && price <= 700;
    if (budget === "over700") return price > 700;
    return true;
  }

  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    const list = products.filter((item) => {
      if (state.category !== "all" && item.category !== state.category) {
        return false;
      }
      const price = parseNumericPrice(item);
      if (!matchesBudget(price, state.budget)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.title,
        item.note,
        item.shop,
        item.tag,
        (CATEGORY_META[item.category] || {}).label,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = list.slice();
    if (state.sort === "price-asc") {
      sorted.sort((a, b) => parseNumericPrice(a) - parseNumericPrice(b));
    } else if (state.sort === "price-desc") {
      sorted.sort((a, b) => parseNumericPrice(b) - parseNumericPrice(a));
    } else if (state.sort === "popular") {
      sorted.sort((a, b) => parseSoldCount(b) - parseSoldCount(a));
    }
    return sorted;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function buildMediaHtml(item) {
    const meta = CATEGORY_META[item.category] || { label: "Home Find", icon: "🏡" };
    const tagHtml = item.tag
      ? '<span class="card-tag">' + escapeHtml(item.tag) + "</span>"
      : "";

    if (item.imageUrl) {
      return (
        '<div class="card-media">' +
        '<img src="' +
        escapeHtml(item.imageUrl) +
        '" alt="' +
        escapeHtml(item.title) +
        '" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" />' +
        '<div class="card-placeholder" style="display:none;">' +
        '<span class="card-placeholder-icon" aria-hidden="true">' +
        meta.icon +
        "</span><span>" +
        escapeHtml(meta.label) +
        "</span></div>" +
        tagHtml +
        "</div>"
      );
    }

    return (
      '<div class="card-media">' +
      '<div class="card-placeholder">' +
      '<span class="card-placeholder-icon" aria-hidden="true">' +
      meta.icon +
      "</span><span>" +
      escapeHtml(meta.label) +
      "</span></div>" +
      tagHtml +
      "</div>"
    );
  }

  function render() {
    const filtered = getFilteredProducts();
    const hasFilters =
      state.category !== "all" || state.budget !== "all" || state.search.trim() !== "";

    resetBtn.hidden = !hasFilters;

    if (filtered.length === 0) {
      gridEl.innerHTML = "";
      emptyEl.hidden = false;
      summaryEl.textContent = "0 finds match your current filter";
      return;
    }

    emptyEl.hidden = true;
    const catLabel =
      state.category === "all"
        ? "all categories"
        : (CATEGORY_META[state.category] || { label: state.category }).label;
    summaryEl.textContent =
      "Showing " + filtered.length + " of " + products.length + " finds in " + catLabel;

    gridEl.innerHTML = filtered
      .map((item) => {
        const meta = CATEGORY_META[item.category] || { label: "Home Find", icon: "🏡" };
        const stats = [];
        if (item.rating) stats.push("★ " + escapeHtml(item.rating));
        if (item.sold) stats.push(escapeHtml(item.sold) + " sold");
        if (item.shop) stats.push(escapeHtml(item.shop));

        return (
          '<article class="card">' +
          buildMediaHtml(item) +
          '<div class="card-body">' +
          '<span class="card-category">' +
          escapeHtml(meta.label) +
          "</span>" +
          '<h2 class="card-title">' +
          escapeHtml(item.title) +
          "</h2>" +
          (item.note ? '<p class="card-note">' + escapeHtml(item.note) + "</p>" : "") +
          (stats.length
            ? '<div class="card-stats">' +
              stats.map((s) => "<span>" + s + "</span>").join("") +
              "</div>"
            : "") +
          '<div class="card-footer">' +
          '<span class="card-price">' +
          escapeHtml(item.price || "Check Shopee") +
          "</span>" +
          '<a class="cta-btn" href="' +
          escapeHtml(item.affiliateLink) +
          '" target="_blank" rel="noopener noreferrer sponsored">Shop on Shopee ↗</a>' +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function resetFilters() {
    state.category = "all";
    state.budget = "all";
    state.search = "";
    state.sort = "featured";
    searchInput.value = "";
    sortSelect.value = "featured";
    categoryButtons.forEach((btn) => {
      const active = btn.dataset.category === "all";
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    budgetButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.budget === "all");
    });
    render();
  }

  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.dataset.category;
      categoryButtons.forEach((other) => {
        const active = other === btn;
        other.classList.toggle("active", active);
        other.setAttribute("aria-selected", String(active));
      });
      render();
    });
  });

  budgetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.budget = btn.dataset.budget;
      budgetButtons.forEach((other) => {
        other.classList.toggle("active", other === btn);
      });
      render();
    });
  });

  searchInput.addEventListener("input", (event) => {
    state.search = event.target.value;
    render();
  });

  sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    render();
  });

  resetBtn.addEventListener("click", resetFilters);
  emptyResetBtn.addEventListener("click", resetFilters);

  render();
})();
