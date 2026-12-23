OMO Creations — Stage 2.4

This build continues from Stage 2.3. It extends the independent Measurement Yard / Bundle stock model through Store and Approvals while preserving the existing General, Fashion, and Pack/Bundle workflows.

Stage 2.4 changes:
- Store items of type Measurement now maintain independent `yardQty` and `bundleQty` balances.
- Store item creation and editing accept separate Yard and Bundle quantities and separate cost values.
- Store stock tables, value calculations, status checks, and CSV exports account for both pools independently.
- Store-to-Inventory transfer forms accept separate Yard and Bundle transfer quantities. Measurement transfers do not use a bundle-size conversion or a shared total-unit validation.
- Confirming a Measurement transfer increments the corresponding Inventory pools and deducts the matching Store pools in the same Firestore batch.
- Incoming Inventory confirmation accepts independent Yard and Bundle quantities, and writes pool-specific movement data.
- Approvals handles Measurement transfers by independently updating Inventory Yard / Bundle balances and deducting the matching Store balances.
- Approvals movement records retain separate Yard and Bundle deltas.
- Measurement bundle-size conversion is not used in Store or Approvals. Pack/Bundle conversion remains limited to the Pack/Bundle product type.

Previously implemented in Stage 2.3:
- Inventory displays Measurement stock as independent Yard and Bundle pools.
- Initial quantities, manual corrections, movement breakdowns, and reports support both pools independently.
- Stock corrections and their movement-ledger records are committed atomically.
- Sales and Returns maintain independent Measurement Yard and Bundle deductions/restocks.

Environment and safety:
- Localhost Light Testing uses Firebase project `livetesting-e8938`.
- Production Firebase configuration is preserved.
- This build has not been deployed to production. Test only after confirming the LIGHT TESTING MODE banner.

Validation performed:
- Node syntax checks passed for all 36 HTML pages and all 36 non-empty inline JavaScript blocks.
- Static checks passed for independent Store and Approvals Yard / Bundle writes, deductions, and movement deltas.

Important limitation:
- Syntax and static checks do not replace interactive Firebase workflow testing. Complete the Store → Incoming → Approvals and Inventory flows in Light Testing before any production deployment.

Stage 2.5 changes:
- Sales loads the Stage 2.4 Store schema, including independent Measurement Yard / Bundle balances and their cost fields.
- Regular sales continue to offer Yard and Bundle as separate sale sizes, using their matching inventory balances and prices.
- The wholesale workflow is explicitly piece-based. Measurement products are excluded from Store and Inventory wholesale selection because a generic "piece" quantity cannot safely represent independent Yard / Bundle pools.
- Defensive checks reject Measurement items in wholesale processing, including stale drafts, so legacy `unitQty` values cannot be accidentally deducted as wholesale pieces.
- General, Fashion, and Pack/Bundle wholesale workflows remain on their existing piece-based path.

Stage 2.5 validation:
- Node syntax checks passed for all 36 HTML pages and all 36 non-empty inline JavaScript blocks.
- Static checks passed for Store Yard / Bundle data loading, regular Yard / Bundle sales deductions, and Measurement exclusion/guards in wholesale processing.
- Interactive Firebase transaction testing is still required in Light Testing; this build has not been deployed to production.

Stage 3.7 — Atomic Inventory and Ledger Integrity:
- Inventory item creation writes the stock document and its initial movement in one Firestore batch.
- Initial corrections and manual corrections in the active Inventory workflow use Firestore transactions so stock and ledger updates commit together.
- Each new inventory create/correction operation carries a shared `operationId` in the movement record and `lastInventoryOperationId` on the stock document.
- CSV imports now write each stock record and its initial ledger movement atomically.
- The alternate/legacy inventory entry point uses atomic batches for create, initial correction, and CSV import rather than separate stock and movement writes.
- Live monitoring prefers exact operation-ID correlation. When Firestore combines rapid changes into one stock snapshot, it aggregates compatible movements for the same item and operation class before comparing quantity deltas.
- Opening balance dimensions are kept distinct from on-hand quantities. Initial creation and initial correction movements can be correlated together when a single snapshot contains both operations.
- Genuine quantity mismatches remain reviewable; the monitor does not alter stock or ledger records.

