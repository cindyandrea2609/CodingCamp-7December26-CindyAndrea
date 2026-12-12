# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a mobile-friendly, client-side Expense & Budget Visualizer using plain HTML, CSS, and vanilla JavaScript. Work proceeds in waves: scaffold → storage → boot sequence → all feature modules in parallel → integration wiring → manual acceptance testing.

## Tasks

- [x] 1. Project scaffold
  - [x] 1.1 Create `index.html` with the page skeleton: `<head>` loading `css/style.css` and the Chart.js CDN script, `<body>` containing placeholder sections for header, balance card, input form, filter/sort bar, transaction list, and chart canvas
    - _Requirements: 11.2, 11.4_
  - [x] 1.2 Create `css/style.css` with CSS custom properties for light theme on `:root` and dark theme overrides on `body.dark` (`--bg`, `--surface`, `--text`, `--accent`, `--danger`, `--warning`, `--border`)
    - _Requirements: 9.2, 9.3, 11.2_
  - [x] 1.3 Create `js/app.js` with module-level `AppState` object, `activeFilter` object, and an empty `DOMContentLoaded` listener that will drive the boot sequence
    - _Requirements: 10.1, 11.1, 11.2_

- [x] 2. Storage module
  - [x] 2.1 Implement `Storage.load()` — reads the four `localStorage` keys (`ebv_transactions`, `ebv_categories`, `ebv_spending_limit`, `ebv_theme`), parses them, and returns a merged `AppState`; wraps `JSON.parse` in try/catch and returns default state on any error
    - _Requirements: 10.1, 10.3_
  - [x] 2.2 Implement `Storage.save(state)` — serializes and writes all four keys; wraps the write in try/catch to silently absorb `QuotaExceededError` or security exceptions
    - _Requirements: 10.2, 10.3_

- [x] 3. AppState initialization and page-load sequence
  - [x] 3.1 In `DOMContentLoaded`: call `Storage.load()`, assign result to `AppState`, then call `populateCategorySelects()` to build `<option>` elements in both the transaction form select and the custom-category area from `AppState.categories`
    - _Requirements: 10.1, 1.1, 5.4_
  - [x] 3.2 Implement `applyTheme(theme)` — adds or removes the `dark` class on `<body>` and updates the toggle button label/icon; call it during boot with the loaded theme value
    - _Requirements: 9.2, 9.3, 9.4_
  - [x] 3.3 Initialize `ChartModule` during boot: call `ChartModule.init(canvasEl)` to create the Chart.js instance; guard with `typeof Chart !== 'undefined'` check and show a fallback text message if Chart.js failed to load
    - _Requirements: 4.1, 11.4_
  - [x] 3.4 Restore spending-limit input field from `AppState.spendingLimit` during boot, then call `render()` to populate the full initial UI
    - _Requirements: 8.1, 10.1_

- [x] 4. Transaction input form
  - [x] 4.1 Mark up the form in `index.html` with fields for Item Name (`<input type="text">`), Amount (`<input type="number" step="0.01" min="0.01">`), Category (`<select>`), a submit button, and an `<span class="error">` placeholder beneath each field
    - _Requirements: 1.1_
  - [x] 4.2 Implement `validateTransactionForm()` — checks Item Name is non-empty after trim (max 100 chars), Amount is a positive float, and Category is a non-empty string from `AppState.categories`; populates error spans and returns `true`/`false`
    - _Requirements: 1.2, 1.3_
  - [x] 4.3 Implement `handleAddTransaction(event)` — calls `validateTransactionForm()`; on success, creates a Transaction object with `crypto.randomUUID()` (falling back to `Date.now() + Math.random()`), pushes it to `AppState.transactions`, calls `Storage.save()` and `render()`, then resets form fields
    - _Requirements: 1.4, 1.5_

- [x] 5. Transaction list rendering
  - [x] 5.1 Implement `renderTransactionList(transactions)` — sets `innerHTML` of the list container; each item shows name, formatted amount, category badge, and a delete button with `data-id` attribute; when the array is empty renders an empty-state message
    - _Requirements: 2.1, 2.2, 2.5_
  - [x] 5.2 Attach a delegated `click` listener on the list container; when a delete button is clicked, call `handleDeleteTransaction(id)` — filter the transaction out of `AppState.transactions`, call `Storage.save()` and `render()`
    - _Requirements: 2.3, 2.4_

