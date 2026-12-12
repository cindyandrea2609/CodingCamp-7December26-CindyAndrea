# Design Document

## Overview

The Expense & Budget Visualizer is a single-page web app delivered as a static HTML file with one CSS file and one JavaScript file. There is no build step, no server, and no framework. All state lives in memory during a session and is serialized to `localStorage` on every mutation. Chart.js (CDN) renders the pie chart.

**Key decisions:**

- **Single source of truth in memory.** A plain JavaScript object (`AppState`) holds all runtime data. Every user action mutates this object, then triggers a full UI re-render and a `localStorage` write. This keeps state predictable and avoids sync bugs between the DOM and storage.
- **Reactive render pipeline.** Rather than surgical DOM patches, every state change calls `render()`, which rebuilds the transaction list, updates the balance, refreshes the chart, and applies active filters and sort. At the data volumes expected (hundreds of transactions), this is fast enough and far simpler than diffing.
- **CSS custom properties for theming.** Light and dark mode are implemented as a single class toggle on `<body>` switching a set of CSS variables. No JavaScript computes colors.
- **Chart.js for the pie chart.** Loaded from CDN, it handles canvas rendering and empty-state edge cases cleanly.

---

## Architecture

```mermaid
flowchart TD
    subgraph HTML["index.html"]
        UI[DOM Elements]
    end

    subgraph JS["js/app.js"]
        State[AppState Object]
        Storage[Storage Module]
        Render[Render Pipeline]
        Handlers[Event Handlers]
        Chart[Chart Module]
    end

    subgraph CSS["css/style.css"]
        Theme[CSS Custom Properties\nLight / Dark]
    end

    subgraph External
        LS[localStorage API]
        CJS[Chart.js CDN]
    end

    UI -->|events| Handlers
    Handlers -->|mutate| State
    State -->|serialize| Storage
    Storage -->|read/write| LS
    State -->|read| Render
    Render -->|update DOM| UI
    Render -->|update data| Chart
    Chart -->|render canvas| UI
    CSS --> UI
    CJS --> Chart
```

**Data flow for every user action:**

1. Event handler is invoked.
2. Handler validates input (if needed), then mutates `AppState`.
3. Handler calls `Storage.save(AppState)`.
4. Handler calls `render()`.
5. `render()` applies active month filter and sort, then updates balance, transaction list, chart, and highlight state.

---

## File Structure

```
index.html          ← single entry point, loads CSS and JS
css/
  style.css         ← all styles, CSS custom properties for theming
js/
  app.js            ← all application logic
```

---

## Components and Interfaces

### AppState (in-memory object)

```js
AppState = {
  transactions: [         // array of Transaction objects, in insertion order
    {
      id: string,         // crypto.randomUUID() or Date.now().toString()
      name: string,       // item name
      amount: number,     // positive float
      category: string,   // category label
      timestamp: number   // Date.now() at creation
    }
  ],
  categories: string[],   // all categories; built-ins first, then custom
  spendingLimit: number,  // 0 means no limit set
  theme: "light" | "dark"
}
```

Built-in categories are always present: `["Food", "Transport", "Fun"]`. Custom categories are appended.

---

### Storage Module

Two functions, no dependencies beyond `localStorage`:

```js
Storage.load()   → AppState   // reads localStorage, returns default state on parse error
Storage.save(state)            // JSON.stringify and write; silently catches QuotaExceededError
```

Keys used:

| Key | Value |
|-----|-------|
| `ebv_transactions` | JSON array of Transaction objects |
| `ebv_categories` | JSON array of category strings |
| `ebv_spending_limit` | numeric string |
| `ebv_theme` | `"light"` or `"dark"` |

---

### Event Handlers

