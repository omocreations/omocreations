# OMO Creations — Integrated Accounting Test Plan

Use only the Light Testing Firebase project. Do not use production records.

## Required balance rules

**Inventory Available** = Original Opening Stock + Opening Corrections + Additional Stock Received + Purchases Received + Transfers In + Returns In − Normal Sales − Company Use − Inventory-supplied Wholesale − Promo Sales − Transfers Out ± Manual Corrections.

**Store Available** = Store Opening Stock + Purchases Received + Returns In + Transfers In − Wholesale supplied from Store − Store Sales − Transfers Out ± Manual Corrections.

**Total business stock** = Inventory Available + Store Available. A Store-to-Inventory transfer must not change this total. Wholesale borrowing from Inventory to complete a sale is an immediate sale-source split, not an outstanding loan balance.

## Transaction type / financial treatment

| Type | Stock source | Revenue | Expense |
|---|---|---:|---:|
| normal_sale | Inventory | Yes | No |
| company_use | Inventory | 0 | No customer revenue |
| wholesale_sale | Store then Inventory shortage | Yes | No |
| promo_sale | Inventory | Yes, promo price | No |
| store_purchase | Supplier to Store | No | Purchase cost |
| purchase_receipt | Supplier to Inventory | No | Cost comes from purchase workflow |
| store_transfer | Store to Inventory | No | No |
| return | Original source location | Refund/reversal as applicable | No |
| stock_correction | Relevant location | No | No |

## Required transaction links

Every newly integrated operation should have one `business_transactions/{transactionId}` record. Every associated stock movement should carry that same `transactionId`. The source business document should also carry the same transaction ID where the operation creates one.

## Release candidate v2 journal checks

- Newly written central transactions use `schemaVersion: 2` and include journal lines where the source transaction supplies a reliable monetary value.
- Every journal line has an account code, account name, debit, credit and memo. The sum of debits must equal the sum of credits for every posted journal.
- Sales journal entries record cash/clearing and sales revenue. Sales are marked with a warning because cost of goods sold is not yet calculated from item-level cost layers.
- Purchases received into Store or Inventory debit the relevant inventory asset and credit cash/supplier payable. A purchase receipt carries cost forward from its purchase request.
- Returns record Sales Returns against the refund or store-credit settlement account when the amount is known.
- Company Use, stock corrections, opening stock and unpriced transfers remain `needs_valuation`; do not invent a monetary value from the selling price.
- Historical schema v1 transactions remain visible but have no journal lines; they are not backfilled or guessed.

## Required Light Testing scenarios

1. Create an Inventory item with opening stock. Confirm the stock item, opening movement and central transaction share the transaction ID.
2. Add stock. Confirm original opening quantity stays unchanged, available quantity increases, and the additional-stock movement and transaction share an ID.
3. Make a normal sale. Confirm the sale, every stock movement and central transaction share one ID; confirm stock falls by the exact sold quantity and journal debits equal credits.
4. Make a Company Use transaction. Confirm no revenue is posted and the journal is flagged for cost valuation rather than using the selling price as an expense.
5. Make a wholesale sale with Store stock only, then another requiring Inventory supply. Confirm Store is used first, Inventory supplies only the shortage, both movements share the wholesale transaction ID, and no outstanding borrowed-stock balance is created.
6. Return part of a wholesale sale. Confirm the original wholesale sale document is updated and returned stock is restored to the original Store/Inventory sources.
7. Make a promo sale. Confirm promo price is the recognized revenue and Inventory decreases.
8. Purchase directly into Store. Confirm Store quantity, purchase document, movement and central transaction share one ID and the purchase journal balances.
9. Send a purchase request to Incoming Inventory and confirm receipt. Confirm the receipt transaction references the purchase request as its parent, updates Inventory once, and carries the purchase cost.
10. Transfer Store stock to Inventory. Confirm Store decreases, Inventory increases by the same quantity, total business stock is unchanged, and the operation is not treated as revenue or a new purchase.
11. Process a normal return, store-credit return and exchange. Confirm stock source, original transaction reference and settlement treatment.
12. Compare Finance's linked-transaction summary with the Accounting Ledger for the same date range.

Do not use production data. Use small disposable test products and retain screenshots/IDs for each verification.

## V2.1 regression checks

Before resuming the full accounting suite, run these focused regression checks:

