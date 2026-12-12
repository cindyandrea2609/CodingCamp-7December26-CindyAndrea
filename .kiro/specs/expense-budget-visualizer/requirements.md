# Requirements Document

## Introduction

The Expense & Budget Visualizer is a mobile-friendly, client-side web application that helps users track their daily spending. It operates entirely in the browser using HTML, CSS, and vanilla JavaScript, with data persisted through the browser's Local Storage API. The app displays a running total balance, a scrollable transaction history, a pie chart of spending by category, and several quality-of-life features such as custom categories, monthly summaries, sortable lists, spending-limit highlights, and a dark/light mode toggle.

No backend server, build tools, or test framework is required. The app must be delivered as a single HTML entry point with one CSS file in `css/` and one JavaScript file in `js/`.

## Glossary

| Term | Definition |
|------|------------|
| **App** | The Expense & Budget Visualizer web application |
| **Transaction** | A single expense record consisting of an item name, amount, and category |
| **Category** | A label grouping transactions; built-in options are Food, Transport, and Fun; users may also create custom categories |
| **Total Balance** | The sum of all transaction amounts currently stored |
| **Local Storage** | The browser's `localStorage` API used to persist all data client-side |
| **Pie Chart** | A circular chart rendered via Chart.js showing each category's share of total spending |
| **Spending Limit** | A per-category or global threshold set by the user, above which spending is visually highlighted |
| **Monthly Summary** | A filtered view showing only transactions recorded in a selected calendar month |
| **Dark Mode / Light Mode** | Alternative color themes the user can toggle between |

---

## Requirements

### Requirement 1: Transaction Input Form

**User Story:** As a user, I want to enter an expense with a name, amount, and category so that my spending is recorded accurately.

#### Acceptance Criteria

1.1 THE App SHALL provide an input form with three fields: Item Name (text), Amount (numeric), and Category (select).

1.2 WHEN the user submits the form, THE App SHALL validate that Item Name is non-empty, Amount is a positive number, and Category is selected.

1.3 IF any required field is empty or invalid THEN THE App SHALL display an inline validation error message and prevent the transaction from being saved.

1.4 WHEN all fields are valid and the form is submitted, THE App SHALL add the transaction to the transaction list and persist it to Local Storage.

1.5 WHEN a transaction is successfully added, THE App SHALL clear all form fields and reset them to their default state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see all my recorded transactions in a scrollable list so that I can review my spending history.

#### Acceptance Criteria

2.1 THE App SHALL display a scrollable list of all stored transactions, each showing Item Name, Amount, and Category.

2.2 WHEN a new transaction is added, THE App SHALL insert it into the list immediately without a page reload.

2.3 THE App SHALL provide a delete button for each transaction in the list.

2.4 WHEN the user clicks a transaction's delete button, THE App SHALL remove that transaction from the list and from Local Storage.

2.5 WHEN the transaction list is empty, THE App SHALL display an empty-state message indicating no transactions have been recorded.

---

### Requirement 3: Total Balance Display

**User Story:** As a user, I want to see my total spending balance at a glance so that I know how much I have spent overall.

#### Acceptance Criteria

3.1 THE App SHALL display the total balance as the sum of all transaction amounts prominently at the top of the page.

3.2 WHEN a transaction is added or deleted, THE App SHALL recalculate and update the total balance display automatically.

3.3 WHEN no transactions exist, THE App SHALL display the total balance as zero.

---

### Requirement 4: Visual Pie Chart

**User Story:** As a user, I want a pie chart showing spending by category so that I can quickly see where my money is going.

#### Acceptance Criteria

4.1 THE App SHALL render a pie chart using Chart.js that shows each category's share of total spending.

4.2 WHEN a transaction is added or deleted, THE App SHALL update the pie chart automatically to reflect the current data.

4.3 WHEN only one category has spending, THE App SHALL still render the pie chart correctly as a full circle for that category.

4.4 WHEN no transactions exist, THE App SHALL display a placeholder or empty state in place of the chart.

---

### Requirement 5: Custom Categories

**User Story:** As a user, I want to add my own spending categories beyond the built-in ones so that I can track any type of expense.

#### Acceptance Criteria

5.1 THE App SHALL provide a mechanism for the user to create a new custom category by entering a category name.

5.2 WHEN a custom category is created, THE App SHALL add it to the Category select field and persist it to Local Storage.

