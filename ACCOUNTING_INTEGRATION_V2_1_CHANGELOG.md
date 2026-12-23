# OMO Creations — Light Testing V2.1 Correction Build

This build is based on `OMO-Creations-Accounting-Integration-Light-Testing-v2-Candidate.zip`.
It is a Light Testing candidate only. It has not been connected to or deployed against Production.

## Corrections included

1. **Store purchase Firestore error**
   - Existing Store item updates now normalize `unitCost`, `halfCost`, and `quarterCost` before writing.
   - Missing legacy cost fields no longer pass `undefined` into `writeBatch.update()`.
   - A supplied positive cost replaces the prior cost; when no new cost is supplied, a valid existing cost is preserved, otherwise the stored fallback is `0`.

2. **Promo stock movement history**
   - Promo movements now include before/after values for Unit, Half, Quarter, Pack, Bundle, and Yard pools.
   - Promo central transaction now also carries the payment method.

3. **Return stock movement history**
   - Normal return movements now include before/after values for supported quantity pools, including Pack/Bundle and measured Yard/Bundle.
   - Wholesale return source-split movements already carried before/after values and remain linked to the return transaction.

4. **Inventory history display**
   - The history model no longer converts absent historical before/after values to zero.
   - Old movements without snapshots display `Not recorded` rather than a misleading `0 → 0`.

5. **Approvals Center transaction linkage**
   - Approved incoming stock now uses the incoming record's transaction ID, or generates one if absent.
   - Store and Inventory movements share that ID and include before/after values.
   - A central `business_transactions` record is written in the same batch.
   - The source incoming record is embedded as a snapshot in the immutable central transaction; no new Firestore collection or rule change is required.

6. **Purchase request lineage**
   - New purchase requests receive a unique transaction ID and an immutable central transaction record.
   - Each subsequent receipt receives its own transaction ID and links to the purchase request transaction through `parentTransactionId`.
   - The purchase request document retains its workflow status and the receipt transaction IDs.
   - The build does not attempt to update immutable central transaction records.

7. **Wholesale terminology and stock source**
   - New Inventory-supplied wholesale movements use `wholesale_inventory_supply` rather than a borrowing movement type.
   - The movement records the Inventory before/after quantity and shares the wholesale transaction ID.
   - The sale item records `inventorySuppliedQty` while retaining legacy source fields for compatibility with existing returns.
   - Inventory, Store, and Sales-facing labels describe Inventory stock as supplied to complete a wholesale sale, not as an outstanding loan.

## Validation performed

- Node.js syntax check passed for all seven modified HTML modules.
- Node.js syntax check passed for `accounting-core.js`.
- Static source checks confirmed the corrected cost update, promo/return quantity snapshots, approval central transaction write, and new wholesale movement type.
- ZIP integrity check is required after packaging.

## Not yet verified

- Live Firestore write permissions and transaction behavior.
- Store purchase completion against an existing legacy Store item missing `halfCost`.
- Actual promo and return quantity snapshots in the browser.
- Approval flow and source snapshot writes.
- Wholesale return source restoration after the new movement type.

These require controlled testing in `livetesting-e8938`. Do not use Production.


## V2.2 — Unified Purchase Receiving

- Replaced the Store-only direct purchase form with a unified Record Purchase workflow.
- Users can select an existing Inventory product or an existing Store-only product; category and quantity classification inherit from the selected product.
- Users can register a new product during purchase by entering its name, category and classification (General, Fashion, Pack/Bundle or Measured).
- Quantity and cost fields are generated from the product classification. Fashion quantities remain Full/Half/Quarter; Pack/Bundle quantities remain separately recorded with product conversion sizes; Measured Yard and Bundle remain independent.
- Added a destination selector for Inventory or Store. The selected stock location is updated directly.
- New products are created with frozen zero original opening stock; the received quantity is posted as a purchase movement, never as opening stock.
- Purchase record, stock movement and central business transaction are written atomically under one transaction ID.
- Purchase History now records the receiving destination. Store and Inventory movement labels recognize the new direct purchase movement types.
- The separate Inventory Receive Additional Stock workflow remains unchanged and is not used as a second purchase workflow.
- This is a static code-validated build; it has not been live-tested against Firestore.

## V2.3 — Accounting Costing Foundation (Light Testing)

### Pages / modules changed
- `purchases.html`
- `sales.html`
- `promo.html`
- `accounting.html`
- `accounting-core.js`

### Changes
1. Added a shared perpetual weighted-average cost calculator. It refuses to treat missing historical unit cost as zero when existing positive stock is present.
2. Unified direct purchases now update weighted-average cost independently for General, Fashion, Pack/Bundle and Measured quantity pools at the selected receiving location.
3. Pack/Bundle purchase cost is normalized into the unit-equivalent pool for stock valuation while retaining separate pack and bundle cost averages for those pools.
4. Product records now retain cost method, valuation status, last purchase transaction ID, cost update timestamp and latest purchase cost pools.
5. Normal sales, wholesale sales and Company Use calculate cost from the exact stock quantity deltas read in the Firestore transaction. Wholesale COGS is split between Store and Inventory according to the actual source documents.
6. Promotional sales calculate COGS using the applicable inventory cost pool.
7. Central journals post COGS against the relevant Inventory or Store asset account when all sold stock pools have reliable weighted-average costs. Company Use posts internal-use expense at cost and no sales revenue.
8. The Accounting Ledger now displays COGS and cost-valuation status.