| Handler | Triggered by | Action |
|---------|-------------|--------|
| `handleAddTransaction` | Form submit | Validate fields → push to `AppState.transactions` → save → render |
| `handleDeleteTransaction(id)` | Delete button click | Filter out transaction by id → save → render |
| `handleAddCategory` | Custom category form submit | Validate name → push to `AppState.categories` → save → render (repopulates selects) |
| `handleSetSpendingLimit` | Spending limit input change | Parse value → update `AppState.spendingLimit` → save → render |
| `handleMonthFilter` | Month/year input change | Update `activeFilter.month` (UI-only state) → render |
| `handleSort` | Sort select change | Update `activeFilter.sort` (UI-only state) → render |
| `handleThemeToggle` | Theme toggle click | Flip `AppState.theme` → toggle class on `<body>` → save |

`activeFilter` is a module-level object (not persisted) that holds `{ month: string | null, sort: string }`.

---

### Render Pipeline

`render()` is the single function that synchronizes all DOM elements with `AppState` and `activeFilter`:

```
render()
  ├── getFilteredTransactions()   apply month filter, then sort
  ├── renderBalance()             sum filtered transactions; apply/remove over-limit class
  ├── renderTransactionList()     build list items from filtered+sorted array; show empty state
  └── renderChart()               compute per-category totals; call chartModule.update(data)
```

`render()` is cheap enough to call on every mutation. It does not recreate DOM nodes from scratch — it sets `innerHTML` on the list container and calls `chart.data` setters.

---

### Chart Module

Wraps a single `Chart.js` instance:

```js
ChartModule.init(canvasEl)        // creates Chart instance; called once on page load
ChartModule.update(categoryTotals) // object { category: total }; updates data and calls chart.update()
```

When `categoryTotals` is empty, `update()` sets an empty dataset so Chart.js renders a "no data" state (grey circle with legend).

Color palette: a fixed array of 10 distinct colors, cycling if more than 10 categories exist.

---

## Data Models

### Transaction (stored)

```js
{
  id: string,        // unique; used as delete key
  name: string,      // 1–100 characters
  amount: number,    // > 0, stored as float
  category: string,  // must exist in AppState.categories at time of display
  timestamp: number  // Unix ms; used for monthly grouping
}
```

### ActiveFilter (UI-only, not persisted)

```js
{
  month: string | null,  // "YYYY-MM" format, e.g. "2026-12"; null = show all
  sort: "none" | "amount-asc" | "amount-desc" | "category-asc"
}
```

---

## UI Layout

```
┌─────────────────────────────────┐
│  💰 Expense & Budget Visualizer  │  ← header + theme toggle (top-right)
├─────────────────────────────────┤
│  Total Balance: $XXX.XX  [⚠️]   │  ← balance card; ⚠️ appears when over limit
│  Spending limit: [_____] [Set]  │
├─────────────────────────────────┤
│  ┌─────────────────────────┐    │
│  │  Item Name  [          ]│    │  ← input form
│  │  Amount     [          ]│    │
│  │  Category   [     ▼    ]│    │
│  │  [+ Add Transaction]    │    │
│  └─────────────────────────┘    │
│  Custom category: [    ] [Add]  │
├─────────────────────────────────┤
│  [Month: ____-__] [Sort: ____]  │  ← filter + sort controls
├─────────────────────────────────┤
│  Transactions                   │
│  ┌────────────────────────────┐ │
│  │ 🍔 Lunch    $12.00  Food [🗑]│ │  ← scrollable list
│  │ 🚌 Bus      $2.50   Trans[🗑]│ │
│  │  ...                       │ │
│  └────────────────────────────┘ │
├─────────────────────────────────┤
│        [Pie Chart Canvas]       │  ← spending by category
└─────────────────────────────────┘
```

On mobile (≤ 600px), sections stack vertically in this order. On wider screens, the chart and transaction list display side by side.

---

## Theming

CSS custom properties are defined on `:root` (light) and overridden on `body.dark`:

```css
:root {
  --bg: #ffffff;
  --surface: #f5f5f5;
  --text: #1a1a1a;
  --accent: #4f46e5;
  --danger: #dc2626;
  --warning: #f59e0b;
  --border: #e5e7eb;
}

body.dark {
  --bg: #0f172a;
  --surface: #1e293b;
  --text: #f1f5f9;
  --accent: #818cf8;
  --danger: #f87171;
  --warning: #fbbf24;
  --border: #334155;
}
```

