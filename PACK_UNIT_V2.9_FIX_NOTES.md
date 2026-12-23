# OMO Creations Pack/Unit V2.9 Fix Notes — Light Testing

## Targeted corrections
- Sales validation now compares a Pack sale quantity against the number of complete packs, rather than comparing pack-equivalent individual units against the complete-pack count.
- Pack sales continue to deduct the sold complete packs and their individual-equivalent stock, while preserving the separate loose-unit balance.
- Individual-unit sales continue to use individual-equivalent stock and the existing pack-opening logic.
- New Pack/Unit item opening movements now record complete packs, loose units, pack size, and their before/after balances in the stock movement and accounting opening snapshot.
- Pack/Unit item history now displays Complete Packs, Loose Units, and Total Equivalent Units, and includes those pools in movement details.

## Scope
Only `sales.html` and `inventory.html` were changed from V2.8. No intentional changes were made to Fashion, Measured, or other existing workflows.

## Validation limits
Static JavaScript syntax checks and ZIP integrity checks are performed for this package. No live Firestore test is performed. Test only with the Light Testing Firebase project. Production was not accessed or deployed.
