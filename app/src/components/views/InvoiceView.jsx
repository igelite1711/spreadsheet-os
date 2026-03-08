import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, AlertCircle, DollarSign, ChevronRight, Download } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { toInvoiceData, filterRecords } from '../../utils/dataTransformer.js';
import { getStatusStyle } from '../../utils/columnDetector.js';

export default function InvoiceView() {
  const { records, schema, searchQuery, setSelectedRecord } = useStore();
  const [filterStatus, setFilterStatus] = useState('All');

  const filteredRecords = useMemo(() => filterRecords(records, searchQuery), [records, searchQuery]);
  const invoiceData = useMemo(() => toInvoiceData(filteredRecords, schema), [filteredRecords, schema]);

  const { invoices, totalAmount, paidAmount, pendingAmount, overdueCount } = invoiceData;

  const filterOptions = ['All', ...new Set(invoices.map(i => i.status).filter(Boolean))];
  const displayed = filterStatus === 'All' ? invoices : invoices.filter(i => i.status === filterStatus);

  const formatMoney = (n) => {
    if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `$${(n / 1000).toFixed(1)}K`;
    return `$${n.toFixed(0)}`;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header + Stats */}
      <div
        className="px-5 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-white text-base">Invoice Tracker</h2>
          <button
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '12px' }}
          >
            <Download size={13} />
            Export
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 stat-tiles">
          <StatCard
            label="Total Invoiced"
            value={formatMoney(totalAmount)}
            color="#00FF88"
            icon={<DollarSign size={16} />}
          />
          <StatCard
            label="Collected"
            value={formatMoney(paidAmount)}
            color="#00D4AA"
            icon={<CheckCircle2 size={16} />}
          />
          <StatCard
            label="Outstanding"
            value={formatMoney(pendingAmount)}
            color={pendingAmount > 0 ? '#FFD166' : '#00FF88'}
            icon={<Clock size={16} />}
          />
        </div>
      </div>

      {/* Filters */}
      <div
        className="flex items-center gap-2 px-5 py-2 flex-shrink-0 overflow-x-auto"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
      >
        {filterOptions.map(opt => {
          const style = opt === 'All' ? null : getStatusStyle(opt);
          const isActive = filterStatus === opt;
          return (
            <button
              key={opt}
              onClick={() => setFilterStatus(opt)}
              className="rounded-full flex-shrink-0"
              style={{
                padding: '3px 10px',
                fontSize: '11px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                background: isActive ? (style ? style.bg : 'rgba(0,255,136,0.15)') : 'rgba(255,255,255,0.04)',
                color: isActive ? (style ? style.text : '#00FF88') : 'rgba(226,232,240,0.45)',
              }}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {/* Invoice List */}
      <div className="flex-1 overflow-y-auto">
        {/* Table Header */}
        <div
          className="grid px-5 py-2 sticky top-0 invoice-grid"
          style={{
            gridTemplateColumns: '100px 1fr 120px 100px 80px 30px',
            background: 'rgba(10,15,13,0.9)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            color: 'rgba(226,232,240,0.3)',
          }}
        >
          <span>Invoice #</span>
          <span>Client</span>
          <span className="hide-mobile-col">Date</span>
          <span style={{ textAlign: 'right' }}>Amount</span>
          <span style={{ textAlign: 'center' }}>Status</span>
          <span></span>
        </div>

        <div>
          {displayed.map(invoice => (
            <InvoiceRow key={invoice.id} invoice={invoice} onClick={() => setSelectedRecord(invoice.record)} />
          ))}
        </div>

        {displayed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16" style={{ color: 'rgba(226,232,240,0.3)' }}>
            <p className="font-display text-white text-base font-bold">No invoices found</p>
          </div>
        )}
      </div>
    </div>
  );
}

function InvoiceRow({ invoice, onClick }) {
  const statusStyle = getStatusStyle(invoice.status || 'pending');

  return (
    <div
      className="grid items-center px-5 py-3 cursor-pointer transition-all invoice-grid"
      style={{
        gridTemplateColumns: '100px 1fr 120px 100px 80px 30px',
        borderBottom: '1px solid rgba(255,255,255,0.03)',
      }}
      onClick={onClick}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,255,136,0.02)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      <span className="font-mono text-xs" style={{ color: 'rgba(226,232,240,0.4)' }}>
        {invoice.number}
      </span>

      <div className="min-w-0 pr-4">
        <p className="text-sm font-semibold text-white truncate">{invoice.client}</p>
        {invoice.email && (
          <p className="text-xs truncate" style={{ color: '#6BB8FF', opacity: 0.7 }}>{invoice.email}</p>
        )}
      </div>

      <span className="text-xs hide-mobile-col" style={{ color: 'rgba(226,232,240,0.4)' }}>
        {invoice.date || '—'}
      </span>

      <span className="font-mono font-bold text-sm text-right" style={{ color: '#00FF88' }}>
        {invoice.amount > 0 ? `$${invoice.amount.toLocaleString()}` : invoice.amountFormatted || '—'}
      </span>

      <div style={{ textAlign: 'center' }}>
        <span className="badge" style={{ background: statusStyle.bg, color: statusStyle.text, fontSize: '10px' }}>
          {invoice.status || 'Pending'}
        </span>
      </div>

      <ChevronRight size={12} style={{ color: 'rgba(226,232,240,0.2)' }} />
    </div>
  );
}

function StatCard({ label, value, color, icon }) {
  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: 'rgba(17,26,20,0.7)',
        border: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div className="flex items-center gap-2 mb-2" style={{ color: 'rgba(226,232,240,0.35)' }}>
        <span style={{ color }}>{icon}</span>
        <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
      </div>
      <p className="font-display font-extrabold" style={{ fontSize: '22px', color, letterSpacing: '-0.02em' }}>
        {value}
      </p>
    </div>
  );
}
