import React, { useMemo, useState } from 'react';
import { Mail, Phone, DollarSign, ChevronRight, Building2, TrendingUp } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { toCRMData, filterRecords } from '../../utils/dataTransformer.js';
import { getStatusStyle } from '../../utils/columnDetector.js';

export default function CRMView() {
  const { records, schema, searchQuery, setSelectedRecord } = useStore();
  const [filterStatus, setFilterStatus] = useState('All');

  const filteredRecords = useMemo(() => filterRecords(records, searchQuery), [records, searchQuery]);
  const crmData = useMemo(() => toCRMData(filteredRecords, schema), [filteredRecords, schema]);

  if (!crmData.contacts.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full" style={{ color: 'rgba(226,232,240,0.4)' }}>
        <div className="text-5xl mb-4">👥</div>
        <p className="font-display font-bold text-white text-lg">No contacts found</p>
      </div>
    );
  }

  const { contacts, totalValue, byStatus } = crmData;
  const statuses = ['All', ...Object.keys(byStatus)];
  const displayed = filterStatus === 'All' ? contacts : contacts.filter(c => c.status === filterStatus);

  const wonCount = contacts.filter(c => ['won', 'done', 'completed'].includes(String(c.status || '').toLowerCase())).length;
  const winRate = contacts.length > 0 ? Math.round((wonCount / contacts.length) * 100) : 0;

  return (
    <div className="flex h-full" style={{ flexDirection: 'row' }} id="crm-container">
      {/* Main Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div
          className="flex items-center justify-between px-5 py-3 flex-shrink-0 gap-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div className="flex items-center gap-3">
            <h2 className="font-display font-bold text-white text-base">CRM</h2>
            <span
              className="rounded-full px-2.5 py-0.5"
              style={{ background: 'rgba(0,255,136,0.08)', color: '#00FF88', fontSize: '11px', fontWeight: 700 }}
            >
              {displayed.length} contacts
            </span>
          </div>

          {/* Status Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {statuses.map(s => {
              const style = s === 'All' ? null : getStatusStyle(s);
              const isActive = filterStatus === s;
              return (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className="rounded-full flex-shrink-0 transition-all"
                  style={{
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    background: isActive
                      ? (style ? style.bg : 'rgba(0,255,136,0.15)')
                      : 'rgba(255,255,255,0.04)',
                    color: isActive
                      ? (style ? style.text : '#00FF88')
                      : 'rgba(226,232,240,0.5)',
                  }}
                >
                  {s} {s !== 'All' && `(${byStatus[s] || 0})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Contact List */}
        <div className="flex-1 overflow-y-auto">
          <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
            {displayed.map(contact => (
              <ContactRow key={contact.id} contact={contact} onClick={() => setSelectedRecord(contact.record)} />
            ))}
          </div>

          {displayed.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16" style={{ color: 'rgba(226,232,240,0.3)' }}>
              <p className="text-base font-display font-bold text-white mb-1">No contacts in this stage</p>
            </div>
          )}
        </div>
      </div>

      {/* Stats Panel */}
      <div
        className="flex-shrink-0 flex flex-col gap-4 p-5 crm-stats-panel"
        style={{
          width: 220,
          borderLeft: '1px solid rgba(255,255,255,0.05)',
          overflowY: 'auto',
        }}
      >
        <div>
          <p style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(226,232,240,0.35)', marginBottom: 8 }}>
            Pipeline Value
          </p>
          <p className="font-display font-extrabold" style={{ fontSize: '22px', color: '#00FF88', letterSpacing: '-0.02em' }}>
            ${totalValue.toLocaleString()}
          </p>
        </div>

        <div
          className="rounded-lg p-3"
          style={{ background: 'rgba(0,255,136,0.06)', border: '1px solid rgba(0,255,136,0.1)' }}
        >
          <div className="flex items-center gap-1.5 mb-1">
            <TrendingUp size={12} style={{ color: '#00FF88' }} />
            <span style={{ fontSize: '11px', color: '#00FF88', fontWeight: 700 }}>Win Rate</span>
          </div>
          <p className="font-display font-extrabold" style={{ fontSize: '26px', color: '#00FF88' }}>
            {winRate}%
          </p>
        </div>

        <div>
          <p style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(226,232,240,0.35)', marginBottom: 8 }}>
            By Stage
          </p>
          <div className="flex flex-col gap-2">
            {Object.entries(byStatus).sort(([, a], [, b]) => b - a).map(([status, count]) => {
              const style = getStatusStyle(status);
              const pct = Math.round((count / contacts.length) * 100);
              return (
                <div key={status}>
                  <div className="flex justify-between items-center mb-1">
                    <span style={{ fontSize: '11px', color: style.text, fontWeight: 500 }}>{status}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(226,232,240,0.5)' }}>{count}</span>
                  </div>
                  <div className="rounded-full overflow-hidden" style={{ height: 4, background: 'rgba(255,255,255,0.06)' }}>
                    <div className="rounded-full" style={{ height: '100%', width: `${pct}%`, background: style.text, opacity: 0.7 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactRow({ contact, onClick }) {
  const statusStyle = contact.status ? getStatusStyle(contact.status) : null;

  return (
    <div
      className="flex items-center gap-4 px-5 py-3 cursor-pointer transition-all"
      style={{ '--hover-bg': 'rgba(0,255,136,0.03)' }}
      onClick={onClick}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,255,136,0.03)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      {/* Avatar */}
      <div
        className="flex items-center justify-center font-display font-bold text-sm flex-shrink-0"
        style={{
          width: 38,
          height: 38,
          borderRadius: '10px',
          background: 'linear-gradient(135deg, rgba(0,255,136,0.15), rgba(0,212,170,0.1))',
          color: '#00FF88',
          border: '1px solid rgba(0,255,136,0.15)',
        }}
      >
        {contact.avatar}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="font-semibold text-white text-sm truncate">{contact.name}</p>
          {statusStyle && (
            <span className="badge flex-shrink-0" style={{ background: statusStyle.bg, color: statusStyle.text, fontSize: '10px', padding: '1px 7px' }}>
              {contact.status}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {contact.company && (
            <span className="flex items-center gap-1" style={{ fontSize: '12px', color: 'rgba(226,232,240,0.4)' }}>
              <Building2 size={10} /> {contact.company}
            </span>
          )}
          {contact.email && (
            <span style={{ fontSize: '12px', color: '#6BB8FF', opacity: 0.8 }}>{contact.email}</span>
          )}
        </div>
      </div>

      {/* Value */}
      {contact.value !== null && contact.value > 0 && (
        <div className="text-right flex-shrink-0">
          <p className="font-mono font-bold" style={{ fontSize: '14px', color: '#00FF88' }}>
            ${contact.value.toLocaleString()}
          </p>
        </div>
      )}

      <ChevronRight size={14} style={{ color: 'rgba(226,232,240,0.2)', flexShrink: 0 }} />
    </div>
  );
}