5.3 IF the user submits a custom category name that is empty or already exists THEN THE App SHALL display an error and prevent the duplicate from being saved.

5.4 THE App SHALL display custom categories alongside the built-in categories (Food, Transport, Fun) in all category selects and filters.

---

### Requirement 6: Monthly Summary View

**User Story:** As a user, I want to filter transactions by month so that I can review my spending for a specific time period.

#### Acceptance Criteria

6.1 THE App SHALL provide a month/year selector that filters the transaction list and total balance to show only transactions recorded in the selected month.

6.2 WHEN the user selects a month, THE App SHALL update the transaction list, total balance, and pie chart to reflect only that month's transactions.

6.3 WHEN the user clears the month filter, THE App SHALL restore the unfiltered view showing all transactions.

6.4 THE App SHALL record a timestamp for each transaction at the time it is created and use that timestamp for monthly filtering.

---

### Requirement 7: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or category so that I can find and analyze entries more easily.

#### Acceptance Criteria

7.1 THE App SHALL provide sort controls that allow the user to sort the transaction list by Amount (ascending or descending) or by Category (alphabetical).

7.2 WHEN the user selects a sort option, THE App SHALL reorder the displayed list immediately without altering the stored order in Local Storage.

7.3 WHEN new transactions are added, THE App SHALL apply the currently active sort to the updated list.

---

### Requirement 8: Spending Limit Highlight

**User Story:** As a user, I want to set a spending limit so that I am visually alerted when I exceed it.

#### Acceptance Criteria

8.1 THE App SHALL provide an input for the user to set a spending limit (a positive monetary value) and persist it to Local Storage.

8.2 WHEN the total balance exceeds the spending limit, THE App SHALL apply a distinct visual highlight (e.g., color change or warning badge) to the total balance display.

8.3 WHEN the total balance is at or below the spending limit, THE App SHALL display the total balance without the highlight.

8.4 WHEN the spending limit is updated, THE App SHALL immediately re-evaluate and update the highlight state.

---

### Requirement 9: Dark / Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light themes so that the app is comfortable to use in different lighting conditions.

#### Acceptance Criteria

9.1 THE App SHALL provide a toggle control to switch between dark mode and light mode.

9.2 WHEN the user activates dark mode, THE App SHALL apply a dark color scheme to all UI elements.

9.3 WHEN the user activates light mode, THE App SHALL apply a light color scheme to all UI elements.

9.4 THE App SHALL persist the user's theme preference to Local Storage and restore it on the next page load.

---

### Requirement 10: Data Persistence

**User Story:** As a user, I want my data to be saved between sessions so that I do not lose my transaction history when I close the browser.

#### Acceptance Criteria

10.1 THE App SHALL load all transactions, custom categories, spending limit, and theme preference from Local Storage on page load.

10.2 WHEN any data-changing action occurs (add/delete transaction, add category, change limit, change theme), THE App SHALL immediately write the updated state to Local Storage.

10.3 IF Local Storage is unavailable or returns invalid data THEN THE App SHALL initialize with empty default state without throwing an uncaught error.

---

### Requirement 11: Technical Constraints

**User Story:** As a developer, I want the app to follow strict technology and file structure rules so that it remains simple, portable, and easy to maintain.

#### Acceptance Criteria

11.1 THE App SHALL be implemented using only HTML, CSS, and vanilla JavaScript with no front-end frameworks.

11.2 THE App SHALL contain exactly one CSS file located at `css/style.css` and exactly one JavaScript file located at `js/app.js`.

11.3 THE App SHALL function correctly in the latest stable versions of Chrome, Firefox, Edge, and Safari without polyfills.

11.4 THE App SHALL require no backend server, build step, or external dependency other than Chart.js loaded via CDN.

---

### Requirement 12: Non-Functional: Performance and Usability

**User Story:** As a user, I want the app to load quickly and respond instantly so that it feels smooth and professional to use.

#### Acceptance Criteria

12.1 THE App SHALL render the initial UI and load all Local Storage data within two seconds on a modern device over a standard broadband connection.

12.2 WHEN the user performs any action (add, delete, sort, filter), THE App SHALL reflect the change in the UI within 100 milliseconds.

12.3 THE App SHALL present a clean, minimal interface with clear visual hierarchy and readable typography that is usable on mobile screen widths of 360 px and above.
