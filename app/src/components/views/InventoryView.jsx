import React, { useMemo, useState } from 'react';
import { Package, AlertTriangle, XCircle, TrendingUp, Search } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { toInventoryData, filterRecords } from '../../utils/dataTransformer.js';

const STOCK_STATUS = {
  'In Stock': { bg: 'rgba(0,255,136,0.1)', text: '#00FF88', icon: '✓' },
  'Low Stock': { bg: 'rgba(255,209,102,0.1)', text: '#FFD166', icon: '⚠' },
  'Out of Stock': { bg: 'rgba(255,107,107,0.1)', text: '#FF6B6B', icon: '✗' },
};

export default function InventoryView() {
  const { records, schema, searchQuery, setSelectedRecord } = useStore();
  const [filterStock, setFilterStock] = useState('All');
  const [sortBy, setSortBy] = useState('name');

  const filteredRecords = useMemo(() => filterRecords(records, searchQuery), [records, searchQuery]);
  const inventoryData = useMemo(() => toInventoryData(filteredRecords, schema), [filteredRecords, schema]);

  const { items, totalItems, totalValue, outOfStock, lowStock } = inventoryData;

  let displayed = filterStock === 'All' ? items : items.filter(i => i.status === filterStock);
  displayed = [...displayed].sort((a, b) => {
    if (sortBy === 'qty') return b.qty - a.qty;
    if (sortBy === 'value') return b.value - a.value;
    if (sortBy === 'price') return b.price - a.price;
    return String(a.name).localeCompare(String(b.name));
  });

  return (
    <div className="flex flex-col h-full">
      {/* Stats Header */}
      <div
        className="px-5 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h2 className="font-display font-bold text-white text-base mb-4">Inventory Manager</h2>

        <div className="grid grid-cols-4 gap-3 stat-tiles">
          <StatTile label="Total SKUs" value={totalItems} color="#E2E8F0" icon="📦" />
          <StatTile label="Total Value" value={`$${totalValue.toLocaleString()}`} color="#00FF88" icon="💰" />
          <StatTile label="Low Stock" value={lowStock} color="#FFD166" icon="⚠️" />
          <StatTile label="Out of Stock" value={outOfStock} color="#FF6B6B" icon="❌" />
        </div>
      </div>

      {/* Controls */}
      <div
        className="flex items-center justify-between px-5 py-2 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
      >
        {/* Status filters */}
        <div className="flex items-center gap-1.5">
          {['All', 'In Stock', 'Low Stock', 'Out of Stock'].map(f => {
            const statusMeta = f === 'All' ? null : STOCK_STATUS[f];
            const isActive = filterStock === f;
            return (
              <button
                key={f}
                onClick={() => setFilterStock(f)}
                className="rounded-full"
                style={{
                  padding: '3px 10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: isActive ? (statusMeta ? statusMeta.bg : 'rgba(0,255,136,0.15)') : 'rgba(255,255,255,0.04)',
                  color: isActive ? (statusMeta ? statusMeta.text : '#00FF88') : 'rgba(226,232,240,0.45)',
                }}
              >
                {f}
              </button>
            );
          })}
        </div>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          style={{
            padding: '4px 8px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '6px',
            color: 'rgba(226,232,240,0.6)',
            fontSize: '11px',
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          <option value="name">Sort: Name</option>
          <option value="qty">Sort: Quantity</option>
          <option value="value">Sort: Total Value</option>
          <option value="price">Sort: Unit Price</option>
        </select>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        {/* Table Header */}
        <div
          className="grid px-5 py-2 sticky top-0 inventory-grid"
          style={{
            gridTemplateColumns: '1fr 80px 100px 100px 90px 50px',
            background: 'rgba(10,15,13,0.95)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            color: 'rgba(226,232,240,0.3)',
          }}
        >
          <span>Product</span>
          <span style={{ textAlign: 'right' }}>Qty</span>
          <span className="hide-mobile-col" style={{ textAlign: 'right' }}>Unit Price</span>
          <span className="hide-mobile-col" style={{ textAlign: 'right' }}>Total Value</span>
          <span style={{ textAlign: 'center' }}>Status</span>
          <span></span>
        </div>

        <div>
          {displayed.map(item => (
            <InventoryRow key={item.id} item={item} onClick={() => setSelectedRecord(item.record)} />
          ))}
        </div>

        {displayed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16" style={{ color: 'rgba(226,232,240,0.3)' }}>
            <p className="font-display text-white text-base font-bold">No items found</p>
          </div>
        )}
      </div>
    </div>
  );
}

function InventoryRow({ item, onClick }) {
  const statusMeta = STOCK_STATUS[item.status] || STOCK_STATUS['In Stock'];

  return (
    <div
      className="grid items-center px-5 py-3 cursor-pointer transition-all inventory-grid"
      style={{
        gridTemplateColumns: '1fr 80px 100px 100px 90px 50px',
        borderBottom: '1px solid rgba(255,255,255,0.03)',
      }}
      onClick={onClick}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      <div className="min-w-0 pr-4">
        <p className="text-sm font-semibold text-white truncate">{item.name}</p>
        {item.sku && (
          <p className="font-mono text-xs" style={{ color: 'rgba(226,232,240,0.3)' }}>SKU: {item.sku}</p>
        )}
        {item.category && (
          <p className="text-xs" style={{ color: '#C084FC', opacity: 0.7 }}>{item.category}</p>
        )}
      </div>

      {/* Qty with bar */}
      <div style={{ textAlign: 'right' }}>
        <p className="font-mono font-bold text-sm" style={{ color: statusMeta.text }}>
          {item.qty.toLocaleString()}
        </p>
      </div>

      <p className="font-mono text-sm text-right hide-mobile-col" style={{ color: 'rgba(226,232,240,0.6)' }}>
        {item.price > 0 ? `$${item.price.toLocaleString()}` : '—'}
      </p>

      <p className="font-mono font-semibold text-sm text-right hide-mobile-col" style={{ color: '#00FF88' }}>
        {item.value > 0 ? `$${item.value.toLocaleString()}` : '—'}
      </p>

      <div style={{ textAlign: 'center' }}>
        <span className="badge" style={{ background: statusMeta.bg, color: statusMeta.text, fontSize: '10px' }}>
          {statusMeta.icon} {item.status}
        </span>
      </div>

      {/* Mini stock bar */}
      <div>
        {item.qty > 0 && (
          <div className="rounded-full overflow-hidden" style={{ height: 4, background: 'rgba(255,255,255,0.06)' }}>
            <div
              className="rounded-full"
              style={{
                height: '100%',
                width: `${Math.min(100, (item.qty / 100) * 100)}%`,
                background: statusMeta.text,
                opacity: 0.6,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function StatTile({ label, value, color, icon }) {
  return (
    <div
      className="rounded-xl p-3"
      style={{ background: 'rgba(17,26,20,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <span style={{ fontSize: '14px' }}>{icon}</span>
        <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(226,232,240,0.35)' }}>
          {label}
        </span>
      </div>
      <p className="font-display font-extrabold" style={{ fontSize: '20px', color, letterSpacing: '-0.02em' }}>
        {value}
      </p>
    </div>
  );
}
