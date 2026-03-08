/**
 * SpreadsheetOS — Column Detection Engine
 * The AI that understands your spreadsheet structure
 */

// ── Type Patterns ──────────────────────────────────────────────────────────

const PATTERNS = {
  email: {
    regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    keywords: ['email', 'e-mail', 'mail', 'contact'],
    confidence: 0.95,
  },
  phone: {
    regex: /^[\+\-\(\)\s\d]{7,20}$/,
    keywords: ['phone', 'tel', 'mobile', 'cell', 'fax', 'contact'],
    confidence: 0.85,
  },
  money: {
    regex: /^[\$€£¥₹]?\s*[\d,]+(\.\d{1,2})?$|^[\d,]+(\.\d{1,2})?\s*[\$€£¥₹]?$/,
    keywords: ['amount', 'price', 'cost', 'revenue', 'salary', 'fee', 'total', 'invoice', 'payment', 'budget', 'value', 'mrr', 'arr'],
    confidence: 0.9,
  },
  date: {
    regex: /^\d{1,4}[-\/\.]\d{1,2}[-\/\.]\d{1,4}$|^\w+ \d{1,2},? \d{4}$/,
    keywords: ['date', 'created', 'updated', 'deadline', 'due', 'start', 'end', 'timestamp', 'at', 'time', 'modified', 'closed'],
    confidence: 0.88,
  },
  status: {
    regex: null,
    keywords: ['status', 'state', 'stage', 'phase', 'step', 'pipeline'],
    valuePatterns: ['new', 'active', 'pending', 'done', 'open', 'closed', 'won', 'lost', 'contacted', 'qualified', 'negotiation', 'cancelled', 'completed', 'in progress', 'todo', 'review', 'blocked'],
    confidence: 0.92,
  },
  name: {
    regex: null,
    keywords: ['name', 'full name', 'first name', 'last name', 'contact', 'person', 'client', 'customer', 'lead', 'user', 'employee', 'staff'],
    confidence: 0.8,
  },
  company: {
    regex: null,
    keywords: ['company', 'org', 'organization', 'business', 'firm', 'account', 'employer'],
    confidence: 0.85,
  },
  url: {
    regex: /^https?:\/\/.+/,
    keywords: ['url', 'link', 'website', 'site', 'domain'],
    confidence: 0.95,
  },
  number: {
    regex: /^-?[\d,]+(\.\d+)?$/,
    keywords: ['count', 'qty', 'quantity', 'units', 'number', 'num', '#', 'id', 'score', 'rank', 'order'],
    confidence: 0.75,
  },
  percent: {
    regex: /^-?[\d.]+\s*%$/,
    keywords: ['percent', 'rate', 'ratio', 'growth', 'change', 'margin', 'tax'],
    confidence: 0.9,
  },
  boolean: {
    regex: /^(yes|no|true|false|y|n|1|0)$/i,
    keywords: ['active', 'enabled', 'verified', 'paid', 'approved'],
    confidence: 0.8,
  },
  tags: {
    regex: null,
    keywords: ['tags', 'labels', 'categories', 'category', 'type', 'types'],
    confidence: 0.7,
  },
  text: {
    regex: null,
    keywords: ['notes', 'description', 'comment', 'remarks', 'details', 'summary', 'bio', 'address'],
    confidence: 0.6,
  },
};

// ── Status Value Normalization ────────────────────────────────────────────

