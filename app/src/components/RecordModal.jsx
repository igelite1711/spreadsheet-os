import React from 'react';
import { X, Mail, Phone, Globe, Calendar, DollarSign } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { formatCellValue, getStatusStyle } from '../utils/columnDetector.js';

export default function RecordModal() {
  const { selectedRecord, setSelectedRecord, schema, updateRecord } = useStore();
  if (!selectedRecord) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) setSelectedRecord(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={handleBackdropClick}
    >
      <div
        className="h-full overflow-y-auto animate-slide-up modal-panel-mobile"
        style={{
          width: 420,
          background: 'var(--c-bg-2)',
          borderLeft: '1px solid rgba(0,255,136,0.12)',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.5)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
        >
          <h3 className="font-display font-bold text-white text-lg">Record Details</h3>
          <button
            onClick={() => setSelectedRecord(null)}
            className="rounded-lg flex items-center justify-center transition-all"
            style={{
              width: 32, height: 32,
              background: 'rgba(255,255,255,0.05)',
              border: 'none', cursor: 'pointer',
              color: 'rgba(226,232,240,0.6)',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Fields */}
        <div className="p-6 flex flex-col gap-5">
          {schema.map(col => {
            const value = selectedRecord[col.header];
            if (!value && value !== 0) return null;

            return (
              <div key={col.header}>
                <label
                  className="block mb-1.5"
                  style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(226,232,240,0.35)' }}
                >
                  {col.header}
                </label>
                <FieldValue col={col} value={value} recordId={selectedRecord._id} updateRecord={updateRecord} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FieldValue({ col, value, recordId, updateRecord }) {
  const str = String(value || '').trim();

  if (col.type === 'status') {
    const style = getStatusStyle(str);
    return (
      <span
        className="badge"
        style={{ background: style.bg, color: style.text, fontSize: '13px', padding: '4px 12px' }}
      >
        {str}
      </span>
    );
  }

  if (col.type === 'email') {
    return (
      <a
        href={`mailto:${str}`}
        className="flex items-center gap-2 text-sm"
        style={{ color: '#6BB8FF', textDecoration: 'none' }}
      >
        <Mail size={14} />
        {str}
      </a>
    );
  }

  if (col.type === 'phone') {
    return (
      <a
        href={`tel:${str}`}
        className="flex items-center gap-2 text-sm"
        style={{ color: '#00D4AA', textDecoration: 'none' }}
      >
        <Phone size={14} />
        {str}
      </a>
    );
  }

  if (col.type === 'url') {
    return (
      <a
        href={str}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-sm"
        style={{ color: '#C084FC', textDecoration: 'none' }}
      >
        <Globe size={14} />
        {str}
      </a>
    );
  }

  if (col.type === 'money') {
    return (
      <div className="flex items-center gap-2">
        <DollarSign size={14} style={{ color: '#00FF88' }} />
        <span className="font-mono font-bold" style={{ color: '#00FF88', fontSize: '16px' }}>
          {formatCellValue(str, 'money')}
        </span>
      </div>
    );
  }

  if (col.type === 'date') {
    return (
      <div className="flex items-center gap-2">
        <Calendar size={14} style={{ color: 'rgba(226,232,240,0.4)' }} />
        <span className="text-sm" style={{ color: 'rgba(226,232,240,0.8)' }}>
          {formatCellValue(str, 'date')}
        </span>
      </div>
    );
  }

  return (
    <p className="text-sm" style={{ color: 'rgba(226,232,240,0.8)', lineHeight: 1.6 }}>
      {str}
    </p>
  );
}
