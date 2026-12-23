# Pack & Unit V3.0 — User Test Checklist

Use Light Testing only.

1. Create a new Pack & Unit item with 12 units per pack, 10 initial complete packs, and 11 initial loose units.
2. Confirm Initial Stock shows Packs 10, Loose Units 11, Equivalent Units 131.
3. Confirm Inventory shows 10 under Complete Packs and 11 under Loose Units.
4. Sell 5 complete packs. Confirm 5 packs remain and loose units remain 11.
5. Sell 8 individual units. Confirm 5 packs and 3 loose units remain; equivalent stock is 63.
6. Test a separate sequence that requires opening a pack: sell 8, then 2, then 8 loose units from a fresh 10-pack/11-loose item. Confirm 9 packs and 5 loose units remain.
7. Open Item History. Confirm pack and loose before/after values are shown and a pack opening is recorded separately from a pack sale.
8. Test receiving additional complete packs and loose units; confirm both pools update independently.
9. Test a complete-pack return and a loose-unit return; confirm each returns to the correct pool.
10. Test Store-to-Inventory transfer using the agreed 5-pack to 2-pack + one opened pack allocation.

Do not reuse a historical test item if its previous stock has already been altered by inconsistent V2.7–V2.9 tests. Use a fresh item for the clean end-to-end test. The existing legacy item can be inspected using the reconstructed history and, if necessary, its audited Edit Initial flow.
