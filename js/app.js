const DEFAULT_CATEGORY_COLORS = {
  Food: "#ffe600",
  Transport: "#5ce1e6",
  Fun: "#ff6b9d"
};

// AppState holds all persisted application data.
// Loaded from Local Storage on boot; written back on every data-changing action.
// Requirements: 10.1, 11.1, 11.2
const AppState = {
  transactions: [],
  categories: ["Food", "Transport", "Fun"],
  categoryColors: { ...DEFAULT_CATEGORY_COLORS },
  spendingLimit: 0,
  theme: "light"
};

// activeFilter is UI-only state (not persisted to Local Storage).
// month: ISO "YYYY-MM" string or null; sort: "none" | "amount-asc" | "amount-desc" | "category-asc"
// categorySortOrder: "desc" (highest first) | "asc" (lowest first)
const activeFilter = {
  month: null,
  sort: "none",
  categorySortOrder: "desc"
};

const CATEGORY_COLOR_PALETTE = [
  "#ffe600", "#5ce1e6", "#ff6b9d", "#00f5a0", "#b892ff",
  "#ff9f1c", "#4cc9f0", "#f72585", "#84cc16", "#6366f1"
];

function getCategoryColor(categoryName) {
  if (AppState.categoryColors && AppState.categoryColors[categoryName]) {
    return AppState.categoryColors[categoryName];
  }
  const idx = AppState.categories.indexOf(categoryName);
  const paletteIdx = idx >= 0 ? idx : 0;
  return CATEGORY_COLOR_PALETTE[paletteIdx % CATEGORY_COLOR_PALETTE.length];
}

function getContrastTextColor(hexColor) {
  if (!hexColor || !hexColor.startsWith("#") || hexColor.length !== 7) {
    return "#111111";
  }
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? "#111111" : "#ffffff";
}

// Storage handles all localStorage persistence.
// Requirements: 10.1, 10.2, 10.3
const Storage = {
  load() {
    try {
      const rawTransactions = localStorage.getItem("ebv_transactions");
      const transactions = rawTransactions ? JSON.parse(rawTransactions) : [];

      const rawCategories = localStorage.getItem("ebv_categories");
      const storedCategories = rawCategories ? JSON.parse(rawCategories) : [];
      const builtIns = ["Food", "Transport", "Fun"];
      const categories = [
        ...builtIns,
        ...storedCategories.filter(c => !builtIns.includes(c))
      ];

      const rawColors = localStorage.getItem("ebv_category_colors");
      const storedColors = rawColors ? JSON.parse(rawColors) : {};
      const categoryColors = { ...DEFAULT_CATEGORY_COLORS, ...storedColors };
      categories.forEach((cat, i) => {
        if (!categoryColors[cat]) {
          categoryColors[cat] = CATEGORY_COLOR_PALETTE[i % CATEGORY_COLOR_PALETTE.length];
        }
      });

      const rawLimit = localStorage.getItem("ebv_spending_limit");
      const spendingLimit = rawLimit !== null ? parseFloat(rawLimit) : 0;

      const theme = localStorage.getItem("ebv_theme") || "light";

      return { transactions, categories, categoryColors, spendingLimit, theme };
    } catch (e) {
      return {
        transactions: [],
        categories: ["Food", "Transport", "Fun"],
        categoryColors: { ...DEFAULT_CATEGORY_COLORS },
        spendingLimit: 0,
        theme: "light"
      };
    }
  },

  save(state) {
    try {
      localStorage.setItem("ebv_transactions", JSON.stringify(state.transactions));
      localStorage.setItem("ebv_categories", JSON.stringify(state.categories));
      localStorage.setItem("ebv_category_colors", JSON.stringify(state.categoryColors || {}));
      localStorage.setItem("ebv_spending_limit", String(state.spendingLimit));
      localStorage.setItem("ebv_theme", state.theme);
    } catch (e) {
      // Silently ignore QuotaExceededError, SecurityError, and any other exception
    }
  }
};

