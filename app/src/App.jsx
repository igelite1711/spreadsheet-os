import React, { useEffect, useState } from 'react';
import { useStore } from './store/useStore.js';
import Header from './components/Header.jsx';
import Sidebar from './components/Sidebar.jsx';
import FileUploader from './components/FileUploader.jsx';
import TableView from './components/views/TableView.jsx';
import KanbanView from './components/views/KanbanView.jsx';
import DashboardView from './components/views/DashboardView.jsx';
import CRMView from './components/views/CRMView.jsx';
import InvoiceView from './components/views/InvoiceView.jsx';
import InventoryView from './components/views/InventoryView.jsx';
import RecordModal from './components/RecordModal.jsx';

import { Toaster } from 'sonner';

const VIEW_COMPONENTS = {
  table: TableView,
  kanban: KanbanView,
  dashboard: DashboardView,
  crm: CRMView,
  invoice: InvoiceView,
  inventory: InventoryView,
};

export default function App() {
  const { showUploader, activeView, selectedRecord } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Handle extension data import
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromExtension = params.get('source') === 'extension';

    if (fromExtension) {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.get(['sos_import'], (result) => {
          if (result.sos_import) {
            const { headers, rows, sheetTitle, source } = result.sos_import;
            useStore.getState().loadData(headers, rows, { title: sheetTitle, source });
            chrome.storage.local.remove(['sos_import']);
          }
        });
      }
    }
  }, []);

  // Close sidebar on window resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) setSidebarOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const ActiveView = activeView ? VIEW_COMPONENTS[activeView] : null;

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: 'var(--c-bg)' }}>
      <Toaster theme="dark" position="bottom-right" richColors toastOptions={{ style: { background: 'rgba(17,26,20,0.95)', border: '1px solid rgba(0,255,136,0.2)', color: '#fff' } }} />
      <Header onToggleSidebar={() => setSidebarOpen(o => !o)} sidebarOpen={sidebarOpen} />

      {showUploader ? (
        <main className="flex-1 overflow-auto bg-grid">
          <div
            style={{
              background: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(0,255,136,0.12) 0%, transparent 70%)',
              minHeight: '100%',
            }}
          >
            <FileUploader />
          </div>
        </main>
      ) : (
        <div className="flex flex-1 overflow-hidden relative">
          {/* Mobile backdrop */}
          {sidebarOpen && (
            <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
          )}
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <main className="flex-1 overflow-auto animate-fade-in">
            {ActiveView ? <ActiveView /> : <TableView />}
          </main>
        </div>
      )}

      {selectedRecord && <RecordModal />}
    </div>
  );
}