A. **Store purchase with legacy missing cost fields:** purchase into an existing Store item whose document has no `halfCost` or `quarterCost`; confirm no Firestore `undefined` error, quantity increases once, and purchase/movement/central transaction share one ID.
B. **Promo movement snapshot:** perform a unit promo sale; confirm the movement records the exact before, deduction, and after quantities and shares the promo transaction ID.
C. **Normal return movement snapshot:** return a resellable unit from a normal sale; confirm the return movement records exact before/after stock and references the original sale transaction.
D. **Approvals Center:** approve one incoming receipt; confirm the Store/Inventory movements and central transaction share the same ID, snapshots are accurate, and the incoming source snapshot is preserved in the central transaction.
E. **Purchase request lineage:** create and approve a purchase request, mark it purchased, then receive it; confirm the receipt transaction has a different ID from the request and references the request transaction ID as its parent.
F. **Wholesale Inventory supply:** sell more than Store quantity; confirm Store supplies first, Inventory supplies only the shortage, the Inventory movement type is `wholesale_inventory_supply`, and the source is not shown as an outstanding loan.
G. **Legacy history display:** inspect an old movement missing before/after fields; confirm the UI displays `Not recorded`, not `0 → 0`.


## Unified Purchase Workflow — Light Testing

Run these tests only in the Light Testing Firebase project. Do not use Production.

1. Open Purchases → Record Purchase. Confirm the destination selector offers Inventory and Store.
2. Select an existing General product. Confirm its category and General classification load automatically; receive a small test quantity into Inventory and verify only Inventory increases.
3. Repeat with an existing Fashion product. Verify Full, Half and Quarter quantities are independently recorded.
4. Repeat with a Pack/Bundle product. Verify pack and bundle quantities and configured conversion sizes are retained.
5. Repeat with a Measured product. Verify Yard and Bundle remain independent, with no conversion.
6. Select Store as destination and receive a small quantity. Verify only Store stock increases and the linked Store movement shows before/after balances.
7. Register a new product from the purchase form. Confirm its original opening stock is frozen at zero and the received quantity is recorded as a purchase movement, not opening stock.
8. Verify each completed purchase has one shared transaction ID across the purchase record, stock movement and `business_transactions` record.
9. Verify Purchase History shows supplier, amount, destination and purchaser.
10. Confirm Inventory's separate Receive Additional Stock workflow remains available and does not create a supplier purchase record.

Do not perform any test that would affect Production. Do not repeat a purchase if the submit result is uncertain; inspect the purchase record and transaction ID first.

## V2.3 — Weighted-Average Costing Regression Tests

Run only in `livetesting-e8938`. Use disposable products with known opening quantities and costs. Do not use Production.

1. **New General product:** purchase 10 units at ₦100 each. Confirm `unitCost` becomes ₦100 and the product cost valuation status is `valued`.
2. **Weighted average:** purchase 10 more units of the same product at ₦120 each. Confirm `unitCost` becomes ₦110 (not ₦120), stock increases by 10 once, and the purchase journal debits the correct location asset for ₦1,200.
3. **Legacy unknown cost safeguard:** use a separate existing product with positive stock and no reliable cost. Purchase more stock. Confirm the old cost is not silently treated as zero and `costValuationStatus` becomes `needs_valuation`.
4. **Fashion pools:** purchase Full, Half and Quarter quantities with different costs. Confirm each cost pool is averaged independently.
5. **Pack/Bundle pools:** purchase loose units, packs and bundles with known pack/bundle sizes. Confirm unit-equivalent stock and weighted-average unit cost reflect total acquisition cost divided by incoming unit-equivalent quantity. Confirm pack and bundle cost fields remain separate.
6. **Measured pools:** purchase Yard and Bundle quantities. Confirm yardCost and bundleCost are averaged independently, with no conversion.
7. **Normal sale COGS:** sell a known quantity from a fully valued General product. Confirm the central transaction posts Dr Cash/Bank, Cr Sales Revenue, Dr COGS and Cr Inventory; debits equal credits.
8. **Wholesale source split:** sell a quantity supplied partly by Store and partly by Inventory, with both locations carrying known costs. Confirm COGS is split to Store and Inventory asset accounts according to actual source quantities.
9. **Company Use:** issue known-cost stock for company use. Confirm no sales revenue is posted; Dr Company Use Expense and Cr Inventory are posted at cost.
10. **Promo sale:** sell known-cost inventory through Promo. Confirm promo revenue and COGS are both posted and the journal balances.
11. **Unknown cost sale:** sell stock from a pool with no reliable cost. Confirm the system does not invent COGS and flags the transaction `needs_valuation`.
12. **Accounting Ledger:** confirm COGS totals and per-transaction cost valuation statuses are visible.

