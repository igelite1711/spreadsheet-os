/**
 * SpreadsheetOS — Global State Store (Zustand)
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { transformData } from '../utils/dataTransformer.js';
import { suggestApps } from '../utils/columnDetector.js';
import { toast } from 'sonner';

const DEMO_HEADERS = ['Name', 'Email', 'Company', 'Status', 'Amount', 'Date', 'Phone'];
const DEMO_ROWS = [
  ['Alice Johnson', 'alice@techcorp.com', 'TechCorp Inc.', 'Won', '$12,500', '2024-03-15', '+1-555-0101'],
  ['Bob Martinez', 'bob@startup.io', 'Startup.io', 'Negotiation', '$8,900', '2024-03-18', '+1-555-0102'],
  ['Carol Williams', 'carol@enterprise.co', 'Enterprise Co.', 'Qualified', '$45,000', '2024-03-20', '+1-555-0103'],
  ['David Chen', 'david@devhouse.com', 'DevHouse', 'Contacted', '$3,200', '2024-03-22', '+1-555-0104'],
  ['Emma Davis', 'emma@globalinc.com', 'Global Inc.', 'Won', '$22,000', '2024-02-28', '+1-555-0105'],
  ['Frank Thompson', 'frank@retail.net', 'Retail Net', 'Lost', '$5,500', '2024-02-14', '+1-555-0106'],
  ['Grace Kim', 'grace@fintech.app', 'FinTech App', 'New', '$18,000', '2024-03-25', '+1-555-0107'],
  ['Henry Brown', 'henry@cloudco.io', 'CloudCo', 'Negotiation', '$31,500', '2024-03-10', '+1-555-0108'],
  ['Isabella Garcia', 'isabella@media.com', 'Media Corp', 'Won', '$9,750', '2024-03-01', '+1-555-0109'],
  ['James Wilson', 'james@logistics.co', 'Logistics Co.', 'Contacted', '$14,200', '2024-03-12', '+1-555-0110'],
  ['Katherine Lee', 'kat@healthtech.io', 'HealthTech', 'Qualified', '$67,000', '2024-03-08', '+1-555-0111'],
  ['Liam Anderson', 'liam@agency.co', 'Creative Agency', 'Lost', '$2,800', '2024-01-30', '+1-555-0112'],
];

export const useStore = create(
  persist(
    (set, get) => ({
      // ── Raw Data ──────────────────────────────────────────────────────────
      headers: [],
      rows: [],
      sheetTitle: '',
      source: null,

      // ── Processed Data ────────────────────────────────────────────────────
      schema: [],
      records: [],
      suggestions: [],

      // ── UI State ──────────────────────────────────────────────────────────
      activeView: null,
      isLoading: false,
      error: null,
      showUploader: true,
      searchQuery: '',
      selectedRecord: null,

      // ── View-specific ─────────────────────────────────────────────────────
      kanbanBoard: null,
      tableSort: { key: null, dir: 'asc' },
      activeFilters: {},

      // ── Actions ───────────────────────────────────────────────────────────
      loadData: (headers, rows, meta = {}) => {
        set({ isLoading: true, error: null });

        try {
          const cleanHeaders = headers.map(h => String(h || '').trim()).filter(Boolean);
          const cleanRows = rows.filter(row => row && row.some(c => c !== null && c !== undefined && c !== ''));

          const { schema, records } = transformData(cleanHeaders, cleanRows);
          const suggestions = suggestApps(schema);
          const defaultView = suggestions[0]?.type || 'table';

          set({
            headers: cleanHeaders,
            rows: cleanRows,
            sheetTitle: meta.title || 'My Spreadsheet',
            source: meta.source || 'upload',
            schema,
            records,
            suggestions,
            activeView: defaultView,
            showUploader: false,
            isLoading: false,
            searchQuery: '',
            selectedRecord: null,
            activeFilters: {},
          });
        } catch (err) {
          set({ isLoading: false, error: err.message });
        }
      },

      loadDemo: () => {
        get().loadData(DEMO_HEADERS, DEMO_ROWS, { title: 'Sales Pipeline Q1 2024', source: 'demo' });
        toast.success('Demo data loaded successfully!');
      },

      setActiveView: (view) => set({ activeView: view }),
      setSearchQuery: (q) => set({ searchQuery: q }),
      setSelectedRecord: (record) => set({ selectedRecord: record }),
      setTableSort: (key, dir) => set({ tableSort: { key, dir } }),
      setActiveFilters: (filters) => set({ activeFilters: filters }),

      reset: () => set({
        headers: [], rows: [], sheetTitle: '', source: null,
        schema: [], records: [], suggestions: [],
        activeView: null, showUploader: true, searchQuery: '',
        selectedRecord: null, kanbanBoard: null,
        tableSort: { key: null, dir: 'asc' }, activeFilters: {},
        isLoading: false, error: null,
      }),

      // Update a single record field
      updateRecord: (recordId, field, value) => {
        set(state => ({
          records: state.records.map(r =>
            r._id === recordId ? { ...r, [field]: value } : r
          ),
        }));
        toast.success(`${field} updated`);
      },

      // Move kanban card
      moveCard: (cardId, fromStatus, toStatus) => {
        set(state => ({
          records: state.records.map(r => {
            if (r._id !== cardId) return r;
            const statusCol = state.schema.find(c => c.type === 'status');
            if (!statusCol) return r;
            return { ...r, [statusCol.header]: toStatus };
          }),
        }));
      },

      // Toast notifications array (optional, if we use sonner directly we don't need to store them here, but keeping structure open)
      addNotification: (message, type = 'info') => {
        // Left empty here as we will use sonner directly in components for simplicity
      }
    }),
    {
      name: 'spreadsheet-os-storage',
      partialize: (state) => ({
        headers: state.headers,
        rows: state.rows,
        sheetTitle: state.sheetTitle,
        source: state.source,
        schema: state.schema,
        records: state.records,
        suggestions: state.suggestions,
        activeView: state.activeView,
        showUploader: state.showUploader,
        kanbanBoard: state.kanbanBoard,
        tableSort: state.tableSort,
        activeFilters: state.activeFilters,
      })
    }
  ));
