# OMO Creations Pack & Unit V3.0 — Light Testing

## Scope
This update is limited to Pack & Unit inventory classification, sales stock calculations, and return/replacement stock calculations. Existing Fashion (Unit/Half/Quarter) and Measured (Yard/Bundle) flows were not intentionally changed. The existing Store/Approvals transfer implementation from the V2.8/V2.9 base is retained.

## Changes
- Inventory opening display now presents Complete Packs, Loose Units, and Total Equivalent Units separately.
- Inventory tables now have separate Complete Packs/Bundles and Loose Units availability columns. Pack & Unit rows show physical pack count and loose-unit count; the equivalent-unit column remains the control total.
- Legacy Pack & Unit opening counts can be reconstructed for display from the current pack balance and recorded pack sales/pack-opening movements when old opening movements omitted the pack fields.
- Item History reconstructs Pack/Unit before-and-after balances for older movements, including packs opened to fulfil loose-unit sales.
- Additional stock receipts now update both the complete-pack and loose-unit pools and write explicit movement fields.
- Manual stock correction now accepts Complete Packs and Loose Units separately and recalculates the equivalent-unit total.
- Edit Initial now uses Complete Packs and Loose Units, not a Bundle field. It can persist missing legacy opening metadata through the existing audited initial-correction flow.
- Sales now derives loose stock from `unitQty - (packQty × packSize)` when loading Pack & Unit items, avoiding stale legacy `looseUnitQty` values being treated as authoritative.
- Pack sales and loose-unit sales now write explicit pack/loose movement deltas and before/after balances. Opening a pack for loose sales is recorded separately from selling a pack.
- Returns/replacements use the same derived loose-unit balance when restoring or issuing Pack & Unit stock.

## Test scenarios checked
- Opening: 10 packs × 12 + 11 loose units = 131 equivalent units.
- Sell 5 packs, then 8 loose units: 5 packs + 3 loose units = 63 equivalent units.
- Sell 8, then 2, then 8 loose units from 10 packs + 11 loose units: one pack is opened; resulting stock is 9 packs + 5 loose units = 113 equivalent units.

## Validation limits
- JavaScript syntax checks passed for the edited Inventory, Sales, and Returns pages and `accounting-core.js`.
- Pack/Unit arithmetic scenarios passed.
- ZIP integrity check passed.
- No Firebase/Firestore live test was performed. Install only in the Light Testing environment. Production was not changed or deployed.
