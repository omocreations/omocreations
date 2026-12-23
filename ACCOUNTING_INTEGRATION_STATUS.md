# OMO Creations — Accounting Integration Status

## Changes in this Light Testing candidate

- Standardized the shared transaction document to schema version 2.
- Added balanced debit/credit journal lines for transaction types where a reliable monetary amount is available.
- The Accounting Ledger now displays journal lines, debit totals, credit totals, and records requiring valuation/review.
- Finance now displays a separate summary of central `business_transactions` for the selected reporting period and links directly to the Accounting Ledger.
- Inventory receipts retain the optional purchase-cost amount entered in the Add Stock workflow; transfers are not treated as purchases.
- Purchase-request item selling prices are not misrepresented as purchase costs. Inventory receipts from purchase requests remain pending valuation until an actual acquisition cost is explicitly supplied.
- Wholesale sales preserve the Inventory source item ID in the sale item snapshot.
- Wholesale returns now split returned quantities back to the original Store and Inventory sources, retain the original transaction reference, and update the `wholesale_sales` record rather than attempting to update `sales`.
- Multiple partial wholesale returns use cumulative source allocation to reduce rounding drift.

## What is not yet complete

This candidate is not a final accounting sign-off. The following work remains necessary before calling the accounting system complete:

1. **Inventory costing / COGS:** Inventory products do not yet have a complete, controlled cost-layer or weighted-average costing model across Unit, Half, Quarter, Pack, Bundle and Yard stock pools. Sales journals therefore warn that COGS is pending.
2. **Company Use valuation:** Company Use correctly records zero customer revenue, but its stock cost cannot be posted until the relevant stock cost basis is established.
3. **Complete settlement accounting:** Mixed cash/transfer/POS tenders, mixed refund/store-credit returns, and exchange differences need transaction-specific settlement breakdowns before final financial statements can rely exclusively on the central journal.
4. **Finance consolidation:** Finance retains its existing historical reporting calculations and adds a central linked-transaction summary. Full migration of every report to a single central journal source has not yet been completed.
5. **Historical data:** Existing records are not migrated or rewritten. Their source documents remain available, but older transactions may not have central transaction IDs or journal lines.
6. **Runtime verification:** JavaScript syntax and local journal-builder checks passed. Firestore writes, permissions, stock arithmetic and cross-page behavior still require the controlled Light Testing scenarios in `ACCOUNTING_TEST_PLAN.md`.

## Data safety

- The intended testing Firebase project is `livetesting-e8938`.
- Do not switch to Production or deploy this candidate.
- Do not run these tests against `fashion-46e5d`.