Stage 3.7 validation:
- Node syntax checks passed for all 36 HTML pages and all 36 non-empty inline JavaScript blocks.
- Correlation regression checks passed for combined initial creation + correction, opening-only legacy correction, sale deduction, manual correction, independent Yard/Bundle quantities, and a deliberately incorrect ledger delta.
- ZIP integrity verified after packaging.
- No production deployment, commit, push, or production database operation was performed.

Important: These checks validate source syntax and correlation arithmetic. A live Light Testing Firebase run is still required to verify Firestore listener ordering, security rules, and end-to-end behaviour on the user's device.

---

# OMO Creations — Integrated Accounting Build (Light Testing)

This build combines the five agreed accounting workstreams into one integrated test version. It uses the latest Stage 3.7 working tree as its base so the existing Light Testing selector, atomic inventory operations, sale persistence safeguards, and prior Measurement / Store work are retained.

## What is included in this build

### 1. Shared transaction identity
- Added `accounting-core.js` with shared transaction-ID and transaction-record helpers.
- New accounting records are written to `business_transactions`.
- New linked stock movements carry `transactionId`, `transactionType`, `sourceLocation`, `destinationLocation`, and schema version metadata.
- The Sales page uses its existing deterministic sale ID as its transaction ID and writes the sale, stock changes, movements, and central transaction record in the same Firestore transaction.

### 2. Inventory and Store
- Added an **Add Stock** action to Inventory. It records additional receipts without overwriting the original opening quantity.
- Added stock receipts for General, Fashion, Pack/Bundle, and independent Measurement Yard / Bundle pools.
- New Inventory items record an immutable `originalOpeningStock` snapshot.
- Opening-stock corrections preserve the original opening snapshot and separately track the cumulative `openingCorrectionDelta`.
- Manual stock corrections write their stock change, movement, and central transaction record atomically.
- Store opening stock and Store quantity corrections now create stock movements and central transaction records.
- Store-to-Inventory incoming confirmation now links both location movements to one transaction ID. Pack/Bundle transfers convert packs to individual pieces for the authoritative Inventory unit balance.

### 3. Sales
- Normal Sales, Sell to Company, and Wholesale have distinct transaction types in the central accounting record.
- Sell to Company is classified as `company_use`, deducts Inventory, and records zero revenue.
- Wholesale movements identify whether the supplied quantity came from Store or Inventory. Inventory-supplied quantities are recorded as sold to the customer immediately; there is no outstanding O Sales stock debt.
- Promo sales create a linked central transaction and deterministic movement IDs.

### 4. Returns and Finance
- Returns create a central transaction linked to the original sale identity and their stock movements.
- Company-use returns restore stock without creating a cash refund.
- Finance now excludes Company Use from recognized revenue and payment-method totals while retaining its value as a separate internal-use figure.
- The main admin dashboard also excludes Company Use from money-in revenue.

### 5. Accounting Ledger
- Added `accounting.html`, an administrator-only, read-only view of central business transactions and linked stock movements.
- Added an Accounting Ledger navigation link to the admin dashboard and Sales navigation.

## Important accounting treatment

- **Normal Sale:** Inventory → Customer; revenue is recognized.
- **Sell to Company:** Inventory → Company Use; stock decreases; revenue and cash received are zero.
- **Wholesale / O Sales:** Store supplies first; Inventory supplies only the shortage; all supplied units are sold immediately to the customer at the Wholesale price.
- **Promo:** Inventory → Customer at the promo price.
- **Purchase into Store:** Supplier → Store; purchase expense is recorded in the Store purchase record and central transaction.
- **Purchase into Inventory:** Purchase request → Incoming Inventory → Inventory receipt. The receipt is linked to its purchase request.
- **Store transfer:** Store decreases and Inventory increases by the same stock quantity; it is not revenue or a new purchase.
- **Opening Stock:** Preserved as the original starting quantity.
- **Additional Stock:** Recorded separately using Add Stock / purchase receipt.
- **Returns:** Must reference the original sale and restore the appropriate stock pool.

## Light Testing environment

The participating pages retain the existing environment selection:
- Localhost defaults to `livetesting-e8938` and displays the LIGHT TESTING MODE banner.
- The production configuration remains `fashion-46e5d` and is selected on the production hostname unless the environment was explicitly set to `light-test` in that browser's local storage.
- Test admin UID: `OO83xFQWraW4JOypYyRfmsevEIT2`.

Run locally from the project folder:

```bash
python -m http.server 8000
```

