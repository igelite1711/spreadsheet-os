import React, { useMemo, useState } from 'react';
import { ArrowUp, ArrowDown, ArrowUpDown, ExternalLink } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { filterRecords, sortRecords } from '../../utils/dataTransformer.js';
import { formatCellValue, getStatusStyle } from '../../utils/columnDetector.js';

export default function TableView() {
  const { records, schema, searchQuery, setSelectedRecord } = useStore();
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  const filteredRecords = useMemo(() => {
    let data = filterRecords(records, searchQuery);
    if (sortKey) data = sortRecords(data, sortKey, sortDir);
    return data;
  }, [records, searchQuery, sortKey, sortDir]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div
        className="flex items-center justify-between px-5 py-3 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center gap-3">
          <h2 className="font-display font-bold text-white text-base">Data Table</h2>
          <span
            className="rounded-full px-2.5 py-0.5"
            style={{ background: 'rgba(0,255,136,0.08)', color: '#00FF88', fontSize: '11px', fontWeight: 700 }}
          >
            {filteredRecords.length.toLocaleString()} rows
          </span>
        </div>
        {searchQuery && (
          <span style={{ fontSize: '12px', color: 'rgba(226,232,240,0.4)' }}>
            Filtered from {records.length.toLocaleString()} total
          </span>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 40, textAlign: 'center' }}>#</th>
              {schema.map(col => (
                <th
                  key={col.header}
                  onClick={() => handleSort(col.header)}
                  style={{ cursor: 'pointer', userSelect: 'none' }}
                >
                  <div className="flex items-center gap-1.5">
                    <TypeIndicator type={col.type} />
                    <span>{col.header}</span>
                    <SortIcon col={col} sortKey={sortKey} sortDir={sortDir} />
                  </div>
                </th>
              ))}
              <th style={{ width: 50 }}></th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((record, i) => (
              <tr
                key={record._id}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedRecord(record)}
              >
                <td style={{ textAlign: 'center', color: 'rgba(226,232,240,0.25)', fontSize: '11px', fontFamily: 'monospace' }}>
                  {i + 1}
                </td>
                {schema.map(col => (
                  <td key={col.header}>
                    <CellRenderer value={record[col.header]} type={col.type} />
                  </td>
                ))}
                <td>
                  <button
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(226,232,240,0.2)', padding: 4 }}
                    onClick={(e) => { e.stopPropagation(); setSelectedRecord(record); }}
                  >
                    <ExternalLink size={12} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredRecords.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20" style={{ color: 'rgba(226,232,240,0.3)' }}>
            <div className="text-5xl mb-4">🔍</div>
            <p className="font-display font-bold text-base text-white mb-1">No results found</p>
            <p style={{ fontSize: '14px' }}>Try adjusting your search query</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CellRenderer({ value, type }) {
  if (!value && value !== 0) return <span style={{ color: 'rgba(226,232,240,0.2)' }}>—</span>;
  const str = String(value).trim();

  if (type === 'status') {
    const style = getStatusStyle(str);
    return (
      <span className="badge" style={{ background: style.bg, color: style.text }}>
        {str}
      </span>
    );
  }

  if (type === 'money') {
    return (
      <span className="font-mono font-semibold" style={{ color: '#00FF88', fontSize: '13px' }}>
        {formatCellValue(str, 'money')}
      </span>
    );
  }

  if (type === 'email') {
    return (
      <span style={{ color: '#6BB8FF' }}>{str}</span>
    );
  }

  if (type === 'boolean') {
    const isTrue = ['yes', 'true', 'y', '1'].includes(str.toLowerCase());
    return (
      <span style={{ color: isTrue ? '#00FF88' : '#FF6B6B', fontSize: '12px', fontWeight: 600 }}>
        {isTrue ? '✓ Yes' : '✗ No'}
      </span>
    );
  }

  if (type === 'percent') {
    return (
      <span style={{ color: '#FFD166', fontFamily: 'monospace', fontSize: '13px' }}>
        {str.includes('%') ? str : `${str}%`}
      </span>
    );
  }

  return <span>{str}</span>;
}

function TypeIndicator({ type }) {
  const icons = {
    email: '✉', phone: '📞', money: '$', date: '📅',
    status: '◈', name: '👤', company: '🏢', url: '🔗',
    number: '#', percent: '%', boolean: '✓', text: '¶',
  };
  return (
    <span style={{ fontSize: '10px', opacity: 0.4 }}>{icons[type] || '·'}</span>
  );
}

function SortIcon({ col, sortKey, sortDir }) {
  if (sortKey !== col.header) return <ArrowUpDown size={10} style={{ opacity: 0.3 }} />;
  return sortDir === 'asc'
    ? <ArrowUp size={10} style={{ color: '#00FF88' }} />
    : <ArrowDown size={10} style={{ color: '#00FF88' }} />;
}
