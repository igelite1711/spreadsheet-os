import React, { useMemo, useState } from 'react';
import {
  DndContext, DragOverlay, PointerSensor, useSensor, useSensors,
  closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, User, DollarSign, Calendar } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { toKanbanData } from '../../utils/dataTransformer.js';
import { getStatusStyle, parseMoney } from '../../utils/columnDetector.js';
import { filterRecords } from '../../utils/dataTransformer.js';

export default function KanbanView() {
  const { records, schema, searchQuery, moveCard, setSelectedRecord } = useStore();
  const [activeCard, setActiveCard] = useState(null);

  const filteredRecords = useMemo(() => filterRecords(records, searchQuery), [records, searchQuery]);

  const kanbanData = useMemo(() => {
    const data = toKanbanData(filteredRecords, schema);
    return data;
  }, [filteredRecords, schema]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  if (!kanbanData) {
    return (
      <div className="flex flex-col items-center justify-center h-full" style={{ color: 'rgba(226,232,240,0.4)' }}>
        <div className="text-5xl mb-4">📋</div>
        <p className="font-display font-bold text-white text-lg mb-2">No status column detected</p>
        <p style={{ fontSize: '14px' }}>Kanban requires a column with status-like values (New, Active, Done, etc.)</p>
      </div>
    );
  }

  const { board, moneyCol } = kanbanData;

  const handleDragStart = (event) => {
    const { active } = event;
    // Find the card
    for (const col of board) {
      const card = col.cards.find(c => c.id === active.id);
      if (card) { setActiveCard(card); break; }
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveCard(null);
    if (!over) return;

    const fromCol = board.find(col => col.cards.some(c => c.id === active.id));
    const toColId = over.id; // column id
    const toCol = board.find(col => col.id === toColId) || board.find(col => col.cards.some(c => c.id === over.id));

    if (fromCol && toCol && fromCol.id !== toCol.id) {
      moveCard(active.id, fromCol.id, toCol.id);
    }
  };

  // Revenue totals per column
  const colRevenue = moneyCol ? board.reduce((acc, col) => {
    acc[col.id] = col.cards.reduce((sum, c) => sum + (c.amount || 0), 0);
    return acc;
  }, {}) : {};

  const totalCards = board.reduce((sum, col) => sum + col.cards.length, 0);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div
        className="flex items-center gap-4 px-5 py-3 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <h2 className="font-display font-bold text-white text-base">Kanban Board</h2>
        <span
          className="rounded-full px-2.5 py-0.5"
          style={{ background: 'rgba(107,184,255,0.1)', color: '#6BB8FF', fontSize: '11px', fontWeight: 700 }}
        >
          {totalCards} cards
        </span>
        <span style={{ fontSize: '12px', color: 'rgba(226,232,240,0.35)' }}>
          {board.length} columns
        </span>
        {moneyCol && (
          <span style={{ fontSize: '12px', color: 'rgba(226,232,240,0.35)' }}>
            • Showing {moneyCol.header}
          </span>
        )}
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div
            className="flex gap-3 h-full p-4"
            style={{ minWidth: `${board.length * 280 + 32}px` }}
          >
            {board.map(column => (
              <KanbanColumn
                key={column.id}
                column={column}
                revenue={colRevenue[column.id]}
                moneyCol={moneyCol}
                onCardClick={setSelectedRecord}
              />
            ))}
          </div>

          <DragOverlay>
            {activeCard && (
              <KanbanCard card={activeCard} moneyCol={moneyCol} isDragging />
            )}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}

function KanbanColumn({ column, revenue, moneyCol, onCardClick }) {
  const { id, title, cards } = column;
  const style = getStatusStyle(title);

  return (
    <div
      className="flex flex-col flex-shrink-0 rounded-xl"
      style={{
        width: 'min(270px, 85vw)',
        background: 'rgba(17,26,20,0.6)',
        border: '1px solid rgba(255,255,255,0.06)',
        maxHeight: '100%',
      }}
    >
      {/* Column Header */}
      <div
        className="flex items-center justify-between px-4 py-3 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center gap-2">
          <div
            className="rounded-full"
            style={{ width: 8, height: 8, background: style.text, opacity: 0.8 }}
          />
          <span className="font-display font-bold text-sm" style={{ color: style.text }}>
            {title}
          </span>
          <span
            className="rounded-full px-1.5 py-0.5 text-xs font-bold"
            style={{ background: `${style.bg}`, color: style.text, minWidth: 20, textAlign: 'center' }}
          >
            {cards.length}
          </span>
        </div>
        {moneyCol && revenue > 0 && (
          <span className="font-mono text-xs font-semibold" style={{ color: '#00FF88' }}>
            ${revenue.toLocaleString()}
          </span>
        )}
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
        <SortableContext items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>
          {cards.map(card => (
            <SortableCard key={card.id} card={card} moneyCol={moneyCol} onCardClick={onCardClick} />
          ))}
        </SortableContext>

        {cards.length === 0 && (
          <div
            className="flex flex-col items-center justify-center py-8 rounded-lg"
            style={{ border: '1px dashed rgba(255,255,255,0.06)', color: 'rgba(226,232,240,0.2)' }}
          >
            <p style={{ fontSize: '12px' }}>No cards</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SortableCard({ card, moneyCol, onCardClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <KanbanCard card={card} moneyCol={moneyCol} onCardClick={onCardClick} dragListeners={listeners} />
    </div>
  );
}

function KanbanCard({ card, moneyCol, onCardClick, dragListeners, isDragging }) {
  return (
    <div
      className="kanban-card rounded-lg"
      onClick={() => onCardClick && onCardClick(card.record)}
      style={{
        background: isDragging ? 'rgba(26,43,28,0.95)' : 'rgba(26,43,28,0.8)',
        border: '1px solid rgba(255,255,255,0.07)',
        padding: '12px',
        cursor: 'pointer',
        boxShadow: isDragging ? '0 16px 48px rgba(0,0,0,0.5)' : 'none',
      }}
    >
      <div className="flex items-start gap-2">
        <div
          className="drag-handle mt-0.5 flex-shrink-0"
          style={{ color: 'rgba(226,232,240,0.2)' }}
          {...dragListeners}
          onClick={e => e.stopPropagation()}
        >
          <GripVertical size={14} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm leading-snug mb-2 truncate">
            {card.title}
          </p>

          <div className="flex flex-col gap-1.5">
            {card.company && (
              <div className="flex items-center gap-1.5">
                <span style={{ fontSize: '10px', color: 'rgba(226,232,240,0.3)' }}>🏢</span>
                <span style={{ fontSize: '11px', color: 'rgba(226,232,240,0.5)' }}>{card.company}</span>
              </div>
            )}
            {card.email && (
              <div className="flex items-center gap-1.5">
                <span style={{ fontSize: '10px', color: 'rgba(226,232,240,0.3)' }}>✉</span>
                <span style={{ fontSize: '11px', color: '#6BB8FF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.email}</span>
              </div>
            )}
            {card.date && (
              <div className="flex items-center gap-1.5">
                <Calendar size={10} style={{ color: 'rgba(226,232,240,0.3)', flexShrink: 0 }} />
                <span style={{ fontSize: '11px', color: 'rgba(226,232,240,0.4)' }}>{card.date}</span>
              </div>
            )}
          </div>

          {moneyCol && card.amount > 0 && (
            <div
              className="mt-2 pt-2 flex items-center gap-1"
              style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
            >
              <DollarSign size={11} style={{ color: '#00FF88' }} />
              <span className="font-mono font-bold" style={{ color: '#00FF88', fontSize: '12px' }}>
                {card.amount.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