function renderCategoryColorManager() {
  const container = document.getElementById("category-color-list");
  if (!container) return;

  container.innerHTML = AppState.categories.map(function(cat) {
    const color = getCategoryColor(cat);
    return (
      '<label class="category-color-chip">' +
        '<input type="color" class="category-chip-input" data-category="' + cat + '" value="' + color + '" aria-label="Color for ' + cat + '" />' +
        '<span>' + cat + '</span>' +
      '</label>'
    );
  }).join('');
}

// Clears and rebuilds <option> elements in the transaction form's #category-select
// (and any other category-related selects) from AppState.categories.
// Built-ins ["Food", "Transport", "Fun"] are always first (guaranteed by Storage.load).
// Requirements: 5.4, 1.1
function populateCategorySelects() {
  const categorySelect = document.getElementById("category-select");
  if (categorySelect) {
    categorySelect.innerHTML = "";

    // Placeholder at the top
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select category...";
    placeholder.disabled = true;
    placeholder.selected = true;
    categorySelect.appendChild(placeholder);

    // One <option> per category in AppState
    AppState.categories.forEach(function(cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
  }

  renderCategoryColorManager();
}

// Validates the transaction input form.
// Checks Item Name, Amount, and Category; populates error spans on failure.
// Returns true if all validations pass, false otherwise.
// Requirements: 1.2, 1.3
function validateTransactionForm() {
  const itemNameInput = document.getElementById("item-name");
  const itemAmountInput = document.getElementById("item-amount");
  const categorySelectEl = document.getElementById("category-select");

  const itemNameError = document.getElementById("item-name-error");
  const itemAmountError = document.getElementById("item-amount-error");
  const categoryError = document.getElementById("category-error");

  // Clear all previous error messages
  if (itemNameError) itemNameError.textContent = "";
  if (itemAmountError) itemAmountError.textContent = "";
  if (categoryError) categoryError.textContent = "";

  let isValid = true;

  // Validate Item Name
  const itemName = itemNameInput ? itemNameInput.value.trim() : "";
  if (itemName === "") {
    if (itemNameError) itemNameError.textContent = "Item name is required";
    isValid = false;
  } else if (itemName.length > 100) {
    if (itemNameError) itemNameError.textContent = "Item name must be 100 characters or less";
    isValid = false;
  }

  // Validate Amount
  const rawAmount = itemAmountInput ? itemAmountInput.value : "";
  const amount = parseFloat(rawAmount);
  if (isNaN(amount) || amount <= 0) {
    if (itemAmountError) itemAmountError.textContent = "Amount must be a positive number";
    isValid = false;
  }

  // Validate Category
  const category = categorySelectEl ? categorySelectEl.value : "";
  if (category === "" || !AppState.categories.includes(category)) {
    if (categoryError) categoryError.textContent = "Please select a category";
    isValid = false;
  }

  return isValid;
}

// Applies the given theme to the document.
// Adds or removes the "dark" class on <body> and updates #theme-toggle's icon.
// Requirements: 9.2, 9.3, 9.4
function applyTheme(theme) {
  const toggleBtn = document.getElementById("theme-toggle");
  if (theme === "dark") {
    document.body.classList.add("dark");
    if (toggleBtn) toggleBtn.textContent = "☀️";
  } else {
    document.body.classList.remove("dark");
    if (toggleBtn) toggleBtn.textContent = "🌙";
  }
}

// ChartModule wraps Chart.js lifecycle (init and update).
// Full implementations come in tasks 7.1 and 7.2.
// Requirements: 4.1, 11.4
const ChartModule = {
  chart: null,
  init(canvasEl) {
    if (typeof Chart === "undefined" || !canvasEl) return;
    this.chart = new Chart(canvasEl, {
      type: "pie",
      data: {
        labels: [],
        datasets: [{
          data: [],
          backgroundColor: []
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: "bottom"
          }
        }
      }
    });
  },
  update(categoryTotals) {
    if (!this.chart) return;

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);
    const backgroundColor = labels.map(name => getCategoryColor(name));

    this.chart.data.labels = labels;
    this.chart.data.datasets[0].data = data;
    this.chart.data.datasets[0].backgroundColor = backgroundColor;
    this.chart.update();
  }
};

// Stub for task 7.3 — computes per-category spending totals from a transaction array.
// Returns an object mapping category name → total amount.
// Requirements: 4.1, 4.2, 4.3
function computeCategoryTotals(transactions) {
  return transactions.reduce((totals, t) => {
    if (totals[t.category] === undefined) {
      totals[t.category] = 0;
    }
    totals[t.category] += t.amount;
    return totals;
  }, {});
}

// Renders the per-category expense totals list next to the chart,
// sorted by highest or lowest total according to activeFilter.categorySortOrder.
function renderCategoryBreakdown(totals) {
  const listEl = document.getElementById("category-totals-list");
  if (!listEl) return;

  const entries = Object.keys(totals).map(name => ({
    name,
    total: totals[name],
    color: getCategoryColor(name)
  }));

  if (entries.length === 0) {
    listEl.innerHTML = '<p class="empty-state">No category expenses yet.</p>';
    return;
  }

  const grandTotal = entries.reduce((sum, e) => sum + e.total, 0);

  entries.sort((a, b) =>
    activeFilter.categorySortOrder === "asc"
      ? a.total - b.total
      : b.total - a.total
  );

  listEl.innerHTML = entries.map(function(entry) {
    const formatted = entry.total.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    const percent = grandTotal > 0 ? (entry.total / grandTotal) * 100 : 0;
    const percentText = percent.toFixed(1).replace(/\.0$/, "") + "%";

    return (
      '<div class="category-total-item">' +
        '<div class="category-total-top">' +
          '<div class="category-total-left">' +
            '<span class="category-color-dot" style="background-color:' + entry.color + '"></span>' +
            '<span class="category-total-name">' + entry.name + '</span>' +
          '</div>' +
          '<div class="category-total-right">' +
            '<span class="category-total-amount">' + formatted + '</span>' +
            '<span class="category-total-percent">' + percentText + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="category-bar-track">' +
          '<div class="category-bar-fill" style="width:' + percent.toFixed(1) + '%; background-color:' + entry.color + ';"></div>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

// Recomputes category totals from the given transactions and updates the pie chart
// and the category totals list.
// Requirements: 4.1, 4.2, 4.3, 4.4
function renderChart(transactions) {
  const totals = computeCategoryTotals(transactions);
  ChartModule.update(totals);
  renderCategoryBreakdown(totals);
}

// Helper to build HTML for a single transaction item.
function buildTransactionItemHTML(t) {
  const formattedAmount = t.amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const badgeBg = getCategoryColor(t.category);
  const badgeText = getContrastTextColor(badgeBg);
  return (
    '<div class="transaction-item">' +
      '<span class="category-badge" style="background-color:' + badgeBg + '; color:' + badgeText + ';">' + t.category + '</span>' +
      '<span class="transaction-name">' + t.name + '</span>' +
      '<span class="transaction-amount">' + formattedAmount + '</span>' +
      '<button class="delete-btn" data-id="' + t.id + '" aria-label="Delete ' + t.name + '">🗑</button>' +
    '</div>'
  );
}

// Renders the latest 5 transactions into #transaction-list on the main page.
// Shows #view-all-btn when there are more than 5 transactions.
function renderTransactionList(transactions) {
  const listEl = document.getElementById("transaction-list");
  const viewAllBtn = document.getElementById("view-all-btn");
  const countBadge = document.getElementById("transaction-count-badge");
  if (!listEl) return;

  const totalCount = transactions ? transactions.length : 0;
  if (countBadge) {
    countBadge.textContent = totalCount + " Total";
  }

  if (!transactions || transactions.length === 0) {
    listEl.innerHTML = '<p class="empty-state">No expenses recorded yet. Click + to add one!</p>';
    if (viewAllBtn) viewAllBtn.hidden = true;
    return;
  }

  // Sort newest first and take only the 5 most recent
  const latestFive = [...transactions]
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, 5);

  listEl.innerHTML = latestFive.map(buildTransactionItemHTML).join('');

  if (viewAllBtn) {
    if (transactions.length > 5) {
      viewAllBtn.hidden = false;
      viewAllBtn.textContent = "View All Expenses (" + transactions.length + ")";
    } else {
      viewAllBtn.hidden = true;
    }
  }
}

// Renders all filtered/sorted transactions inside the All Expenses modal.
function renderAllTransactionsList(transactions) {
  const allListEl = document.getElementById("all-transaction-list");
  if (!allListEl) return;

  if (!transactions || transactions.length === 0) {
    allListEl.innerHTML = '<p class="empty-state">No expenses match the selected filter.</p>';
    return;
  }

  allListEl.innerHTML = transactions.map(buildTransactionItemHTML).join('');
}

// Computes the total of all passed transactions and updates #balance-amount
// and #spending-limit-display. Applies "over-limit" when total exceeds AppState.spendingLimit.
function renderBalance(transactions) {
  const balanceEl = document.getElementById("balance-amount");
  const limitDisplayEl = document.getElementById("spending-limit-display");

  const total = transactions.reduce((sum, t) => sum + t.amount, 0);

  if (balanceEl) {
    balanceEl.textContent = total.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

    if (AppState.spendingLimit > 0 && total > AppState.spendingLimit) {
      balanceEl.classList.add("over-limit");
    } else {
      balanceEl.classList.remove("over-limit");
    }
  }

  if (limitDisplayEl) {
    const limitVal = AppState.spendingLimit > 0 ? AppState.spendingLimit : 0;
    limitDisplayEl.textContent = limitVal.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  }

  // Update budget usage progress bar
  const progressBar = document.getElementById("budget-progress-bar");
  const progressFill = document.getElementById("budget-progress-fill");
  const progressText = document.getElementById("budget-progress-text");

  if (progressFill && progressText) {
    progressFill.classList.remove("is-warning", "is-danger");

    if (AppState.spendingLimit > 0) {
      const rawPercent = (total / AppState.spendingLimit) * 100;
      const clampedPercent = Math.min(rawPercent, 100);
      const percentStr = rawPercent.toFixed(1).replace(/\.0$/, "");
      const limitStr = AppState.spendingLimit.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

      progressFill.style.width = clampedPercent.toFixed(1) + "%";
      if (progressBar) progressBar.setAttribute("aria-valuenow", Math.round(clampedPercent));

      if (rawPercent >= 100) {
        progressFill.classList.add("is-danger");
        progressText.textContent = percentStr + "% of " + limitStr + (rawPercent > 100 ? " (Over Limit!)" : " (Limit Reached)");
      } else if (rawPercent >= 75) {
        progressFill.classList.add("is-warning");
        progressText.textContent = percentStr + "% of " + limitStr;
      } else {
        progressText.textContent = percentStr + "% of " + limitStr;
      }
    } else {
      progressFill.style.width = "0%";
      if (progressBar) progressBar.setAttribute("aria-valuenow", "0");
      progressText.textContent = "0% (No limit set)";
    }
  }

  // Lock/unlock the + button and toggle the limit-reached notice
  const limitReached = isLimitReached(transactions);
  const limitNotice = document.getElementById("limit-reached-notice");
  const fabAddBtn = document.getElementById("open-add-modal-btn");

  if (limitNotice) {
    limitNotice.hidden = !limitReached;
  }

  if (fabAddBtn) {
    fabAddBtn.classList.toggle("is-disabled", limitReached);
    fabAddBtn.setAttribute("aria-disabled", limitReached ? "true" : "false");
    fabAddBtn.title = limitReached
      ? "Spending limit reached! Raise or clear your limit first."
      : "Add Expense";
  }
}

function isLimitReached(transactions = AppState.transactions) {
  if (AppState.spendingLimit <= 0) return false;
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  return total >= AppState.spendingLimit;
}

let limitToastTimer = null;
function showLimitToast(message) {
  const toast = document.getElementById("limit-toast");
  if (!toast) return;
  if (message) toast.textContent = message;
  toast.hidden = false;
  clearTimeout(limitToastTimer);
  limitToastTimer = setTimeout(function() {
    toast.hidden = true;
  }, 3500);
}

// Stub for task 10.2 — applies a sort key to a transaction array.
// Returns the array sorted by the given key; returns unsorted for "none" or unknown keys.
// Requirements: 6.3, 6.4
function applySortToTransactions(transactions, sortKey) {
  const copy = [...transactions]; // never mutate AppState.transactions
  switch (sortKey) {
    case "amount-asc":
      return copy.sort((a, b) => a.amount - b.amount);
    case "amount-desc":
      return copy.sort((a, b) => b.amount - a.amount);
    case "category-asc":
      return copy.sort((a, b) => a.category.localeCompare(b.category));
    case "none":
    default:
      return copy; // insertion order preserved
  }
}

// Updates activeFilter.month and triggers a full re-render.
// Passing an empty string or falsy value clears the month filter.
// Requirements: 6.1, 6.2
function handleMonthFilter(value) {
  activeFilter.month = value || null;
  render();
}

// Returns the subset of AppState.transactions that matches the active month filter,
// then passes that subset through applySortToTransactions for the active sort key.
// Requirements: 6.1, 6.2, 6.3, 6.4
function getFilteredTransactions() {
  let transactions = [...AppState.transactions].sort(
    (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
  );

  // Apply month filter
  if (activeFilter.month) {
    transactions = transactions.filter(t =>
      new Date(t.timestamp).toISOString().slice(0, 7) === activeFilter.month
    );
  }

  // Apply sort
  return applySortToTransactions(transactions, activeFilter.sort);
}

// Modal helpers
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
}

// render() orchestrates a full UI repaint on every data or filter change.
// Requirements: 8.1, 10.1
function render() {
  const filtered = getFilteredTransactions();
  renderBalance(AppState.transactions);
  renderTransactionList(AppState.transactions);
  renderAllTransactionsList(filtered);
  renderChart(AppState.transactions);
}

// Removes a transaction by id, persists the change, and re-renders the UI.
// Requirements: 2.3, 2.4
function handleDeleteTransaction(id) {
  AppState.transactions = AppState.transactions.filter(t => t.id !== id);
  Storage.save(AppState);
  render();
}

// Handles the transaction form submit event.
// Validates input, creates a Transaction object, persists it, and resets the form.
// Requirements: 1.4, 1.5
function handleAddTransaction(event) {
  event.preventDefault();

  if (isLimitReached()) {
    closeModal("add-transaction-modal");
    showLimitToast("🚫 Limit habis! Naikkan atau hapus Spending Limit untuk menambah transaksi.");
    return;
  }

  if (!validateTransactionForm()) {
    return;
  }

  const nameInput = document.getElementById("item-name");
  const amountInput = document.getElementById("item-amount");
  const categorySelect = document.getElementById("category-select");
  const newAmount = parseFloat(amountInput.value);

  if (AppState.spendingLimit > 0) {
    const currentTotal = AppState.transactions.reduce((sum, t) => sum + t.amount, 0);
    if (currentTotal + newAmount > AppState.spendingLimit) {
      const remaining = Math.max(0, AppState.spendingLimit - currentTotal);
      const remainingStr = remaining.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
      const amountError = document.getElementById("item-amount-error");
      if (amountError) {
        amountError.textContent = "Exceeds spending limit! Remaining: " + remainingStr;
      }
      return;
    }
  }

  const transaction = {
    id: (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : Date.now().toString() + Math.random().toString(36).slice(2),
    name: nameInput.value.trim(),
    amount: parseFloat(amountInput.value),
    category: categorySelect.value,
    timestamp: Date.now()
  };

  AppState.transactions.push(transaction);
  Storage.save(AppState);
  render();

  // Reset form fields
  nameInput.value = "";
  amountInput.value = "";
  categorySelect.value = "";
  closeModal("add-transaction-modal");
}

// Reads the spending-limit input, validates it, and persists the new limit.
// If the input is empty, NaN, or ≤ 0 the limit is cleared (set to 0).
// Requirements: 8.1, 8.4
function handleSetSpendingLimit() {
  const limitInput = document.getElementById("spending-limit-input");
  const inputValue = limitInput ? limitInput.value : "";
  const parsed = parseFloat(inputValue);

  if (inputValue === "" || isNaN(parsed) || parsed <= 0) {
    AppState.spendingLimit = 0;
  } else {
    AppState.spendingLimit = parsed;
  }

  Storage.save(AppState);
  render();
  closeModal("limit-modal");
}

// Adds a new custom category with its selected label color after validating it is non-empty and unique.
// Requirements: 5.2, 5.3, 5.4
function handleAddCategory() {
  const input = document.getElementById("custom-category-input");
  const colorInput = document.getElementById("custom-category-color");
  const errorSpan = document.getElementById("custom-category-error");

  const trimmedValue = input ? input.value.trim() : "";
  const pickedColor = colorInput ? colorInput.value : getCategoryColor(trimmedValue);

  if (errorSpan) errorSpan.textContent = "";

  if (trimmedValue === "") {
    if (errorSpan) errorSpan.textContent = "Category name cannot be empty";
    return;
  }

  if (AppState.categories.some(c => c.toLowerCase() === trimmedValue.toLowerCase())) {
    if (errorSpan) errorSpan.textContent = "Category already exists";
    return;
  }

  AppState.categories.push(trimmedValue);
  AppState.categoryColors[trimmedValue] = pickedColor;
  Storage.save(AppState);
  populateCategorySelects();
  render();
  document.getElementById("custom-category-input").value = "";
}

// Toggles between light and dark theme, persists the choice.
// Requirements: 9.2, 9.3, 9.4
function handleThemeToggle() {
  AppState.theme = AppState.theme === "light" ? "dark" : "light";
  applyTheme(AppState.theme);
  Storage.save(AppState);
}

// DOMContentLoaded drives the full boot sequence:
// load storage → apply theme → populate selects → init chart → render UI → wire events.
document.addEventListener("DOMContentLoaded", function() {
  Object.assign(AppState, Storage.load());
  populateCategorySelects();
  applyTheme(AppState.theme);

  const canvasEl = document.getElementById("chart-canvas");
  const chartFallback = document.getElementById("chart-fallback");
  if (typeof Chart !== "undefined") {
    ChartModule.init(canvasEl);
  } else {
    if (canvasEl) canvasEl.style.display = "none";
    if (chartFallback) chartFallback.style.display = "block";
  }

  // Restore spending limit input
  const limitInput = document.getElementById("spending-limit-input");
  if (limitInput && AppState.spendingLimit > 0) {
    limitInput.value = AppState.spendingLimit;
  }
  // Initial full render
  render();

  // Delegated click listener for delete buttons in both lists.
  // Requirements: 2.3, 2.4
  function attachDeleteListener(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.addEventListener("click", function(e) {
      const btn = e.target.closest(".delete-btn");
      if (btn) {
        const id = btn.getAttribute("data-id");
        handleDeleteTransaction(id);
      }
    });
  }
  attachDeleteListener("transaction-list");
  attachDeleteListener("all-transaction-list");

  // Theme toggle
  const themeToggleBtn = document.getElementById("theme-toggle");
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", handleThemeToggle);
  }

  // Transaction form submit
  const transactionForm = document.getElementById("transaction-form");
  if (transactionForm) {
    transactionForm.addEventListener("submit", handleAddTransaction);
  }

  // Set spending limit button (inside modal)
  const setLimitBtn = document.getElementById("set-limit-btn");
  if (setLimitBtn) {
    setLimitBtn.addEventListener("click", handleSetSpendingLimit);
  }

  // Add custom category button (inside Add Expense modal)
  const addCategoryBtn = document.getElementById("add-category-btn");
  if (addCategoryBtn) {
    addCategoryBtn.addEventListener("click", handleAddCategory);
  }

  // Live color picker listener for existing category labels
  const categoryColorList = document.getElementById("category-color-list");
  if (categoryColorList) {
    categoryColorList.addEventListener("input", function(e) {
      if (e.target.classList.contains("category-chip-input")) {
        const cat = e.target.getAttribute("data-category");
        if (cat) {
          AppState.categoryColors[cat] = e.target.value;
          Storage.save(AppState);
          render();
        }
      }
    });
  }

  // Month filter & clear button (inside All Expenses modal)
  const monthFilter = document.getElementById("month-filter");
  if (monthFilter) {
    monthFilter.addEventListener("change", function() {
      handleMonthFilter(this.value);
    });
  }

  const clearMonthBtn = document.getElementById("clear-month-btn");
  if (clearMonthBtn) {
    clearMonthBtn.addEventListener("click", function() {
      if (monthFilter) monthFilter.value = "";
      handleMonthFilter("");
    });
  }

  // Sort select listener
  const sortSelect = document.getElementById("sort-select");
  if (sortSelect) {
    sortSelect.addEventListener("change", function() {
      activeFilter.sort = this.value;
      render();
    });
  }

  // Category breakdown sort toggle (Highest ↓ / Lowest ↑)
  const categorySortBtn = document.getElementById("category-sort-btn");
  if (categorySortBtn) {
    categorySortBtn.addEventListener("click", function() {
      activeFilter.categorySortOrder =
        activeFilter.categorySortOrder === "desc" ? "asc" : "desc";
      categorySortBtn.textContent =
        activeFilter.categorySortOrder === "desc" ? "Highest ↓" : "Lowest ↑";
      render();
    });
  }

  // Modal open triggers
  const openLimitModalBtn = document.getElementById("open-limit-modal-btn");
  if (openLimitModalBtn) {
    openLimitModalBtn.addEventListener("click", function() {
      if (limitInput) {
        limitInput.value = AppState.spendingLimit > 0 ? AppState.spendingLimit : "";
      }
      openModal("limit-modal");
    });
  }

  const openAddModalBtn = document.getElementById("open-add-modal-btn");
  if (openAddModalBtn) {
    openAddModalBtn.addEventListener("click", function() {
      if (isLimitReached()) {
        showLimitToast("🚫 Limit habis! Naikkan atau hapus Spending Limit untuk menambah transaksi.");
        return;
      }
      openModal("add-transaction-modal");
    });
  }

  const viewAllBtn = document.getElementById("view-all-btn");
  if (viewAllBtn) {
    viewAllBtn.addEventListener("click", function() {
      openModal("all-transactions-modal");
    });
  }

  // Modal close buttons & backdrop click
  document.querySelectorAll("[data-close-modal]").forEach(function(btn) {
    btn.addEventListener("click", function() {
      closeModal(this.getAttribute("data-close-modal"));
    });
  });

  document.querySelectorAll(".modal-overlay").forEach(function(overlay) {
    overlay.addEventListener("click", function(e) {
      if (e.target === overlay) {
        closeModal(overlay.id);
      }
    });
  });

  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay:not([hidden])").forEach(function(overlay) {
        closeModal(overlay.id);
      });
    }
  });
});
