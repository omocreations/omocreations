# FIX4 implementation update — Accounting and Finance corrections

## Implemented in this code drop

### Shared accounting core (`accounting-core.js`)
- Upgraded central transaction documents to schema version 3 while retaining the existing exported function names and caller compatibility.
- Added optional split tender support for sales and refunds through `settlementBreakdown` / `refundBreakdown`.
- Added optional supplier settlement details. When no payment evidence is supplied, purchase value is conservatively credited to Supplier Payable; the code does not assume the supplier was paid.
- Added separate journal status `balanced_with_pending_valuation` for sales/returns whose revenue or refund journal balances but whose COGS valuation is incomplete.
- Added explicit journal balance totals and warning text; cost valuation completeness is not conflated with journal arithmetic balance.
- Weighted-average cost still refuses to convert unknown historical cost into zero.

### Finance (`finance.html`)
- Purchases are no longer treated as immediate COGS. Inventory and Store purchases are displayed as inventory acquisitions; they are not automatically P&L expenses.
- COGS is derived from posted journal lines on account 5000.
- Company Use expense is derived from posted journal lines on account 5100 and remains excluded from customer revenue.
- Transactions with pending valuation or unbalanced journals are counted for review.
- Removed the duplicated exchange-difference addition from the Cash In calculation because the exchange difference is already included in net revenue.
- Monthly comparison and month detail now use posted ledger COGS / Company Use journals rather than treating purchase receipts as COGS.

### Store transfer valuation (`store.html`, `approvals.html`)
- A Store-to-Inventory transfer is monetarily posted only when every allocated source cost pool and destination weighted-average update is complete.
- Partial/unknown transfer valuations no longer post a misleading partial carrying value as a fully valued asset transfer.

### Accounting ledger (`accounting.html`)
- COGS summary now reads net journal activity on account 5000 rather than summing all transaction cost snapshots.
- Pending-valuation journal status is included in review counts.

## Static validation performed
- 37 inline JavaScript blocks across the HTML pages checked with `node --check`: zero syntax errors.
- `accounting-core.js` module syntax checked.
- Accounting-core unit checks passed for normal sale, partially paid purchase, purchase with unknown settlement, return, Company Use, pending-valuation sale, and weighted-average cost.
- Every tested journal with lines balanced (debits equal credits).

## Not completed / not certified
- No browser session or Firestore writes were run. No live Firebase transaction was executed.
- No production data or Firestore rules were changed.
- The actual deployed Firestore rules file was not included as a deployable ruleset in this source bundle. `FIRESTORE_RULES_ADDON.txt` alone cannot override a permissive catch-all rule; do not publish it as a security fix.
- Existing callers do not yet all pass split-tender amounts or supplier payment evidence. The core accepts those fields, but legacy source documents without them remain unallocated/unknown and are not backfilled.
- Historical transactions without central journals do not have reliable reconstructable COGS. Their costs are not guessed.
- Payroll in the existing Finance page is still based on its existing current-staff calculation, not a verified historical payroll-payment ledger.
- Cash-flow reporting is not a cash-basis statement because historical purchase settlement, payroll payment and some refund settlement evidence is not consistently captured.
- Final release still requires controlled Light Testing against `livetesting-e8938`, followed by a separate review and explicit approval before any production merge/deployment.