### Important valuation safeguards
- If any sold quantity pool has missing or zero historical cost, the system does not post a partial or fabricated COGS amount. It flags the transaction `needs_valuation` while retaining the sales revenue journal where applicable.
- Existing stock cost fields are not backfilled or guessed.
- Existing historical transactions are not rewritten.
- The new weighted-average method applies to new direct purchases and subsequent supported sales in this Light Testing candidate.

### Not yet completed in this phase
- Cost carry-forward through Store-to-Inventory transfers and purchase-request approvals.
- COGS reversal using original sale cost snapshots on returns, exchanges and replacements.
- Split-tender cash / transfer / POS settlement journals.
- Mixed refund / store-credit settlement journals.
- Full Finance report migration to the central ledger.
- Final deployed Firestore rules audit.
- Live Firestore transaction verification.

This is a costing foundation build for Light Testing, not production approval or final accounting sign-off.

## V2.4 — Initial stock pools, split-stock history, and Store transfer integrity

This Light Testing update builds on V2.3 and changes only `inventory.html`, `store.html`, and `approvals.html`.

### Inventory initial stock
- Fashion initial stock is displayed as separate Unit, Half, and Quarter values in the main Inventory table and initial-stock detail.
- Pack/Bundle items now capture separate initial Pack and Bundle counts alongside the individual-equivalent stock quantity.
- Admin initial correction supports the Fashion pools and the separate Pack/Bundle counters, with the existing reason-required audit trail and atomic stock update.

### Fashion sales history
- Item History now displays separate Unit, Half, and Quarter summaries (initial, added, returns, adjustments, sold, remaining).
- Movement details now show Unit, Half, and Quarter changes and before/after balances independently.
- Sales/return size classification now prefers the canonical `size` field over the display-only `sizeLabel`, avoiding a stale label overriding the actual sold size.

### Store-to-Inventory transfer
- Store incoming confirmation now validates and deducts the exact Unit, Half, Quarter, Pack, Bundle, Yard, and Measurement Bundle pools rather than deducting the entire transfer from Unit only.
- Store and destination movement records retain split-pool quantities and before/after balances.
- Where source Store cost is available, transfer carries the cost basis into Inventory using perpetual weighted-average costing. Where the source cost or destination historical cost is not reliable, the destination is marked `needs_valuation`; no cost is invented.
- The Approvals transfer route applies the same split-pool deduction and weighted-average cost carry-forward safeguards.

### Scope and validation limits
- This is a Light Testing build only. It has not been deployed to production and has not been tested against live Firestore data in this build process.
- The duplicate Unit movement reported in the previous test still requires a fresh controlled sale reproduction to establish whether duplicate cart lines are being submitted or whether the issue is in stock update construction. This update improves pool-specific visibility and size classification but does not claim that the duplicate deduction is conclusively fixed.
- Existing historical records are not rewritten. Do not use initial correction to disguise a sale discrepancy; use the transaction evidence and a separately audited stock correction only after the cause is established.

## V2.5 — Store transfer allocation and split-payment display regression

- `store.html`: General Store transfers now explicitly map the selected transfer quantity to the `unit` allocation pool. Allocation validation checks positive quantities, available Store balance, and exact allocation totals; zero or over-balance transfers are rejected before queueing.
- `sales.html`: Split-payment setup now locates both tender inputs by their actual row order and reuses the existing Total Paid display. The previous `:last-child` selector skipped the second tender input because summary elements follow the rows, causing the second amount to be read as zero.
- `inventory.html`: Unit Sales History again recognises legacy/current numeric unit-size values (`1`, `1.0`) as Unit sales.
- Test status: static syntax/integrity checks only. Live Firestore behaviour still requires user testing in Light Testing mode.


## V2.6 — Fashion Store base-unit transfer and transfer valuation

This Light Testing correction addresses the Store → Incoming → Approval workflow for Fashion stock split into Unit / Half / Quarter.

- Store source stock is held as base units. Fashion destination allocations are converted back to base-unit equivalents for source validation and deduction: `Unit + (Half × 0.5) + (Quarter × 0.25)`.
- Example: 10 Unit + 10 Half + 20 Quarter consumes exactly 20 base units from a Store balance of 100, leaving 80 in Store.
- Approval no longer incorrectly compares destination Half and Quarter quantities against Store Half and Quarter pools when the source is a single Unit pool.
- Store movement history records the single source deduction (−20 Unit-equivalent) while Inventory movement history records the destination Unit / Half / Quarter additions separately.
- Store unit cost is carried to destination pools using the base-unit equivalence: Unit cost × 1, Half cost × 0.5, Quarter cost × 0.25. The transfer's total carrying value is base-unit quantity × Store unit cost.
- A valued transfer now writes its carrying value to the central ledger and posts a balanced internal asset reclassification: Dr Inventory — Inventory Location / Cr Inventory — Store Location. It does not create revenue or a purchase expense.
- If source cost is missing, quantities may still transfer, but monetary valuation remains explicitly pending; no cost is fabricated.
- Both the Store Incoming confirmation route and the Approvals route use the same base-unit source logic. New requests carry `sourceStockBasis` and `sourceBaseQuantity` metadata.

Validation in this build: static JavaScript syntax checks, ZIP integrity, base-unit conversion checks, scaled half/quarter cost checks, and balanced transfer-journal test. Live Firestore approval has not yet been run.