Then open `http://127.0.0.1:8000/auth.html`. Confirm the LIGHT TESTING MODE banner before signing in. If it does not appear because this browser previously selected Production, open the browser console and run `localStorage.setItem('omo_environment','light-test'); location.reload();` then confirm the banner. Do not use the production hostname for this test build.

## Firestore rules requirement

The new `business_transactions` collection needs a matching rule in the Light Testing project's existing Firestore rules. Merge the rule in `FIRESTORE_RULES_ADDON.txt` into the existing rules; do not replace the whole ruleset. The existing `stock_items`, `store_items`, `stock_movements`, sales, returns, and purchase collection permissions must also continue to allow the same active users who already perform those operations.

## Integrated Light Testing checklist

1. Create a product with opening stock; verify original opening stock and its linked transaction.
2. Add additional stock; verify original opening stock does not change and available stock increases.
3. Correct opening stock with an authorized admin; verify the original opening snapshot remains visible and the correction is separately recorded.
4. Purchase directly into Store; verify Store quantity, purchase record, stock movement, and transaction ID.
5. Purchase through the request workflow and receive it into Inventory; verify the purchase request, incoming record, receipt movement, and transaction linkage.
6. Transfer Store stock into an existing Inventory product; verify Store decreases and Inventory increases by the same amount.
7. Repeat the transfer test for Pack/Bundle and Measurement Yard / Bundle.
8. Process Normal Sales; verify Inventory deduction and sales revenue.
9. Process Sell to Company; verify Inventory deduction, Company Use classification, and zero revenue / no payment collection.
10. Process Wholesale with enough Store stock; verify Store deduction only.
11. Process Wholesale with a Store shortage; verify Store and Inventory both deduct the correct quantities, one Wholesale sale is created, and no outstanding borrowed stock remains.
12. Process Promo; verify Inventory deduction and promo revenue.
13. Process returns, partial returns, exchanges and company-use returns; verify original sale linkage, correct stock restoration, and correct refund treatment.
14. Compare Inventory, Store, Sales, Promo, Returns, Finance, Admin Dashboard, and Accounting Ledger after each transaction.
15. Refresh each affected page and verify that quantities and transaction IDs remain consistent.
16. Repeat-submit a test sale and promo sale where safe; verify that retries do not create duplicate deductions.

## Validation status and limitations

- JavaScript module syntax checks were run on all changed pages and the new accounting module.
- Static inspection confirms the new central transaction records are included in the participating atomic write paths described above.
- ZIP integrity is checked after packaging.
- **Live Firebase end-to-end testing has not been performed from this build environment.** Firestore security rules, Auth, listener timing, and the full workflows must still be exercised in Light Testing on your device.
- New records use `business_transactions`; existing historical records are not automatically backfilled or rewritten. Existing collections remain in place and historical reporting continues to use them.
- Do not deploy this build to production until the complete checklist passes in Light Testing and the historical-data migration / reconciliation plan is agreed.

## Accounting integration candidate — schema v2

See `ACCOUNTING_INTEGRATION_STATUS.md` for the exact scope and remaining accounting limitations, and `ACCOUNTING_TEST_PLAN.md` for the Light Testing verification sequence. This candidate is not approved for production deployment. In particular, item-level Inventory cost layers, COGS, Company Use valuation, complete mixed-payment settlement accounting, and full Finance-to-ledger consolidation remain outstanding.


## V2.7 Pack/Unit update (Light Testing)

This update changes the Pack/Bundle product path toward the confirmed Pack + Unit model: product setup records complete packs and loose units separately; the configured units-per-pack is used for the individual-equivalent stock total; Pack sales consume complete packs; individual-unit sales use loose units first and open complete packs only when needed; purchase receiving rejects loose-unit receipts into Store and rejects Bundle quantities for Pack/Unit products. Fashion and Measured models are not intentionally changed.

**Testing limitation:** This is a code package for Light Testing only. No live Firestore transaction or end-to-end browser test has been performed. Store-to-Inventory Pack/Unit transfer allocation and Pack/Unit return workflows remain to be verified and completed in a subsequent iteration. Existing records without `looseUnitQty` use a compatibility fallback derived from `unitQty - packQty * packSize`; review legacy stock before testing sales. Do not deploy to production.


### V2.8 Pack/Unit transfer and return update
See `V2.7_PACK_UNIT_CHANGELOG.md` for the V2.8 additions, validation performed, and the explicit O Sales/Wholesale scope limitation.
