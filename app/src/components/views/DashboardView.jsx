import React, { useMemo } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useStore } from '../../store/useStore.js';
import { toDashboardData } from '../../utils/dataTransformer.js';
import { filterRecords } from '../../utils/dataTransformer.js';
import { getStatusStyle } from '../../utils/columnDetector.js';

const CHART_COLORS = ['#00FF88', '#6BB8FF', '#FFD166', '#C084FC', '#00D4AA', '#FF6B6B'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2" style={{ background: '#1A2B1C', border: '1px solid rgba(0,255,136,0.2)' }}>
      {label && <p style={{ fontSize: '11px', color: 'rgba(226,232,240,0.4)', marginBottom: 4 }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ fontSize: '13px', color: p.color || '#00FF88', fontWeight: 600 }}>
          {typeof p.value === 'number' && p.value > 100
            ? `$${p.value.toLocaleString()}`
            : p.value?.toLocaleString()}
        </p>
      ))}
    </div>
  );
};

export default function DashboardView() {
  const { records, schema, searchQuery } = useStore();
  const filteredRecords = useMemo(() => filterRecords(records, searchQuery), [records, searchQuery]);

  const data = useMemo(() => toDashboardData(filteredRecords, schema), [filteredRecords, schema]);
  const { metrics, timeSeries, statusDist, topRecords } = data;

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-5 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-white text-xl">Dashboard</h2>
            <p style={{ fontSize: '13px', color: 'rgba(226,232,240,0.4)', marginTop: 2 }}>
              Auto-generated from {filteredRecords.length.toLocaleString()} records
            </p>
          </div>
        </div>

        {/* KPI Cards */}
        {metrics.length > 0 && (
          <div className="grid grid-cols-2 gap-3 kpi-grid" style={{ gridTemplateColumns: `repeat(${Math.min(metrics.length, 4)}, 1fr)` }}>
            {metrics.map((metric, i) => (
              <KPICard key={metric.label} metric={metric} index={i} total={filteredRecords.length} />
            ))}
          </div>
        )}

        {/* Charts Row */}
        <div className="grid gap-4 chart-grid" style={{ gridTemplateColumns: timeSeries ? '1fr 1fr' : '1fr' }}>
          {/* Time Series */}
          {timeSeries && timeSeries.length > 1 && (
            <div
              className="rounded-xl p-5"
              style={{ background: 'rgba(17,26,20,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <h3 className="font-display font-bold text-white text-sm mb-4">Revenue Over Time</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={timeSeries}>
                  <defs>
                    <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00FF88" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#00FF88" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="date" tick={{ fill: 'rgba(226,232,240,0.3)', fontSize: 10 }} />
                  <YAxis tick={{ fill: 'rgba(226,232,240,0.3)', fontSize: 10 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="value" stroke="#00FF88" strokeWidth={2} fill="url(#greenGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Status Distribution */}
          {statusDist && statusDist.length > 0 && (
            <div
              className="rounded-xl p-5"
              style={{ background: 'rgba(17,26,20,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <h3 className="font-display font-bold text-white text-sm mb-4">Distribution by Status</h3>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={180}>
                  <PieChart>
                    <Pie
                      data={statusDist}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusDist.map((entry, index) => {
                        const style = getStatusStyle(entry.name);
                        return <Cell key={entry.name} fill={style.text} opacity={0.85} />;
                      })}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-col gap-2 flex-1">
                  {statusDist.map((entry, i) => {
                    const style = getStatusStyle(entry.name);
                    const pct = Math.round((entry.value / filteredRecords.length) * 100);
                    return (
                      <div key={entry.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="rounded-full" style={{ width: 7, height: 7, background: style.text }} />
                          <span style={{ fontSize: '11px', color: 'rgba(226,232,240,0.7)' }}>{entry.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span style={{ fontSize: '11px', fontWeight: 600, color: style.text }}>{entry.value}</span>
                          <span style={{ fontSize: '10px', color: 'rgba(226,232,240,0.3)' }}>{pct}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top Records */}
        {topRecords && topRecords.length > 0 && (
          <div
            className="rounded-xl p-5"
            style={{ background: 'rgba(17,26,20,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <h3 className="font-display font-bold text-white text-sm mb-4">Top Records by Value</h3>
            <div className="flex flex-col gap-2">
              {topRecords.map((item, i) => {
                const maxVal = topRecords[0].value;
                const pct = maxVal > 0 ? (item.value / maxVal) * 100 : 0;
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span
                      className="font-mono flex-shrink-0"
                      style={{ fontSize: '11px', color: 'rgba(226,232,240,0.3)', width: 16, textAlign: 'right' }}
                    >
                      {i + 1}
                    </span>
                    <span className="text-sm text-white flex-shrink-0" style={{ width: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </span>
                    <div
                      className="flex-1 rounded-full overflow-hidden"
                      style={{ height: 6, background: 'rgba(255,255,255,0.06)' }}
                    >
                      <div
                        className="rounded-full"
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, #00FF88, #00D4AA)`,
                          transition: 'width 0.5s ease',
                        }}
                      />
                    </div>
                    <span className="font-mono font-bold flex-shrink-0" style={{ fontSize: '13px', color: '#00FF88', width: 80, textAlign: 'right' }}>
                      ${item.value.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Column Chart for multiple number cols */}
        {metrics.length > 1 && (
          <div
            className="rounded-xl p-5"
            style={{ background: 'rgba(17,26,20,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <h3 className="font-display font-bold text-white text-sm mb-4">Metrics Comparison</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={metrics.map(m => ({ name: m.label, total: m.total, avg: Math.round(m.avg) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(226,232,240,0.4)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'rgba(226,232,240,0.4)', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" fill="#00FF88" radius={[4, 4, 0, 0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

function KPICard({ metric, index, total }) {
  const colors = ['#00FF88', '#6BB8FF', '#FFD166', '#C084FC'];
  const color = colors[index % colors.length];

  const fmt = (n) => {
    if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `$${(n / 1000).toFixed(1)}K`;
    return metric.type === 'money' ? `$${n.toFixed(0)}` : n.toFixed(0);
  };

  return (
    <div
      className="rounded-xl p-5"
      style={{
        background: 'rgba(17,26,20,0.7)',
        border: `1px solid rgba(${color === '#00FF88' ? '0,255,136' : color === '#6BB8FF' ? '107,184,255' : color === '#FFD166' ? '255,209,102' : '192,132,252'}, 0.12)`,
      }}
    >
      <p style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(226,232,240,0.4)', marginBottom: 8 }}>
        {metric.label}
      </p>
      <p className="font-display font-extrabold" style={{ fontSize: '28px', color, letterSpacing: '-0.02em', lineHeight: 1 }}>
        {fmt(metric.total)}
      </p>
      <p style={{ fontSize: '12px', color: 'rgba(226,232,240,0.35)', marginTop: 6 }}>
        avg {fmt(metric.avg)} · max {fmt(metric.max)}
      </p>
    </div>
  );
}
