/* OMO Creations shared accounting primitives (schema v3).
 * Builders are pure: callers must write source documents, stock movements and
 * business_transactions atomically in one Firestore transaction/batch.
 */
export function createAccountingTransactionId(prefix = 'TXN') {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const random = (globalThis.crypto && crypto.randomUUID)
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()
    : Math.random().toString(36).slice(2, 14).toUpperCase();
  return `${String(prefix || 'TXN').toUpperCase()}-${stamp}-${random}`;
}

const money = value => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;
};
const positive = value => Math.max(0, money(value));

export function calculateWeightedAverageCost(existingQty, existingUnitCost, incomingQty, incomingUnitCost) {
  const oldQty = Math.max(0, Number(existingQty) || 0);
  const newQty = Math.max(0, Number(incomingQty) || 0);
  const oldCost = Number(existingUnitCost);
  const newCost = Number(incomingUnitCost);
  if (!newQty) return Number.isFinite(oldCost) && oldCost > 0 ? Math.round(oldCost * 10000) / 10000 : null;
  if (!Number.isFinite(newCost) || newCost <= 0) return null;
  if (!oldQty) return Math.round(newCost * 10000) / 10000;
  if (!Number.isFinite(oldCost) || oldCost <= 0) return null;
  return Math.round((((oldQty * oldCost) + (newQty * newCost)) / (oldQty + newQty)) * 10000) / 10000;
}

function normalizeCostByLocation(input) {
  const value = input && typeof input === 'object' ? input : {};
  return { inventory: positive(value.inventory), store: positive(value.store) };
}
function journalLine(accountCode, accountName, debit = 0, credit = 0, memo = '') {
  return { accountCode, accountName, debit: positive(debit), credit: positive(credit), memo };
}
function tenderLines(amount, paymentMethod, settlementBreakdown, direction = 'debit') {
  const total = positive(amount);
  const rows = Array.isArray(settlementBreakdown)
    ? settlementBreakdown
    : settlementBreakdown && typeof settlementBreakdown === 'object'
      ? Object.entries(settlementBreakdown).map(([method, value]) => ({ method, amount: value }))
      : [];
  const normalized = rows.map(row => ({ method: String(row.method || row.paymentMethod || '').toLowerCase(), amount: positive(row.amount) })).filter(row => row.amount > 0);
  const sum = money(normalized.reduce((s, row) => s + row.amount, 0));
  const methods = { cash: ['1000', 'Cash on Hand'], transfer: ['1010', 'Bank'], bank: ['1010', 'Bank'], pos: ['1020', 'POS Clearing'], store_credit: ['2200', 'Customer Store Credit Liability'] };
  if (!normalized.length || Math.abs(sum - total) >= 0.005) {
    const method = String(paymentMethod || 'cash').toLowerCase();
    const [code, name] = methods[method] || methods.cash;
    return [journalLine(code, name, direction === 'debit' ? total : 0, direction === 'credit' ? total : 0, direction === 'debit' ? 'Settlement received' : 'Refund settlement')];
  }
  return normalized.map(row => {
    const [code, name] = methods[row.method] || methods.cash;
    return journalLine(code, name, direction === 'debit' ? row.amount : 0, direction === 'credit' ? row.amount : 0, direction === 'debit' ? 'Settlement received' : 'Refund settlement');
  });
}

