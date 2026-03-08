import React, { useEffect, useState } from 'react';
import {
  Users, Columns, BarChart2, FileText, Package, Table,
  ChevronRight, Sparkles, Database,
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { clsx } from 'clsx';

const ICONS = {
  Users, Columns, BarChart2, FileText, Package, Table,
};

const VIEW_META = {
  crm: { icon: 'Users', label: 'CRM', color: '#00FF88' },
  kanban: { icon: 'Columns', label: 'Kanban', color: '#6BB8FF' },
  dashboard: { icon: 'BarChart2', label: 'Dashboard', color: '#FFD166' },
  invoice: { icon: 'FileText', label: 'Invoices', color: '#C084FC' },
  inventory: { icon: 'Package', label: 'Inventory', color: '#00D4AA' },
  table: { icon: 'Table', label: 'Data Table', color: '#E2E8F0' },
};

export default function Sidebar({ isOpen, onClose }) {
  const { suggestions, activeView, setActiveView, records, schema } = useStore();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const handleViewClick = (view) => {
    setActiveView(view);
    if (isMobile && onClose) onClose();
  };

  const suggested = suggestions.filter(s => s.score > 1);
  const others = suggestions.filter(s => s.score <= 1);

  const sidebarClasses = isMobile
    ? `sidebar-mobile ${isOpen ? 'sidebar-open' : ''}`
    : '';

  return (
    <aside
      className={`flex-shrink-0 flex flex-col ${sidebarClasses}`}
      style={{
        width: isMobile ? 240 : 200,
        background: 'rgba(10,15,13,0.95)',
        borderRight: '1px solid rgba(0,255,136,0.08)',
        overflowY: 'auto',
      }}
    >
      {/* Smart Suggestions */}
      {suggested.length > 0 && (
        <div className="p-3 pt-4">
          <div className="flex items-center gap-1.5 mb-2 px-1">
            <Sparkles size={11} style={{ color: '#00FF88' }} />
            <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(226,232,240,0.35)' }}>
              Suggested
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {suggested.map(s => (
              <ViewButton
                key={s.type}
                view={s.type}
                activeView={activeView}
                setActiveView={handleViewClick}
                isSuggested
              />
            ))}
          </div>
        </div>
      )}

      {/* Divider */}
      {suggested.length > 0 && others.length > 0 && (
        <div style={{ height: 1, background: 'rgba(255,255,255,0.05)', margin: '4px 12px' }} />
      )}

      {/* All Views */}
      <div className="p-3">
        {suggested.length > 0 && (
          <div className="flex items-center gap-1.5 mb-2 px-1">
            <Database size={11} style={{ color: 'rgba(226,232,240,0.35)' }} />
            <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(226,232,240,0.35)' }}>
              All Views
            </span>
          </div>
        )}
        <div className="flex flex-col gap-1">
          {others.map(s => (
            <ViewButton
              key={s.type}
              view={s.type}
              activeView={activeView}
              setActiveView={handleViewClick}
            />
          ))}
          {/* Always show all view types */}
          {Object.keys(VIEW_META).filter(v => !suggestions.find(s => s.type === v)).map(v => (
            <ViewButton
              key={v}
              view={v}
              activeView={activeView}
              setActiveView={handleViewClick}
            />
          ))}
        </div>
      </div>

      <div className="flex-1" />

      {/* Stats */}
      <div
        className="p-3 m-3 rounded-lg"
        style={{ background: 'rgba(0,255,136,0.04)', border: '1px solid rgba(0,255,136,0.08)' }}
      >
        <div className="text-xs" style={{ color: 'rgba(226,232,240,0.5)' }}>
          <div className="flex justify-between mb-1">
            <span>Records</span>
            <span style={{ color: '#00FF88', fontWeight: 600 }}>{records.length.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Columns</span>
            <span style={{ color: '#00FF88', fontWeight: 600 }}>{schema.length}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

function ViewButton({ view, activeView, setActiveView, isSuggested }) {
  const meta = VIEW_META[view];
  if (!meta) return null;

  const Icon = ICONS[meta.icon];
  const isActive = activeView === view;

  return (
    <button
      onClick={() => setActiveView(view)}
      className="flex items-center gap-2.5 w-full text-left rounded-lg transition-all no-select"
      style={{
        padding: '7px 10px',
        background: isActive ? `rgba(${hexToRgb(meta.color)}, 0.12)` : 'transparent',
        border: `1px solid ${isActive ? `rgba(${hexToRgb(meta.color)}, 0.25)` : 'transparent'}`,
        color: isActive ? meta.color : 'rgba(226,232,240,0.6)',
        cursor: 'pointer',
      }}
      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
    >
      {Icon && <Icon size={14} style={{ flexShrink: 0 }} />}
      <span style={{ fontSize: '13px', fontWeight: isActive ? 600 : 400, flex: 1 }}>
        {meta.label}
      </span>
      {isSuggested && !isActive && (
        <div
          className="rounded-full"
          style={{ width: 5, height: 5, background: meta.color, opacity: 0.7, flexShrink: 0 }}
        />
      )}
    </button>
  );
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)},${parseInt(result[2], 16)},${parseInt(result[3], 16)}`
    : '226,232,240';
}