Do not repeat any purchase or sale if the result is uncertain. First inspect the source document, stock movement and `business_transactions/{transactionId}` record.

## V2.4 Light Testing — Initial pools, Fashion history, Store transfers

1. Create a disposable Fashion item with Unit 100, Half 60, Quarter 50. Confirm the main Initial column shows all three values and the Initial detail shows all three independently.
2. Open Edit Initial as an admin. Change only Half and Quarter with a reason. Confirm the current Half and Quarter quantities move by the same differences, Unit is unchanged, and an `initial_correction` movement is written.
3. Sell a controlled Fashion test: Unit 10, Half 5, Quarter 4. Confirm the sale receipt lines, stock quantities, Inventory Unit Sold / Half Sold / Quarter Sold columns, and Item History all agree. Confirm each pool has its own before/after values. Investigate any repeated Unit line before continuing.
4. Create a disposable Pack/Bundle item. Enter individual-equivalent stock, initial Pack count, and initial Bundle count. Confirm all three appear in Initial details and can be corrected independently with a reason.
5. Create a disposable Store item with known quantities and known cost values for the relevant pools. Transfer a subset to Inventory. Confirm each Store pool decreases by exactly the allocated amount and the matching Inventory pool increases by exactly that amount.
6. Confirm the transfer creates one linked business transaction, does not create sales revenue or a new purchase expense, and carries source cost using weighted average where cost history is reliable.
7. Repeat a transfer where source cost is missing. Confirm quantity transfer still works and the destination is marked `needs_valuation` rather than receiving a fabricated cost.
8. Repeat the transfer through the Approvals route if that is the route used by the operator. Confirm the same pool and cost safeguards.
9. Check that Store and Inventory quantities, stock movement records, and the central accounting ledger agree. Do not test on production data.

## V2.5 regression checks — Store transfer, split tender, Unit history

1. **General Store → Incoming transfer:** Open a general Store item with 10 units. Transfer 5 units. The allocation must show 5 units (not 0), and the request must enter Incoming Inventory with `allocation.unit = 5`. A zero-quantity transfer must be rejected. A quantity above the Store balance must be rejected. Repeat with a Store item holding 20 units and verify that 20 can be queued.
2. **Split Cash + POS / Cash + Transfer:** Enter Cash and the second tender amount. The Total paid display must add both fields. For a ₦2,200 sale, Cash ₦200 + POS/Transfer ₦2,000 must display ₦2,200 and pass validation. An incorrect total must be blocked. Verify regular, Company Use and Wholesale forms.
3. **Unit sales history compatibility:** Open Unit Sales History for an item whose sale records store `size: "1"` or `size: "1.0"`. The existing unit sales must display instead of “No unit sales found.” Half and Quarter filters must remain independent.
4. **No production test:** Run these checks only in the separate Light Testing Firebase project.


## V2.6 Light Testing — Fashion Store base-unit transfers

1. Create a disposable Store item with 100 Unit stock and a known unit cost (for example ₦1,000). Do not use a live/production item.
2. Start a Store → Inventory transfer of 20 base units for a Fashion destination. Allocate Unit 10, Half 10, Quarter 20. Confirm the conversion: 10 + (10 × 0.5) + (20 × 0.25) = 20.
3. Send to Incoming and approve. The approval must not compare 10 Half or 20 Quarter against nonexistent Store Half / Quarter pools.
4. Confirm Store Unit stock falls from 100 to 80; Store Half and Quarter remain unchanged. Confirm Inventory receives Unit +10, Half +10, Quarter +20.
5. Confirm Store movement records Unit −20, and Inventory movement records the three destination pool additions. The two movements must share one transaction ID.
6. With source Unit cost ₦1,000, confirm transferred carrying value is ₦20,000. Destination pool costs should be Unit ₦1,000, Half ₦500, Quarter ₦250 (subject to weighted-average combination with any existing known-cost stock).
7. Confirm the central ledger shows a ₦20,000 Store Transfer and a balanced journal: Dr Inventory — Inventory Location ₦20,000; Cr Inventory — Store Location ₦20,000. Revenue and purchase expense must remain zero.
8. Repeat with missing source cost. Quantity movement must still be valid, but the transfer must show `needs_valuation` and must not invent a monetary value.
9. Repeat the approval route from Approvals and compare the same results. Do not test on production data.
