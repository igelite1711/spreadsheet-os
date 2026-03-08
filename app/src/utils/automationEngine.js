/**
 * SpreadsheetOS — Automation Rules Engine
 * Powers the Pro tier "if → then" automation system
 *
 * Usage:
 *   const engine = new AutomationEngine(rules);
 *   engine.evaluate(record, previousRecord); // returns triggered actions
 */

// ── Rule Schema ───────────────────────────────────────────────────────────
// {
//   id: 'rule_1',
//   name: 'Notify on Won',
//   enabled: true,
//   trigger: {
//     type: 'field_change',     // 'field_change' | 'field_value' | 'record_created'
//     field: 'Status',
//     from: null,               // null = any
//     to: 'Won',
//   },
//   conditions: [
//     { field: 'Amount', operator: 'gt', value: '5000' }
//   ],
//   actions: [
//     { type: 'send_email', to: '{Email}', subject: 'Deal Won!', body: 'Congrats on closing {Name}' },
//     { type: 'webhook', url: 'https://hooks.zapier.com/...', method: 'POST' },
//     { type: 'update_field', field: 'Date Closed', value: '{today}' },
//   ]
// }

export class AutomationEngine {
  constructor(rules = []) {
    this.rules = rules.filter(r => r.enabled !== false);
  }

  /**
   * Evaluate rules against a record mutation
   * @param {Object} record - current state of the record
   * @param {Object|null} previousRecord - previous state (null for new records)
   * @returns {Array} - list of { rule, actions } to execute
   */
  evaluate(record, previousRecord = null) {
    const triggered = [];

    for (const rule of this.rules) {
      if (this.checkTrigger(rule.trigger, record, previousRecord)) {
        if (this.checkConditions(rule.conditions || [], record)) {
          const resolvedActions = rule.actions.map(action =>
            this.resolveTokens(action, record)
          );
          triggered.push({ rule, actions: resolvedActions });
        }
      }
    }

    return triggered;
  }

  // ── Trigger Check ────────────────────────────────────────────────────────
  checkTrigger(trigger, record, prevRecord) {
    switch (trigger.type) {
      case 'record_created':
        return prevRecord === null;

      case 'field_change': {
        if (!prevRecord) return false;
        const cur = String(record[trigger.field] || '').trim();
        const prev = String(prevRecord[trigger.field] || '').trim();
        if (cur === prev) return false;
        if (trigger.from && prev.toLowerCase() !== trigger.from.toLowerCase()) return false;
        if (trigger.to && cur.toLowerCase() !== trigger.to.toLowerCase()) return false;
        return true;
      }

      case 'field_value': {
        const val = String(record[trigger.field] || '').trim();
        return this.compare(val, trigger.operator || 'equals', trigger.value || '');
      }

      default:
        return false;
    }
  }

  // ── Condition Check ───────────────────────────────────────────────────────
  checkConditions(conditions, record) {
    return conditions.every(cond => {
      const val = String(record[cond.field] || '').trim();
      return this.compare(val, cond.operator, cond.value);
    });
  }

  compare(value, operator, target) {
    const numVal = parseFloat(value.replace(/[^0-9.-]/g, ''));
    const numTarget = parseFloat(String(target).replace(/[^0-9.-]/g, ''));
    const lower = value.toLowerCase();
    const targetLower = String(target).toLowerCase();

    switch (operator) {
      case 'equals':    return lower === targetLower;
      case 'not_equals': return lower !== targetLower;
      case 'contains':  return lower.includes(targetLower);
      case 'gt':        return !isNaN(numVal) && numVal > numTarget;
      case 'lt':        return !isNaN(numVal) && numVal < numTarget;
      case 'gte':       return !isNaN(numVal) && numVal >= numTarget;
      case 'lte':       return !isNaN(numVal) && numVal <= numTarget;
      case 'is_empty':  return !value;
      case 'not_empty': return !!value;
      default:          return false;
    }
  }

  // ── Token Resolution ──────────────────────────────────────────────────────
  // Replaces {Field Name} and {today} in action templates
  resolveTokens(action, record) {
    const resolved = JSON.parse(JSON.stringify(action)); // deep clone

    const resolve = (str) => {
      if (typeof str !== 'string') return str;
      return str
        .replace(/\{today\}/gi, new Date().toLocaleDateString())
        .replace(/\{now\}/gi, new Date().toISOString())
        .replace(/\{([^}]+)\}/g, (_, key) => record[key] ?? `{${key}}`);
    };

    if (resolved.body) resolved.body = resolve(resolved.body);
    if (resolved.subject) resolved.subject = resolve(resolved.subject);
    if (resolved.to) resolved.to = resolve(resolved.to);
    if (resolved.value) resolved.value = resolve(resolved.value);
    if (resolved.url) resolved.url = resolve(resolved.url);

    return resolved;
  }
}

// ── Action Executors ──────────────────────────────────────────────────────

export async function executeAction(action, context = {}) {
  switch (action.type) {
    case 'send_email':
      // In Pro: integrate with Resend.com API
      console.log('[Automation] Send email:', action);
      return { success: true, type: 'email', preview: action };

    case 'webhook':
      try {
        const res = await fetch(action.url, {
          method: action.method || 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action.payload || context.record),
        });
        return { success: res.ok, type: 'webhook', status: res.status };
      } catch (e) {
        return { success: false, type: 'webhook', error: e.message };
      }

    case 'update_field':
      return { success: true, type: 'update_field', field: action.field, value: action.value };

    case 'create_notification':
      return { success: true, type: 'notification', message: action.message };

    default:
      return { success: false, error: `Unknown action type: ${action.type}` };
  }
}

// ── Default Rule Templates ─────────────────────────────────────────────────

export const RULE_TEMPLATES = [
  {
    id: 'tpl_won_notify',
    name: 'Notify when deal is Won',
    trigger: { type: 'field_change', field: 'Status', to: 'Won' },
    conditions: [],
    actions: [
      {
        type: 'send_email',
        to: '{Email}',
        subject: '🎉 Deal Won — {Name}',
        body: 'Congratulations! {Name} from {Company} has been marked as Won.\n\nDeal value: {Amount}\n\nGreat work!',
      },
    ],
  },
  {
    id: 'tpl_high_value_alert',
    name: 'Alert for high-value deals',
    trigger: { type: 'record_created' },
    conditions: [{ field: 'Amount', operator: 'gte', value: '10000' }],
    actions: [
      {
        type: 'send_email',
        to: 'team@yourcompany.com',
        subject: '💰 High Value Lead — {Name}',
        body: 'New high-value lead created:\n\nName: {Name}\nCompany: {Company}\nAmount: {Amount}\nEmail: {Email}',
      },
    ],
  },
  {
    id: 'tpl_status_webhook',
    name: 'Webhook on status change',
    trigger: { type: 'field_change', field: 'Status' },
    conditions: [],
    actions: [
      {
        type: 'webhook',
        url: 'https://hooks.zapier.com/hooks/catch/YOUR_HOOK_ID',
        method: 'POST',
      },
    ],
  },
];
