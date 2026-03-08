import React, { useCallback, useState, useRef } from 'react';
import Papa from 'papaparse';
import {
  Upload, FileSpreadsheet, Sparkles, ArrowRight,
  Chrome, Sheet, Grid3x3
} from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { toast } from 'sonner';

const SAMPLE_DATASETS = [
  { label: 'Sales CRM', description: 'Lead pipeline with contacts, deals & status', emoji: '👥' },
  { label: 'Project Tasks', description: 'Kanban-style project management', emoji: '📋' },
  { label: 'Invoice Tracker', description: 'Client billing & payment management', emoji: '💳' },
];

export default function FileUploader() {
  const { loadData, loadDemo } = useStore();
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef(null);

  const processFile = useCallback((file) => {
    if (!file) return;

    const validTypes = [
      'text/csv', 'application/csv',
      'application/vnd.ms-excel',
      'text/plain', 'text/tab-separated-values',
    ];
    const isValid = validTypes.includes(file.type) || file.name.match(/\.(csv|tsv|txt)$/i);

    if (!isValid) {
      setError('Please upload a CSV or TSV file. Excel files — save as CSV first.');
      toast.error('Invalid file format');
      return;
    }

    setIsProcessing(true);
    setError(null);

    Papa.parse(file, {
      header: false,
      skipEmptyLines: true,
      worker: true,  // Perform parsing in a background thread to prevent UI freezing
      complete: (results) => {
        const rawData = results.data;
        if (!rawData || rawData.length < 2) {
          setError('File appears to be empty or has only one row.');
          setIsProcessing(false);
          return;
        }

        const headers = rawData[0].map(h => String(h || '').trim());
        const rows = rawData.slice(1);
        loadData(headers, rows, { title: file.name.replace(/\.(csv|tsv|txt)$/i, ''), source: 'CSV Upload' });
        setIsProcessing(false);
        toast.success(`Successfully loaded ${rows.length} records!`, { icon: '✨' });
      },
      error: (err) => {
        setError(`Failed to parse file: ${err.message}`);
        setIsProcessing(false);
        toast.error('Failed to parse file');
      },
    });
  }, [loadData]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    processFile(file);
  }, [processFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handleFileSelect = (e) => processFile(e.target.files[0]);

  return (
    <div className="flex flex-col items-center justify-center min-h-full py-16 px-6">
      {/* Hero */}
      <div className="text-center mb-12 animate-slide-up">
        <div
          className="inline-flex items-center gap-2 rounded-full mb-6 px-4 py-2"
          style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.2)' }}
        >
          <Sparkles size={14} style={{ color: '#00FF88' }} />
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#00FF88', letterSpacing: '0.05em' }}>
            AI-POWERED SPREADSHEET TRANSFORMER
          </span>
        </div>

        <h1
          className="font-display font-extrabold text-white mb-4"
          style={{ fontSize: 'clamp(36px, 5vw, 56px)', letterSpacing: '-0.03em', lineHeight: 1.1 }}
        >
          Turn any spreadsheet into
          <br />
          <span style={{ background: 'linear-gradient(135deg, #00FF88, #00D4AA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            real software.
          </span>
        </h1>

        <p
          className="max-w-lg mx-auto"
          style={{ fontSize: '17px', color: 'rgba(226,232,240,0.6)', lineHeight: 1.7 }}
        >
          Upload your CSV and instantly get a CRM, Kanban board, dashboard, invoice tracker, or inventory manager.{' '}
          <strong style={{ color: 'rgba(226,232,240,0.8)' }}>No migration. No setup. No coding.</strong>
        </p>
      </div>

      {/* Drop Zone */}
      <div
        className="w-full max-w-xl mb-6 animate-slide-up"
        style={{ animationDelay: '0.1s' }}
      >
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className="relative rounded-2xl cursor-pointer transition-all"
          style={{
            padding: '48px 32px',
            border: `2px dashed ${isDragging ? '#00FF88' : 'rgba(0,255,136,0.2)'}`,
            background: isDragging ? 'rgba(0,255,136,0.05)' : 'rgba(17,26,20,0.6)',
            boxShadow: isDragging ? '0 0 40px rgba(0,255,136,0.15)' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="flex flex-col items-center text-center">
            <div
              className="rounded-2xl flex items-center justify-center mb-4"
              style={{
                width: 64,
                height: 64,
                background: 'linear-gradient(135deg, rgba(0,255,136,0.15), rgba(0,212,170,0.1))',
                border: '1px solid rgba(0,255,136,0.2)',
              }}
            >
              {isProcessing ? (
                <div style={{
                  width: 28,
                  height: 28,
                  border: '2.5px solid rgba(0,255,136,0.3)',
                  borderTopColor: '#00FF88',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }} />
              ) : (
                <Upload size={28} style={{ color: '#00FF88' }} />
              )}
            </div>

            {isProcessing ? (
              <>
                <p className="font-display font-bold text-white text-lg mb-1">Analyzing your data...</p>
                <p style={{ color: 'rgba(226,232,240,0.5)', fontSize: '14px' }}>Detecting column types & suggesting views</p>
              </>
            ) : (
              <>
                <p className="font-display font-bold text-white text-lg mb-1">
                  {isDragging ? 'Drop your file here' : 'Drop your CSV file here'}
                </p>
                <p style={{ color: 'rgba(226,232,240,0.5)', fontSize: '14px', marginBottom: 16 }}>
                  or click to browse — CSV, TSV supported
                </p>
                <button className="btn-primary" style={{ padding: '10px 24px' }}>
                  <FileSpreadsheet size={16} />
                  Choose File
                </button>
              </>
            )}
          </div>
        </div>

        {error && (
          <div
            className="mt-3 rounded-lg px-4 py-3"
            style={{ background: 'rgba(255,107,107,0.1)', border: '1px solid rgba(255,107,107,0.2)' }}
          >
            <p style={{ color: '#FF6B6B', fontSize: '13px' }}>{error}</p>
          </div>
        )}
      </div>

      {/* Divider */}
      <div
        className="flex items-center gap-4 w-full max-w-xl mb-6 animate-slide-up"
        style={{ animationDelay: '0.15s' }}
      >
        <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
        <span style={{ fontSize: '12px', color: 'rgba(226,232,240,0.35)', fontWeight: 500 }}>or try a demo</span>
        <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
      </div>

      {/* Demo Button */}
      <div className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <button
          className="btn-primary"
          style={{ padding: '12px 28px', fontSize: '15px' }}
          onClick={loadDemo}
        >
          <Sparkles size={16} />
          Load Sales CRM Demo
          <ArrowRight size={16} />
        </button>
      </div>

      {/* How it works */}
      <div
        className="mt-16 w-full max-w-2xl animate-slide-up"
        style={{ animationDelay: '0.25s' }}
      >
        <p
          className="text-center mb-6"
          style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(226,232,240,0.3)' }}
        >
          Automatic Conversions
        </p>
        <div className="grid grid-cols-3 gap-3 feature-grid">
          {[
            { emoji: '👥', label: 'CRM', desc: 'Email, name, company, status detected' },
            { emoji: '📋', label: 'Kanban', desc: 'Status columns become drag & drop' },
            { emoji: '📊', label: 'Dashboard', desc: 'Money & number columns become charts' },
            { emoji: '💳', label: 'Invoices', desc: 'Payment tracking & status' },
            { emoji: '📦', label: 'Inventory', desc: 'Stock levels & product catalog' },
            { emoji: '🗂️', label: 'Data Table', desc: 'Always available, filterable' },
          ].map(item => (
            <div
              key={item.label}
              className="rounded-xl p-4 text-center"
              style={{
                background: 'rgba(17,26,20,0.5)',
                border: '1px solid rgba(255,255,255,0.05)',
              }}
            >
              <div className="text-2xl mb-2">{item.emoji}</div>
              <div className="font-display font-bold text-white text-sm mb-1">{item.label}</div>
              <div style={{ fontSize: '11px', color: 'rgba(226,232,240,0.4)', lineHeight: 1.4 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Extension promo */}
      <div
        className="mt-10 rounded-xl px-5 py-4 flex items-center gap-3 animate-slide-up"
        style={{
          animationDelay: '0.3s',
          background: 'rgba(17,26,20,0.5)',
          border: '1px solid rgba(0,255,136,0.1)',
          maxWidth: 500,
          width: '100%',
        }}
      >
        <Chrome size={20} style={{ color: '#00FF88', flexShrink: 0 }} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">Get the Chrome Extension</p>
          <p style={{ fontSize: '12px', color: 'rgba(226,232,240,0.5)' }}>
            Click "View as App" directly inside Google Sheets or Excel Online
          </p>
        </div>
        <button className="btn-secondary" style={{ fontSize: '12px', padding: '6px 12px', flexShrink: 0 }}>
          Install Free
        </button>
      </div>
    </div>
  );
}