export const STATUS_COLORS = {
  new:          { bg: 'rgba(107,184,255,0.15)', text: '#6BB8FF', label: 'New' },
  active:       { bg: 'rgba(0,255,136,0.15)',   text: '#00FF88', label: 'Active' },
  contacted:    { bg: 'rgba(192,132,252,0.15)', text: '#C084FC', label: 'Contacted' },
  qualified:    { bg: 'rgba(0,212,170,0.15)',   text: '#00D4AA', label: 'Qualified' },
  negotiation:  { bg: 'rgba(255,209,102,0.15)', text: '#FFD166', label: 'Negotiation' },
  pending:      { bg: 'rgba(255,209,102,0.15)', text: '#FFD166', label: 'Pending' },
  won:          { bg: 'rgba(0,255,136,0.15)',   text: '#00FF88', label: 'Won' },
  done:         { bg: 'rgba(0,255,136,0.15)',   text: '#00FF88', label: 'Done' },
  completed:    { bg: 'rgba(0,212,170,0.15)',   text: '#00D4AA', label: 'Completed' },
  closed:       { bg: 'rgba(0,212,170,0.15)',   text: '#00D4AA', label: 'Closed' },
  lost:         { bg: 'rgba(255,107,107,0.15)', text: '#FF6B6B', label: 'Lost' },
  cancelled:    { bg: 'rgba(255,107,107,0.15)', text: '#FF6B6B', label: 'Cancelled' },
  blocked:      { bg: 'rgba(255,107,107,0.15)', text: '#FF6B6B', label: 'Blocked' },
  'in progress':{ bg: 'rgba(255,209,102,0.15)', text: '#FFD166', label: 'In Progress' },
  todo:         { bg: 'rgba(107,184,255,0.15)', text: '#6BB8FF', label: 'Todo' },
  review:       { bg: 'rgba(192,132,252,0.15)', text: '#C084FC', label: 'Review' },
  open:         { bg: 'rgba(107,184,255,0.15)', text: '#6BB8FF', label: 'Open' },
};

export function getStatusStyle(value) {
  if (!value) return STATUS_COLORS.new;
  const normalized = value.toString().toLowerCase().trim();
  return STATUS_COLORS[normalized] || { bg: 'rgba(255,255,255,0.08)', text: '#E2E8F0', label: value };
}

// ── Column Type Detection ─────────────────────────────────────────────────

export function detectColumnType(header, values) {
  const headerLower = (header || '').toLowerCase().trim();
  const sampleValues = values.filter(Boolean).slice(0, 30);
  const scores = {};

  for (const [type, pattern] of Object.entries(PATTERNS)) {
    let score = 0;

    // Keyword match on header
    if (pattern.keywords) {
      const matched = pattern.keywords.some(k => headerLower.includes(k));
      if (matched) score += 0.5;
    }

    // Regex match on values
    if (pattern.regex && sampleValues.length > 0) {
      const matched = sampleValues.filter(v => pattern.regex.test(String(v).trim())).length;
      score += (matched / sampleValues.length) * 0.5;
    }

    // Status value pattern match
    if (type === 'status' && pattern.valuePatterns && sampleValues.length > 0) {
      const uniqueValues = [...new Set(sampleValues.map(v => String(v).toLowerCase().trim()))];
      const matchedValues = uniqueValues.filter(v => pattern.valuePatterns.includes(v));
      // Status cols have few unique values
      if (uniqueValues.length <= 8 && matchedValues.length > 0) {
        score += 0.5;
      } else if (uniqueValues.length <= 6) {
        score += 0.2; // might still be status even if values don't match exactly
      }
    }

    scores[type] = score * (pattern.confidence || 1);
  }

  // Find highest score
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [bestType, bestScore] = sorted[0];
  return bestScore > 0.3 ? bestType : 'text';
}

// ── Schema Detection ──────────────────────────────────────────────────────

export function detectSchema(headers, rows) {
  const schema = headers.map((header, i) => {
    const values = rows.map(r => r[i]).filter(v => v !== null && v !== undefined && v !== '');
    const type = detectColumnType(header, values);
    const uniqueValues = [...new Set(values.map(v => String(v).trim()))];

    return {
      index: i,
      header,
      type,
      uniqueValues: uniqueValues.slice(0, 20),
      sampleValues: values.slice(0, 5),
      coverage: values.length / Math.max(rows.length, 1),
      isRequired: values.length / Math.max(rows.length, 1) > 0.7,
    };
  });

  return schema;
}

// ── App Type Suggestions ──────────────────────────────────────────────────