- [x] 6. Total balance and spending-limit highlight
  - [x] 6.1 Implement `renderBalance(transactions)` — sums `amount` across the passed (filtered) transactions, formats as currency, and sets the balance element's text content
    - _Requirements: 3.1, 3.2, 3.3_
  - [x] 6.2 After computing the total in `renderBalance()`, compare it to `AppState.spendingLimit`; add class `over-limit` to the balance element when `spendingLimit > 0 && total > spendingLimit`, remove it otherwise
    - _Requirements: 8.2, 8.3_
  - [x] 6.3 Implement `handleSetSpendingLimit()` — parses the limit input, updates `AppState.spendingLimit` (0 if input is empty), calls `Storage.save()` and `render()`
    - _Requirements: 8.1, 8.4_
  - [x] 6.4 Add CSS rules for `.over-limit` using `var(--danger)` background color and a warning icon (⚠️ via `::before` pseudo-element or inline text)
    - _Requirements: 8.2_

- [x] 7. Pie chart module
  - [x] 7.1 Implement `ChartModule.init(canvasEl)` — creates a `new Chart(canvasEl, { type: 'pie', ... })` instance with an empty dataset and stores the reference; noop if `Chart` global is absent
    - _Requirements: 4.1_
  - [x] 7.2 Implement `ChartModule.update(categoryTotals)` — receives `{ category: total }` object; sets `chart.data.labels`, `chart.data.datasets[0].data`, and `chart.data.datasets[0].backgroundColor` from the fixed 10-color palette (cycling for more than 10 categories); calls `chart.update()`; handles empty object by clearing data arrays
    - _Requirements: 4.1, 4.2, 4.3, 4.4_
  - [x] 7.3 Implement `computeCategoryTotals(transactions)` — reduces the transactions array to `{ category: sum }` and returns it; called inside `renderChart()`
    - _Requirements: 4.1, 4.2_

- [x] 8. Custom categories
  - [x] 8.1 Add a custom-category mini-form to `index.html`: a text input, an Add button, and an error span
    - _Requirements: 5.1_
  - [x] 8.2 Implement `handleAddCategory()` — trims and validates the input (non-empty; not already in `AppState.categories` case-insensitively); on success pushes to `AppState.categories`, calls `Storage.save()`, calls `populateCategorySelects()` to refresh both selects, and clears the input
    - _Requirements: 5.2, 5.3, 5.4_
  - [x] 8.3 Implement `populateCategorySelects()` — clears and rebuilds `<option>` elements in the transaction form select and any filter/sort category controls from `AppState.categories`; always includes built-ins `["Food", "Transport", "Fun"]` as the first three options
    - _Requirements: 5.4_

- [x] 9. Month filter
  - [x] 9.1 Add a `<input type="month">` and a Clear button to the filter bar in `index.html`
    - _Requirements: 6.1_
  - [x] 9.2 Implement `handleMonthFilter(value)` — sets `activeFilter.month` to the input value or `null` when cleared; calls `render()`
    - _Requirements: 6.1, 6.3_
  - [x] 9.3 Implement `getFilteredTransactions()` — when `activeFilter.month` is set, filters `AppState.transactions` by comparing `new Date(t.timestamp).toISOString().slice(0, 7)` to `activeFilter.month`; then applies the active sort and returns the result
    - _Requirements: 6.2, 6.4_

- [ ] 10. Sort controls
  - [x] 10.1 Add a `<select>` sort control to the filter bar with options: Default (none), Amount ↑ (amount-asc), Amount ↓ (amount-desc), Category A–Z (category-asc)
    - _Requirements: 7.1_
  - [x] 10.2 Implement `applySortToTransactions(transactions, sortKey)` — returns a sorted copy of the array using the comparators from the design (`a.amount - b.amount`, `b.amount - a.amount`, `localeCompare`); `none` returns the array unchanged
    - _Requirements: 7.1, 7.2_
  - [-] 10.3 Attach a `change` listener to the sort select that updates `activeFilter.sort` and calls `render()`; confirm that `AppState.transactions` insertion order is not modified
    - _Requirements: 7.2, 7.3_

