/**
 * SpreadsheetOS — Data Transformer
 * Converts raw CSV rows into structured, typed records
 */

import { detectSchema, parseMoney } from './columnDetector.js';

// ── Core Transform ────────────────────────────────────────────────────────

export function transformData(headers, rows) {
  const schema = detectSchema(headers, rows);

  const records = rows
    .filter(row => row.some(cell => cell !== null && cell !== undefined && cell !== ''))
    .map((row, i) => {
      const record = { _id: `row_${i}`, _index: i };
      headers.forEach((header, j) => {
        record[header] = row[j] ?? '';
      });
      return record;
    });

  return { schema, records };
}

// ── Kanban Transform ──────────────────────────────────────────────────────

export function toKanbanData(records, schema) {
  const statusCol = schema.find(c => c.type === 'status');
  const nameCol = schema.find(c => c.type === 'name') || schema.find(c => c.type === 'text') || schema[0];
  const moneyCol = schema.find(c => c.type === 'money');
  const dateCol = schema.find(c => c.type === 'date');
  const emailCol = schema.find(c => c.type === 'email');
  const companyCol = schema.find(c => c.type === 'company');

  if (!statusCol) return null;

  // Get unique statuses in natural order
  const STATUS_ORDER = [
    'new', 'todo', 'open',
    'contacted', 'qualified', 'in progress', 'review',
    'negotiation', 'pending',
    'won', 'done', 'completed', 'closed',
    'lost', 'cancelled', 'blocked',
  ];

  const allStatuses = [...new Set(records.map(r => String(r[statusCol.header] || '').trim()).filter(Boolean))];
  const columns = allStatuses.sort((a, b) => {
    const ai = STATUS_ORDER.indexOf(a.toLowerCase());
    const bi = STATUS_ORDER.indexOf(b.toLowerCase());
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  const board = columns.map(status => ({
    id: status,
    title: status,
    cards: records
      .filter(r => String(r[statusCol.header] || '').trim() === status)
      .map(r => ({
        id: r._id,
        title: nameCol ? String(r[nameCol.header] || 'Untitled') : 'Card',
        amount: moneyCol ? parseMoney(r[moneyCol.header]) : null,
        amountFormatted: moneyCol ? r[moneyCol.header] : null,
        date: dateCol ? r[dateCol.header] : null,
        email: emailCol ? r[emailCol.header] : null,
        company: companyCol ? r[companyCol.header] : null,
        status,
        record: r,
      })),
  }));

  return { board, statusCol, nameCol, moneyCol };
}

// ── CRM Transform ─────────────────────────────────────────────────────────

export function toCRMData(records, schema) {
  const nameCol   = schema.find(c => c.type === 'name') || schema[0];
  const emailCol  = schema.find(c => c.type === 'email');
  const companyCol= schema.find(c => c.type === 'company');
  const phoneCol  = schema.find(c => c.type === 'phone');
  const statusCol = schema.find(c => c.type === 'status');
  const moneyCol  = schema.find(c => c.type === 'money');
  const dateCol   = schema.find(c => c.type === 'date');

  const contacts = records.map(r => ({
    id: r._id,
    name: nameCol ? String(r[nameCol.header] || 'Unknown') : 'Unknown',
    email: emailCol ? r[emailCol.header] : null,
    company: companyCol ? r[companyCol.header] : null,
    phone: phoneCol ? r[phoneCol.header] : null,
    status: statusCol ? r[statusCol.header] : null,
    value: moneyCol ? parseMoney(r[moneyCol.header]) : null,
    valueFormatted: moneyCol ? r[moneyCol.header] : null,
    date: dateCol ? r[dateCol.header] : null,
    avatar: nameCol ? generateAvatar(r[nameCol.header]) : '?',
    record: r,
  }));

  // Aggregate stats
  const totalValue = contacts.reduce((sum, c) => sum + (c.value || 0), 0);
  const byStatus = contacts.reduce((acc, c) => {
    const s = c.status || 'Unknown';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  return { contacts, totalValue, byStatus, nameCol, emailCol, statusCol, moneyCol };
}

// ── Dashboard Transform ───────────────────────────────────────────────────

export function toDashboardData(records, schema) {
  const moneyCol  = schema.find(c => c.type === 'money');
  const dateCol   = schema.find(c => c.type === 'date');
  const statusCol = schema.find(c => c.type === 'status');
  const numberCols = schema.filter(c => c.type === 'number' || c.type === 'money' || c.type === 'percent');

  // Total metrics
  const metrics = numberCols.slice(0, 4).map(col => {
    const values = records.map(r => parseMoney(r[col.header])).filter(v => !isNaN(v));
    const total = values.reduce((a, b) => a + b, 0);
    const avg = values.length ? total / values.length : 0;
    const max = Math.max(...values);
    return { label: col.header, total, avg, max, type: col.type, col };
  });

  // Time series (if date column exists)
  let timeSeries = null;
  if (dateCol && moneyCol) {
    const grouped = {};
    records.forEach(r => {
      const rawDate = r[dateCol.header];
      if (!rawDate) return;
      const d = new Date(rawDate);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!grouped[key]) grouped[key] = 0;
      grouped[key] += parseMoney(r[moneyCol.header]);
    });
    timeSeries = Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({ date, value }));
  }

  // Distribution by status
  let statusDist = null;
  if (statusCol) {
    const counts = {};
    records.forEach(r => {
      const s = String(r[statusCol.header] || 'Unknown').trim();
      counts[s] = (counts[s] || 0) + 1;
    });
    statusDist = Object.entries(counts).map(([name, value]) => ({ name, value }));
  }

  // Top records by money col
  let topRecords = null;
  if (moneyCol) {
    const nameCol = schema.find(c => c.type === 'name') || schema[0];
    topRecords = [...records]
      .sort((a, b) => parseMoney(b[moneyCol.header]) - parseMoney(a[moneyCol.header]))
      .slice(0, 5)
      .map(r => ({
        name: nameCol ? String(r[nameCol.header] || 'Unknown') : 'Unknown',
        value: parseMoney(r[moneyCol.header]),
        formatted: r[moneyCol.header],
      }));
  }

  return { metrics, timeSeries, statusDist, topRecords };
}

// ── Invoice Transform ─────────────────────────────────────────────────────

export function toInvoiceData(records, schema) {
  const moneyCol  = schema.find(c => c.type === 'money');
  const dateCol   = schema.find(c => c.type === 'date');
  const statusCol = schema.find(c => c.type === 'status');
  const nameCol   = schema.find(c => c.type === 'name') || schema[0];
  const emailCol  = schema.find(c => c.type === 'email');

  const invoices = records.map((r, i) => ({
    id: r._id,
    number: `INV-${String(i + 1).padStart(4, '0')}`,
    client: nameCol ? String(r[nameCol.header] || 'Unknown Client') : `Client ${i + 1}`,
    email: emailCol ? r[emailCol.header] : null,
    amount: moneyCol ? parseMoney(r[moneyCol.header]) : 0,
    amountFormatted: moneyCol ? r[moneyCol.header] : '$0',
    date: dateCol ? r[dateCol.header] : null,
    status: statusCol ? r[statusCol.header] : 'Pending',
    record: r,
  }));

  const totalAmount = invoices.reduce((sum, inv) => sum + inv.amount, 0);
  const paidAmount = invoices
    .filter(inv => ['paid', 'won', 'done', 'completed', 'closed'].includes(String(inv.status || '').toLowerCase()))
    .reduce((sum, inv) => sum + inv.amount, 0);
  const pendingAmount = totalAmount - paidAmount;
  const overdueCount = invoices.filter(inv =>
    ['pending', 'unpaid', 'overdue'].includes(String(inv.status || '').toLowerCase())
  ).length;

  return { invoices, totalAmount, paidAmount, pendingAmount, overdueCount };
}

// ── Inventory Transform ───────────────────────────────────────────────────

export function toInventoryData(records, schema) {
  const nameCol   = schema.find(c => c.header.toLowerCase().includes('product') || c.header.toLowerCase().includes('item') || c.header.toLowerCase().includes('name')) || schema[0];
  const qtyCol    = schema.find(c => c.header.toLowerCase().includes('qty') || c.header.toLowerCase().includes('quantity') || c.header.toLowerCase().includes('stock'));
  const priceCol  = schema.find(c => c.type === 'money');
  const catCol    = schema.find(c => c.header.toLowerCase().includes('category') || c.header.toLowerCase().includes('type'));
  const skuCol    = schema.find(c => c.header.toLowerCase().includes('sku') || c.header.toLowerCase().includes('id') || c.header.toLowerCase().includes('code'));

  const items = records.map(r => {
    const qty = qtyCol ? parseInt(r[qtyCol.header]) || 0 : 0;
    const price = priceCol ? parseMoney(r[priceCol.header]) : 0;
    return {
      id: r._id,
      name: nameCol ? String(r[nameCol.header] || 'Unknown') : 'Item',
      sku: skuCol ? r[skuCol.header] : null,
      qty,
      price,
      value: qty * price,
      category: catCol ? r[catCol.header] : null,
      status: qty === 0 ? 'Out of Stock' : qty < 5 ? 'Low Stock' : 'In Stock',
      record: r,
    };
  });

  const totalItems = items.length;
  const totalValue = items.reduce((sum, i) => sum + i.value, 0);
  const outOfStock = items.filter(i => i.qty === 0).length;
  const lowStock = items.filter(i => i.qty > 0 && i.qty < 5).length;

  return { items, totalItems, totalValue, outOfStock, lowStock };
}

// ── Helpers ───────────────────────────────────────────────────────────────

function generateAvatar(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name)[0]?.toUpperCase() || '?';
}

export function filterRecords(records, searchQuery) {
  if (!searchQuery.trim()) return records;
  const q = searchQuery.toLowerCase();
  return records.filter(record =>
    Object.values(record).some(v => String(v).toLowerCase().includes(q))
  );
}

export function sortRecords(records, sortKey, sortDir = 'asc') {
  return [...records].sort((a, b) => {
    const av = a[sortKey], bv = b[sortKey];
    const an = parseFloat(String(av).replace(/[^0-9.-]/g, ''));
    const bn = parseFloat(String(bv).replace(/[^0-9.-]/g, ''));
    let result;
    if (!isNaN(an) && !isNaN(bn)) {
      result = an - bn;
    } else {
      result = String(av || '').localeCompare(String(bv || ''));
    }
    return sortDir === 'desc' ? -result : result;
  });
}
