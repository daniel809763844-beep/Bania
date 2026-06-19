/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Ticket, Play, UserSession } from '../types';
import { BarChart3, TrendingUp, Landmark, Flame } from 'lucide-react';

interface EstadisticasProps {
  tickets: Ticket[];
  activeUser: UserSession | null;
  users: UserSession[];
}

type PeriodType = 'Hoy' | 'Semana' | 'Mes' | 'Año';

export function Estadisticas({ tickets, activeUser, users }: EstadisticasProps) {
  const [period, setPeriod] = useState<PeriodType>('Semana');

  // Active user role scoping
  const isSeller = activeUser?.role === 'user';
  const myUsername = activeUser?.username || 'vendedor';

  // Find sub-sellers managed by this administrative parent
  const myManagedSellers = activeUser?.role === 'admin'
    ? users.filter(u => u.parentId === activeUser.username).map(u => u.username)
    : [];

  // State to filter by seller if user is Admin or Super
  const [selectedSeller, setSelectedSeller] = useState<string>('all');

  // List of all sellers found in tickets for filtering dropdown, filtered by permissions
  const uniqueSellers = Array.from(new Set(tickets.map(t => t.seller || 'vendedor'))).filter(s => {
    if (!activeUser) return false;
    if (activeUser.role === 'superuser') return true;
    if (activeUser.role === 'admin') {
      return s === activeUser.username || myManagedSellers.includes(s);
    }
    return s === activeUser.username;
  });

  // Filter only non-canceled tickets matching current seller (if seller) or selected seller, matching permissions
  const activeTickets = tickets.filter(t => {
    if (t.isCanceled) return false;

    if (activeUser?.role === 'user') {
      return (t.seller || 'vendedor') === myUsername;
    } else if (activeUser?.role === 'admin') {
      if (selectedSeller === 'all') {
        return (t.seller || 'vendedor') === activeUser.username || myManagedSellers.includes(t.seller);
      }
      return (t.seller || 'vendedor') === selectedSeller;
    } else {
      if (selectedSeller === 'all') return true;
      return (t.seller || 'vendedor') === selectedSeller;
    }
  });

  // Filter based on period choice
  const todayStr = new Date().toISOString().split('T')[0];
  const todayDate = new Date();

  const getFilteredTicketsForPeriod = () => {
    if (period === 'Hoy') {
      return activeTickets.filter(t => t.date === todayStr);
    }
    
    const boundaryDate = new Date();
    if (period === 'Semana') {
      boundaryDate.setDate(todayDate.getDate() - 7);
    } else if (period === 'Mes') {
      boundaryDate.setMonth(todayDate.getMonth() - 1);
    } else {
      boundaryDate.setFullYear(todayDate.getFullYear() - 1);
    }
    
    const boundaryStr = boundaryDate.toISOString().split('T')[0];
    return activeTickets.filter(t => t.date >= boundaryStr);
  };

  const periodTickets = getFilteredTicketsForPeriod();

  // 1. Line Chart aggregates - Sales by Date
  const groupSalesByDate = () => {
    const map: Record<string, number> = {};
    
    // Seed at least some days for visual continuity
    const daysCount = period === 'Hoy' ? 1 : period === 'Semana' ? 7 : period === 'Mes' ? 15 : 12;
    
    if (period === 'Hoy') {
      map[todayStr] = 0;
    } else {
      for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date();
        if (period === 'Año') {
          // Group by Month names instead
          d.setMonth(todayDate.getMonth() - i);
          const mKey = d.toLocaleString('es-DO', { month: 'short' });
          map[mKey] = 0;
        } else {
          d.setDate(todayDate.getDate() - i);
          const dKey = d.toISOString().split('T')[0];
          map[dKey] = 0;
        }
      }
    }

    // Accumulate actual numbers
    periodTickets.forEach(t => {
      let key = t.date;
      if (period === 'Año') {
        const tDate = new Date(t.date);
        key = tDate.toLocaleString('es-DO', { month: 'short' });
      }
      if (map[key] !== undefined) {
        map[key] += t.total;
      } else {
        map[key] = t.total;
      }
    });

    return Object.entries(map).map(([label, val]) => ({ label, value: val }));
  };

  const chartData = groupSalesByDate();
  const maxVal = Math.max(...chartData.map(d => d.value), 1000);

  // 2. Top 5 Numbers sold
  const getTopNumbers = () => {
    const map: Record<string, number> = {};
    periodTickets.flatMap(t => t.plays).forEach(p => {
      map[p.number] = (map[p.number] || 0) + p.value;
    });

    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([number, total]) => ({ number, total }));
  };

  // 3. Top 5 Lotteries matched
  const getTopLotteries = () => {
    const map: Record<string, { name: string; total: number }> = {};
    periodTickets.flatMap(t => t.plays).forEach(p => {
      if (!map[p.lotteryId]) {
        map[p.lotteryId] = { name: p.lotteryName, total: 0 };
      }
      map[p.lotteryId].total += p.value;
    });

    return Object.values(map)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  };

  const topNumbers = getTopNumbers();
  const topLotteries = getTopLotteries();

  // Max value references for percentage bars
  const maxNumberTotal = topNumbers[0]?.total || 100;
  const maxLotteryTotal = topLotteries[0]?.total || 100;

  const formatRD = (amount: number) => {
    return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', minimumFractionDigits: 0 }).format(amount);
  };

  // SVG Chart sizing geometries
  const width = 500;
  const height = 200;
  const paddingLeft = 60;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 40;

  const graphWidth = width - paddingLeft - paddingRight;
  const graphHeight = height - paddingTop - paddingBottom;

  // Map coordinate conversion functions
  const getX = (index: number) => {
    if (chartData.length <= 1) return paddingLeft + graphWidth / 2;
    return paddingLeft + (index / (chartData.length - 1)) * graphWidth;
  };

  const getY = (value: number) => {
    return height - paddingBottom - (value / maxVal) * graphHeight;
  };

  // Build SVG Path strings
  const buildPointsStr = () => {
    return chartData.map((d, i) => `${getX(i).toFixed(1)},${getY(d.value).toFixed(1)}`).join(' ');
  };

  const buildAreaPointsStr = () => {
    const points = buildPointsStr();
    if (!points) return '';
    const bottomY = height - paddingBottom;
    const startX = getX(0);
    const endX = getX(chartData.length - 1);
    return `${startX.toFixed(1)},${bottomY} ${points} ${endX.toFixed(1)},${bottomY}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT SECTION: Line Chart Graph (7 cols) */}
      <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-2 border-b border-zinc-100 dark:border-zinc-800">
          <h4 className="text-zinc-900 dark:text-white font-bold text-lg flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            Tendencia de Ventas
            {isSeller && (
              <span className="text-xs bg-zinc-100 dark:bg-zinc-800 font-bold font-mono py-0.5 px-2 text-zinc-500 rounded-full tracking-wider uppercase">
                Ventas De: {myUsername}
              </span>
            )}
          </h4>

          <div className="flex flex-wrap items-center gap-2">
            {!isSeller && (
              <select
                value={selectedSeller}
                onChange={(e) => setSelectedSeller(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs text-zinc-700 dark:text-zinc-250 font-bold outline-hidden mr-1 cursor-pointer"
              >
                <option value="all">Filtro: Todos</option>
                {uniqueSellers.map(s => (
                  <option key={s} value={s}>{s.toUpperCase()}</option>
                ))}
              </select>
            )}

            {/* Period selector tabs */}
            <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl gap-1">
              {(['Hoy', 'Semana', 'Mes', 'Año'] as PeriodType[]).map(per => (
                <button
                  key={per}
                  onClick={() => setPeriod(per)}
                  className={`py-1.5 px-3.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    period === per
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-white shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                  }`}
                >
                  {per}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SVG RENDER chart graphics */}
        <div className="flex-1 min-h-[220px] flex items-center justify-center p-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible select-none">
            {/* Gradients */}
            <defs>
              <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Grid Horizontal guide lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const gridY = getY(maxVal * ratio);
              return (
                <g key={idx}>
                  {/* Grid Line */}
                  <line
                    x1={paddingLeft}
                    y1={gridY}
                    x2={width - paddingRight}
                    y2={gridY}
                    className="stroke-zinc-100 dark:stroke-zinc-800/80 stroke-[1]"
                    strokeDasharray="4 4"
                  />
                  {/* Axis scale label */}
                  <text
                    x={paddingLeft - 8}
                    y={gridY + 3}
                    textAnchor="end"
                    className="fill-zinc-400 dark:fill-zinc-500 font-mono font-bold text-[9px]"
                  >
                    {formatRD(maxVal * ratio)}
                  </text>
                </g>
              );
            })}

            {/* Chart Area */}
            {chartData.length > 0 && (
              <>
                {/* Area under line */}
                <polygon
                  points={buildAreaPointsStr()}
                  fill="url(#chartGradient)"
                />

                {/* Primary Trend Line */}
                <polyline
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={buildPointsStr()}
                />

                {/* Nodes on nodes */}
                {chartData.map((d, i) => (
                  <circle
                    key={i}
                    cx={getX(i)}
                    cy={getY(d.value)}
                    r="4"
                    fill="#3b82f6"
                    className="stroke-white dark:stroke-zinc-900 stroke-[2] cursor-pointer hover:r-[6] transition-all"
                    title={`${d.label}: ${formatRD(d.value)}`}
                  />
                ))}
              </>
            )}

            {/* X-axis ticks timestamps */}
            {chartData.map((d, i) => {
              // Only render labels selectively if there are too many (e.g. Month picker)
              const showLabel = 
                chartData.length < 10 || 
                i === 0 || 
                i === chartData.length - 1 || 
                i === Math.floor(chartData.length / 2);

              if (!showLabel) return null;

              const labelText = period === 'Semana' 
                ? d.label.split('-')[2] // Show day only
                : d.label;

              return (
                <text
                  key={i}
                  x={getX(i)}
                  y={height - paddingBottom + 16}
                  textAnchor="middle"
                  className="fill-zinc-400 dark:fill-zinc-500 font-bold text-[10px]"
                >
                  {labelText}
                </text>
              );
            })}
          </svg>
        </div>

        {/* Dashboard sub info text */}
        <div className="p-3 bg-zinc-50  dark:bg-zinc-800/20 border border-zinc-150 dark:border-zinc-800 rounded-xl mt-4 flex items-center gap-3">
          <TrendingUp className="w-5 h-5 text-blue-500" />
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
            Este gráfico indica la tendencia de volumen vendido neto de la banca sumando jugadas de tipo Simple y Pale válidas (no canceladas). El intervalo activo cuenta con <strong className="text-zinc-800 dark:text-zinc-200">{periodTickets.length} tickets válidos</strong> registrados.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION: Ranked leaders lists (5 cols) */}
      <div className="lg:col-span-12 xl:col-span-5 flex flex-col gap-4">
        {/* TOP NUMBER CARD */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
          <h4 className="text-zinc-900 dark:text-white font-bold text-sm mb-4 flex items-center gap-2 uppercase tracking-wider pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <Flame className="w-4 h-4 text-amber-500" />
            Top 5 Números más Vendidos
          </h4>

          {topNumbers.length === 0 ? (
            <div className="text-center py-6 text-zinc-400 text-xs">No hay datos suficientes para rankear números</div>
          ) : (
            <div className="flex flex-col gap-3">
              {topNumbers.map((item, idx) => {
                const pct = (item.total / maxNumberTotal) * 100;
                return (
                  <div key={item.number} className="flex items-center gap-3">
                    <span className="w-6 text-center text-sm font-black text-zinc-300 font-mono">#{idx+1}</span>
                    <span className="w-12 text-center font-black font-mono text-base text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/25 p-1 rounded-xl border border-blue-100 dark:border-blue-900">{item.number}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs font-bold text-zinc-500 mb-1">
                        <span>Total apostado</span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">{formatRD(item.total)}</span>
                      </div>
                      <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* TOP LOTTERIES CARD */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
          <h4 className="text-zinc-900 dark:text-white font-bold text-sm mb-4 flex items-center gap-2 uppercase tracking-wider pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <Landmark className="w-4 h-4 text-emerald-500" />
            Top 5 Sorteos más Populares
          </h4>

          {topLotteries.length === 0 ? (
            <div className="text-center py-6 text-zinc-400 text-xs">No hay datos suficientes para rankear sorteos</div>
          ) : (
            <div className="flex flex-col gap-3">
              {topLotteries.map((item, idx) => {
                const pct = (item.total / maxLotteryTotal) * 100;
                return (
                  <div key={item.name} className="flex items-center gap-3">
                    <span className="w-6 text-center text-sm font-black text-zinc-300 font-mono">#{idx+1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                        <span className="truncate">{item.name}</span>
                        <span className="font-mono">{formatRD(item.total)}</span>
                      </div>
                      <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