- [ ] 11. Dark/light mode toggle
  - [-] 11.1 Add a theme toggle button to the header in `index.html` (e.g., 🌙 / ☀️ icon button)
    - _Requirements: 9.1_
  - [-] 11.2 Implement `handleThemeToggle()` — flips `AppState.theme` between `"light"` and `"dark"`, calls `applyTheme()`, and calls `Storage.save()`
    - _Requirements: 9.2, 9.3, 9.4_

- [ ] 12. Responsive CSS and visual polish
  - [-] 12.1 Write base layout styles in `css/style.css`: flexbox/grid column layout for mobile-first (single column, all sections stacking), minimum usable width of 360 px
    - _Requirements: 12.3_
  - [ ] 12.2 Add a media query at `min-width: 768px` that places the transaction list and pie chart side by side in a two-column grid
    - _Requirements: 12.3_
  - [~] 12.3 Style the transaction list items with category color badges, readable typography using the CSS custom properties, and a max-height + `overflow-y: auto` on the list container for scrollability
    - _Requirements: 2.1, 12.3_
  - [~] 12.4 Style the input form, buttons, and balance card using CSS custom properties so all elements correctly reflect the active theme
    - _Requirements: 9.2, 9.3, 12.3_

- [ ] 13. Integration checkpoint — full end-to-end wiring
  - [~] 13.1 Wire all event listeners in `DOMContentLoaded`: form submit → `handleAddTransaction`, list click delegation → `handleDeleteTransaction`, custom-category submit → `handleAddCategory`, limit input → `handleSetSpendingLimit`, month input → `handleMonthFilter`, sort select → `handleSort`, theme button → `handleThemeToggle`
    - _Requirements: 1.4, 2.4, 5.2, 6.1, 7.1, 8.1, 9.1_
  - [~] 13.2 Implement the top-level `render()` function that calls `getFilteredTransactions()`, then passes the result to `renderBalance()`, `renderTransactionList()`, and `renderChart()` in sequence
    - _Requirements: 3.2, 4.2, 6.2, 7.3_
  - [~] 13.3 Manually verify the complete page-load sequence: open `index.html` in Chrome, Firefox, Edge, and Safari; confirm data loads from `localStorage`, theme applies, chart renders, and all interactive actions update the UI without a page reload
    - _Requirements: 11.3, 12.1, 12.2_

- [ ] 14. Manual acceptance testing
  - [~] 14.1 Run the manual test checklist from the design document: form validation errors, add/delete transactions, empty-state message, custom category add and duplicate rejection, month filter, sort cycling, spending-limit highlight on/off, theme toggle and reload persistence, full data persistence across page reload
    - _Requirements: 1.2, 1.3, 1.5, 2.5, 5.3, 6.3, 7.2, 8.3, 9.4, 10.1_
  - [~] 14.2 Test at 360 px viewport width in Chrome DevTools; confirm all sections are visible and usable with no horizontal overflow
    - _Requirements: 12.3_
  - [ ]* 14.3 Simulate Chart.js CDN failure by blocking the CDN request in DevTools Network tab; confirm the fallback message is shown and the app does not throw
    - _Requirements: 11.4_
  - [ ]* 14.4 Verify storage fallback: open the app in a private/incognito window where `localStorage` may be restricted; confirm the app loads with default state and all in-session actions work
    - _Requirements: 10.3_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3", "3.4"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "5.1", "5.2", "6.1", "6.2", "6.3", "6.4", "7.1", "7.2", "7.3", "8.1", "8.2", "8.3", "9.1", "9.2", "9.3", "10.1", "10.2", "10.3", "11.1", "11.2", "12.1", "12.2", "12.3", "12.4"] },
    { "id": 4, "tasks": ["13.1", "13.2"] },
    { "id": 5, "tasks": ["13.3"] },
    { "id": 6, "tasks": ["14.1", "14.2"] },
    { "id": 7, "tasks": ["14.3", "14.4"] }
  ]
}
```

## Notes

- Tasks 14.3 and 14.4 are optional (`- [ ]*`) edge-case tests that require DevTools or a private browsing window; run them after the required acceptance tests in wave 6 pass.
- The optional task `- [ ]*` marker means the task is desirable but not blocking for spec completion.
- All `localStorage` keys are prefixed `ebv_` to avoid collisions with other apps on the same origin.
