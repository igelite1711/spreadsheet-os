import React, { useState } from 'react';
import { Search, Upload, RotateCcw, ChevronDown, Layers, Menu, X } from 'lucide-react';
import { useStore } from '../store/useStore.js';

export default function Header({ onToggleSidebar, sidebarOpen }) {
  const { sheetTitle, source, showUploader, searchQuery, setSearchQuery, reset, schema } = useStore();
  const [showSearch, setShowSearch] = useState(false);

  return (
    <header
      className="flex items-center px-3 sm:px-4 gap-2 sm:gap-3 z-50 flex-shrink-0"
      style={{
        height: '52px',
        background: 'rgba(10,15,13,0.95)',
        borderBottom: '1px solid rgba(0,255,136,0.1)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
    >
      {/* Mobile menu toggle */}
      {!showUploader && (
        <button
          className="btn-secondary show-mobile"
          style={{ padding: '6px', fontSize: '13px', display: 'none' }}
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      )}

      {/* Logo */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <div
          className="flex items-center justify-center rounded-lg flex-shrink-0"
          style={{
            width: 30,
            height: 30,
            background: 'linear-gradient(135deg, #00FF88, #00D4AA)',
          }}
        >
          <Layers size={16} color="#0A0F0D" strokeWidth={2.5} />
        </div>
        <span
          className="font-display font-extrabold text-white hide-mobile"
          style={{ fontSize: '16px', letterSpacing: '-0.03em' }}
        >
          Spreadsheet<span style={{ color: '#00FF88' }}>OS</span>
        </span>
      </div>

      {/* Sheet title */}
      {!showUploader && sheetTitle && (
        <>
          <div className="hide-mobile" style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.1)' }} />
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-sm font-medium truncate"
              style={{ color: 'rgba(226,232,240,0.8)', maxWidth: 200 }}
            >
              {sheetTitle}
            </span>
            {source && (
              <span
                className="badge badge-green flex-shrink-0 hide-mobile"
                style={{ fontSize: '10px' }}
              >
                {source}
              </span>
            )}
            {schema.length > 0 && (
              <span className="hide-mobile" style={{ color: 'rgba(226,232,240,0.3)', fontSize: '12px' }}>
                {schema.length} cols
              </span>
            )}
          </div>
        </>
      )}

      <div className="flex-1" />

      {/* Search */}
      {!showUploader && (
        <div className="relative">
          {showSearch ? (
            <div className="flex items-center gap-2 animate-slide-up">
              <input
                autoFocus
                className="input"
                style={{ width: 'min(220px, 40vw)', padding: '6px 12px', fontSize: '13px' }}
                placeholder="Search records..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onBlur={() => { if (!searchQuery) setShowSearch(false); }}
                onKeyDown={e => e.key === 'Escape' && (setSearchQuery(''), setShowSearch(false))}
              />
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(''); setShowSearch(false); }}
                  style={{ color: 'rgba(226,232,240,0.5)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  ✕
                </button>
              )}
            </div>
          ) : (
            <button
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '13px' }}
              onClick={() => setShowSearch(true)}
            >
              <Search size={14} />
              <span className="hide-mobile">Search</span>
            </button>
          )}
        </div>
      )}

      {/* Actions */}
      {!showUploader && (
        <button
          className="btn-secondary"
          style={{ padding: '6px 12px', fontSize: '13px' }}
          onClick={reset}
        >
          <Upload size={14} />
          <span className="hide-mobile">New Sheet</span>
        </button>
      )}
    </header>
  );
}