The theme toggle button adds/removes the `dark` class on `<body>` and writes the preference to `localStorage`.

---

## Validation Rules

| Field | Rule |
|-------|------|
| Item Name | Non-empty after trimming whitespace; max 100 characters |
| Amount | Parseable as a float; value > 0 |
| Category | Must be one of the values in `AppState.categories` |
| Custom Category | Non-empty after trim; not already in `AppState.categories` (case-insensitive) |
| Spending Limit | Parseable as a float; value > 0; empty input clears the limit (sets to 0) |

Validation errors appear as `<span class="error">` elements beneath each field. Errors are cleared when the user corrects the field or resubmits successfully.

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| `localStorage` unavailable (private browsing, quota) | `Storage.load()` returns default state; `Storage.save()` catches and ignores the error; app continues in-memory only |
| Invalid JSON in `localStorage` | `JSON.parse` wrapped in try/catch; returns default state |
| Chart.js CDN fails to load | `ChartModule.init()` checks for the global `Chart` object; if absent, hides the chart container and shows a text message |
| `crypto.randomUUID` unavailable | Falls back to `Date.now().toString() + Math.random()` for transaction IDs |

---

## Monthly Filter Logic

A transaction belongs to month `"YYYY-MM"` when:

```js
new Date(transaction.timestamp).toISOString().slice(0, 7) === activeFilter.month
```

When `activeFilter.month` is `null`, all transactions pass through.

The month filter affects the transaction list, the total balance sum, and the pie chart data simultaneously (Requirement 6.2).

---

## Sort Logic

Applied after the month filter:

| Sort key | Comparator |
|----------|-----------|
| `amount-asc` | `a.amount - b.amount` |
| `amount-desc` | `b.amount - a.amount` |
| `category-asc` | `a.category.localeCompare(b.category)` |
| `none` | original insertion order |

Sort is display-only; `AppState.transactions` retains insertion order (Requirement 7.2).

---

## Spending Limit Highlight

After `renderBalance()` computes the filtered total:

```js
if (AppState.spendingLimit > 0 && total > AppState.spendingLimit) {
  balanceEl.classList.add("over-limit");
} else {
  balanceEl.classList.remove("over-limit");
}
```

The `.over-limit` class applies a red background and warning icon via CSS (Requirement 8.2).

---

## Page Load Sequence

```
1. DOMContentLoaded fires
2. Storage.load() → AppState
3. populateCategorySelects()       build <option> elements from AppState.categories
4. applyTheme(AppState.theme)      set body class, update toggle button label
5. ChartModule.init(canvasEl)      create Chart.js instance
6. restoreSpendingLimitInput()     populate limit input from AppState.spendingLimit
7. render()                        full initial render
```

---

## Testing Strategy

No test framework is required (NFR-1). The following manual test checklist covers all acceptance criteria:

| Area | Test |
|------|------|
| Form validation | Submit with empty name, zero amount, no category — confirm errors appear and no transaction is added |
| Add transaction | Submit valid form — confirm item appears in list, balance updates, chart updates, fields clear |
| Delete transaction | Click delete — confirm item removed, balance recalculates, chart updates |
| Empty state | Delete all items — confirm empty-state message and chart placeholder appear |
| Custom category | Add new category — confirm it appears in both selects; add duplicate — confirm error |
| Month filter | Add transactions across two months; filter to one — confirm list, balance, and chart reflect only that month |
| Sort | Add transactions of mixed amounts and categories; cycle through sort options — confirm order |
| Spending limit | Set limit below current balance — confirm highlight; raise limit above balance — confirm highlight removed |
| Theme toggle | Toggle to dark — confirm dark styles; refresh page — confirm preference restored |
| Persistence | Add items, refresh page — confirm all items, categories, limit, and theme reload |
| LocalStorage unavailable | Cannot be tested manually in most browsers; code path covered by defensive try/catch |
| Chart.js CDN failure | Block CDN in DevTools Network tab — confirm fallback message shown |
| Mobile layout | Test at 360px viewport — confirm all sections visible and usable |