function buildJournal({ transactionType, amount, revenueAmount, costAmount, costByLocation, costValuationComplete, locations, paymentMethod, settlementType, settlementBreakdown, refundBreakdown, supplierSettlement, source }) {
  const type = String(transactionType || '').toLowerCase();
  const value = positive(amount) || positive(revenueAmount);
  const cost = positive(costAmount);
  const locs = Array.isArray(locations) ? locations : [];
  const firstLocation = String(locs[0] || '').toLowerCase();
  const costs = normalizeCostByLocation(costByLocation);
  if (!costs.inventory && !costs.store && cost > 0) costs[firstLocation === 'store' ? 'store' : 'inventory'] = cost;
  const costComplete = costValuationComplete === true && cost > 0;
  const stockCredits = [];
  if (costs.inventory > 0) stockCredits.push(journalLine('1200', 'Inventory — Inventory Location', 0, costs.inventory, 'Stock issued at weighted-average cost'));
  if (costs.store > 0) stockCredits.push(journalLine('1210', 'Inventory — Store Location', 0, costs.store, 'Stock issued at weighted-average cost'));
  let lines = [];
  let status = 'not_applicable';
  let warning = '';

  if (['normal_sale', 'wholesale_sale', 'promo_sale'].includes(type) && value > 0) {
    lines = [...tenderLines(value, paymentMethod, settlementBreakdown), journalLine('4000', type === 'wholesale_sale' ? 'Wholesale Sales Revenue' : type === 'promo_sale' ? 'Promotional Sales Revenue' : 'Sales Revenue', 0, value, 'Sales income')];
    if (costComplete && stockCredits.length && Math.abs(money(costs.inventory + costs.store) - cost) < 0.005) {
      lines.push(journalLine('5000', 'Cost of Goods Sold', cost, 0, 'Cost of stock issued using perpetual weighted-average costing'), ...stockCredits);
      status = 'balanced';
    } else {
      status = 'balanced_with_pending_valuation';
      warning = 'Revenue is recorded. COGS remains pending because a complete, reliable cost valuation was not supplied.';
    }
  } else if (type === 'company_use') {
    if (costComplete && stockCredits.length && Math.abs(money(costs.inventory + costs.store) - cost) < 0.005) {
      lines = [journalLine('5100', 'Company Use Expense', cost, 0, 'Internal use of stock at cost'), ...stockCredits];
      status = 'balanced';
    } else {
      status = 'needs_valuation';
      warning = 'Company Use is not revenue. Its inventory cost is pending reliable valuation.';
    }
  } else if (type === 'return' && value > 0) {
    const isStoreCredit = settlementType === 'store_credit';
    const refundLines = isStoreCredit
      ? [journalLine('2200', 'Customer Store Credit Liability', 0, value, 'Customer store credit issued')]
      : tenderLines(value, paymentMethod, refundBreakdown || settlementBreakdown, 'credit');
    lines = [journalLine('4050', 'Sales Returns and Refunds', value, 0, 'Sales reversal'), ...refundLines];
    if (costComplete && stockCredits.length && Math.abs(money(costs.inventory + costs.store) - cost) < 0.005) {
      lines.push(...stockCredits.map(row => journalLine(row.accountCode, row.accountName, row.credit, 0, 'Returned stock restored at original sale cost')));
      lines.push(journalLine('5000', 'Cost of Goods Sold', 0, cost, 'Reverse original COGS using sale-time cost snapshot'));
      status = 'balanced';
    } else {
      status = 'balanced_with_pending_valuation';
      warning = 'Refund/revenue reversal is recorded. Inventory and COGS reversal is pending a reliable original-sale cost snapshot.';
    }
  } else if (['store_purchase', 'purchase_receipt', 'additional_stock_received'].includes(type) && value > 0) {
    if (type === 'additional_stock_received' && firstLocation === 'store') {
      lines = [journalLine('1200', 'Inventory — Inventory Location', value, 0, 'Stock transferred into Inventory'), journalLine('1210', 'Inventory — Store Location', 0, value, 'Stock transferred out of Store')];
    } else {
      const inventoryCode = firstLocation === 'store' || type === 'store_purchase' ? '1210' : '1200';
      const inventoryName = inventoryCode === '1210' ? 'Inventory — Store Location' : 'Inventory — Inventory Location';
      const paid = positive(supplierSettlement?.amountPaid);
      const payable = positive(supplierSettlement?.balanceDue);
      const known = supplierSettlement && (supplierSettlement.status || supplierSettlement.amountPaid !== undefined || supplierSettlement.balanceDue !== undefined);
      const paidAmount = known ? Math.min(value, paid) : 0;
      const dueAmount = known ? Math.min(value - paidAmount, payable || value - paidAmount) : value;
      lines = [journalLine(inventoryCode, inventoryName, value, 0, 'Goods received at acquisition cost')];
      if (paidAmount > 0) lines.push(...tenderLines(paidAmount, supplierSettlement.paymentMethod, supplierSettlement.breakdown, 'credit'));
      if (dueAmount > 0) lines.push(journalLine('2000', 'Supplier Payable', 0, dueAmount, known ? 'Unpaid supplier balance' : 'Settlement status not supplied; conservatively recorded as payable'));
      if (known && paidAmount + dueAmount < value) lines.push(journalLine('2000', 'Supplier Payable', 0, value - paidAmount - dueAmount, 'Unallocated purchase balance'));
    }
    status = 'balanced';
  } else if (type === 'store_transfer' && value > 0) {
    lines = [journalLine('1200', 'Inventory — Inventory Location', value, 0, 'Transfer received'), journalLine('1210', 'Inventory — Store Location', 0, value, 'Transfer issued')];
    status = 'balanced';
  } else if (['stock_correction', 'store_stock_correction', 'opening_stock', 'store_opening_stock', 'opening_stock_correction'].includes(type)) {
    status = 'needs_valuation';
    warning = 'Quantity movement is recorded; monetary valuation requires a reliable cost basis.';
  }

  const debitTotal = money(lines.reduce((sum, row) => sum + row.debit, 0));
  const creditTotal = money(lines.reduce((sum, row) => sum + row.credit, 0));
  const balanced = lines.length > 0 && Math.abs(debitTotal - creditTotal) < 0.005;
  if (lines.length && !balanced) { status = 'unbalanced'; warning = 'Journal debit and credit totals do not agree; review before posting.'; }
  return { journalLines: lines, journalStatus: status, journalBalanced: balanced, journalDebitTotal: debitTotal, journalCreditTotal: creditTotal, journalWarning: warning, journalSource: source || '' };
}