export function suggestApps(schema) {
  const types = schema.map(col => col.type);
  const headers = schema.map(col => col.header.toLowerCase());
  const suggestions = [];

  const has = (type) => types.includes(type);
  const headerHas = (keyword) => headers.some(h => h.includes(keyword));

  // CRM detection
  const crmScore = [
    has('email') ? 2 : 0,
    has('name') ? 1 : 0,
    has('company') ? 1 : 0,
    has('status') ? 2 : 0,
    has('money') ? 1 : 0,
    has('phone') ? 1 : 0,
    headerHas('lead') || headerHas('deal') || headerHas('contact') || headerHas('client') ? 2 : 0,
  ].reduce((a, b) => a + b, 0);

  if (crmScore >= 2) {
    suggestions.push({ type: 'crm', label: 'CRM', score: crmScore, icon: 'Users', description: 'Lead pipeline & contact management', color: '#00FF88' });
  }

  // Kanban detection
  const kanbanScore = [
    has('status') ? 3 : 0,
    has('name') ? 1 : 0,
    has('date') ? 1 : 0,
    headerHas('task') || headerHas('project') || headerHas('item') || headerHas('ticket') ? 2 : 0,
  ].reduce((a, b) => a + b, 0);

  if (kanbanScore >= 2) {
    suggestions.push({ type: 'kanban', label: 'Kanban', score: kanbanScore, icon: 'Columns', description: 'Visual task & workflow board', color: '#6BB8FF' });
  }

  // Dashboard detection
  const dashScore = [
    has('money') ? 2 : 0,
    has('number') ? 1 : 0,
    has('date') ? 1 : 0,
    has('percent') ? 2 : 0,
    schema.length >= 4 ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  if (dashScore >= 2) {
    suggestions.push({ type: 'dashboard', label: 'Dashboard', score: dashScore, icon: 'BarChart2', description: 'Charts, KPIs & analytics', color: '#FFD166' });
  }

  // Invoice/Finance detection
  const invoiceScore = [
    has('money') ? 3 : 0,
    headerHas('invoice') || headerHas('payment') || headerHas('bill') ? 3 : 0,
    has('date') ? 1 : 0,
    has('email') ? 1 : 0,
    headerHas('tax') || headerHas('total') || headerHas('amount') ? 2 : 0,
  ].reduce((a, b) => a + b, 0);

  if (invoiceScore >= 2) {
    suggestions.push({ type: 'invoice', label: 'Invoice Tracker', score: invoiceScore, icon: 'FileText', description: 'Payment & billing management', color: '#C084FC' });
  }

  // Inventory detection
  const inventoryScore = [
    has('number') ? 1 : 0,
    headerHas('stock') || headerHas('qty') || headerHas('quantity') || headerHas('inventory') || headerHas('product') || headerHas('sku') ? 3 : 0,
    has('money') ? 1 : 0,
    headerHas('warehouse') || headerHas('location') || headerHas('category') ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  if (inventoryScore >= 2) {
    suggestions.push({ type: 'inventory', label: 'Inventory', score: inventoryScore, icon: 'Package', description: 'Stock & product management', color: '#00D4AA' });
  }

  // Always include table view
  suggestions.push({ type: 'table', label: 'Data Table', score: 1, icon: 'Table', description: 'Clean filterable table view', color: '#E2E8F0' });

  // Sort by score descending
  return suggestions.sort((a, b) => b.score - a.score);
}

// ── Data Formatting Helpers ───────────────────────────────────────────────

export function formatCellValue(value, type) {
  if (value === null || value === undefined || value === '') return '—';
  const str = String(value).trim();

  switch (type) {
    case 'money':
      const num = parseFloat(str.replace(/[^0-9.-]/g, ''));
      if (isNaN(num)) return str;
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);
    case 'percent':
      return str.includes('%') ? str : `${str}%`;
    case 'date':
      try {
        const d = new Date(str);
        if (!isNaN(d.getTime())) return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      } catch {}
      return str;
    case 'boolean':
      const lower = str.toLowerCase();
      return ['yes', 'true', 'y', '1'].includes(lower) ? '✓ Yes' : '✗ No';
    default:
      return str;
  }
}

export function parseMoney(value) {
  if (!value) return 0;
  const num = parseFloat(String(value).replace(/[^0-9.-]/g, ''));
  return isNaN(num) ? 0 : num;
}