export function accountingTransactionDocument({
  transactionId, transactionType, status = 'completed', sourcePage, sourceCollection,
  sourceDocumentId, reference, amount = 0, revenueAmount = 0, expenseAmount = 0,
  items = [], performedBy = '', performedByName = '', note = '', locations = [],
  originalTransactionId = null, parentTransactionId = null, paymentMethod = '',
  settlementType = '', settlementBreakdown = null, refundBreakdown = null,
  supplierSettlement = null, source = '', costAmount = 0, costByLocation = null,
  costValuationComplete = false, sourceSnapshot = null, serverTimestamp
}) {
  const type = String(transactionType || '').toLowerCase();
  const journal = buildJournal({ transactionType: type, amount, revenueAmount, costAmount, costByLocation, costValuationComplete, locations, paymentMethod, settlementType, settlementBreakdown, refundBreakdown, supplierSettlement, source });
  const costRelevant = ['normal_sale','wholesale_sale','promo_sale','company_use','store_transfer','return'].includes(type);
  const costStatus = !costRelevant ? 'not_applicable' : costValuationComplete && positive(costAmount) > 0 ? 'valued' : 'needs_valuation';
  return {
    transactionId, transactionType: type, status, schemaVersion: 3,
    sourcePage: sourcePage || '', sourceCollection: sourceCollection || '', sourceDocumentId: sourceDocumentId || '',
    reference: reference || '', amount: positive(amount), revenueAmount: money(revenueAmount), expenseAmount: positive(expenseAmount),
    costAmount: positive(costAmount), costByLocation: normalizeCostByLocation(costByLocation),
    costMethod: costRelevant ? 'perpetual_weighted_average' : '', costValuationStatus: costStatus,
    items: Array.isArray(items) ? items : [], locations: Array.isArray(locations) ? locations : [],
    performedBy: performedBy || '', performedByName: performedByName || '', note: note || '',
    originalTransactionId: originalTransactionId || null, parentTransactionId: parentTransactionId || null,
    paymentMethod: paymentMethod || '', settlementType: settlementType || '',
    settlementBreakdown: settlementBreakdown || null, refundBreakdown: refundBreakdown || null,
    supplierSettlement: supplierSettlement || null, sourceSnapshot: sourceSnapshot || null,
    createdAt: serverTimestamp ? serverTimestamp() : new Date(), ...journal
  };
}

export function linkAccountingMovement(movement, transactionId, transactionType, sourceLocation, destinationLocation) {
  return Object.assign({}, movement, {
    transactionId, transactionType,
    sourceLocation: sourceLocation || movement.sourceLocation || '',
    destinationLocation: destinationLocation || movement.destinationLocation || '',
    accountingSchemaVersion: 3
  });
}
