/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Ticket, UserSession } from '../types';
import { FileText, Calendar, Trash2, ArrowUpRight, DollarSign, Wallet } from 'lucide-react';

interface CuadreProps {
  tickets: Ticket[];
  activeUser: UserSession | null;
  users: UserSession[];
}

export function Cuadre({ tickets, activeUser, users }: CuadreProps) {
  // Helpers for default date boundaries (Current Week by default)
  const today = new Date();
  const weekAgo = new Date();
  weekAgo.setDate(today.getDate() - 7);

  const defaultStart = weekAgo.toISOString().split('T')[0];
  const defaultEnd = today.toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);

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

  // Filter based on selected date ranges & selected seller, matching permissions
  const filteredTickets = tickets.filter(t => {
    const matchesDate = t.date >= startDate && t.date <= endDate;
    if (!matchesDate) return false;

    if (activeUser?.role === 'user') {
      // Sellers can only see their own tickets
      return (t.seller || 'vendedor') === myUsername;
    } else if (activeUser?.role === 'admin') {
      // Admins see their own sales plus their sub-sellers'
      if (selectedSeller === 'all') {
        return (t.seller || 'vendedor') === activeUser.username || myManagedSellers.includes(t.seller);
      }
      return (t.seller || 'vendedor') === selectedSeller;
    } else {
      // Super user sees all or filters by chosen seller
      if (selectedSeller === 'all') return true;
      return (t.seller || 'vendedor') === selectedSeller;
    }
  });

  // Calculate high level metrics
  const activeTkts = filteredTickets.filter(t => !t.isCanceled);
  const canceledTkts = filteredTickets.filter(t => t.isCanceled);

  const grossSales = filteredTickets.reduce((sum, t) => sum + t.total, 0); // Active + Canceled
  const netSales = activeTkts.reduce((sum, t) => sum + t.total, 0); // Active only
  const canceledAmount = canceledTkts.reduce((sum, t) => sum + t.total, 0);

  // Group day-by-day for detailed tabular ledger
  const dailyLedger: Record<string, {
    date: string;
    activeCount: number;
    activeTotal: number;
    canceledCount: number;
    canceledTotal: number;
  }> = {};

  // Initialize days inside interval to ensure we present dates even with zero sales
  const start = new Date(startDate);
  const end = new Date(endDate);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dayStr = d.toISOString().split('T')[0];
    dailyLedger[dayStr] = {
      date: dayStr,
      activeCount: 0,
      activeTotal: 0,
      canceledCount: 0,
      canceledTotal: 0
    };
  }

  // Populate data
  filteredTickets.forEach(tkt => {
    // If ticket was processed within range but some dates exceed generated ledger ranges, expand if needed
    if (!dailyLedger[tkt.date]) {
      dailyLedger[tkt.date] = {
        date: tkt.date,
        activeCount: 0,
        activeTotal: 0,
        canceledCount: 0,
        canceledTotal: 0
      };
    }

    if (tkt.isCanceled) {
      dailyLedger[tkt.date].canceledCount += 1;
      dailyLedger[tkt.date].canceledTotal += tkt.total;
    } else {
      dailyLedger[tkt.date].activeCount += 1;
      dailyLedger[tkt.date].activeTotal += tkt.total;
    }
  });

  // Sort daily logs descending (newest first)
  const sortedDays = Object.values(dailyLedger).sort((a, b) => b.date.localeCompare(a.date));

  const formatRD = (amount: number) => {
    return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', minimumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <h4 className="text-zinc-900 dark:text-white font-bold text-lg flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
          Resumen & Cuadre de Caja
          {isSeller && (
            <span className="text-xs bg-zinc-100 dark:bg-zinc-800 font-bold font-mono py-0.5 px-2 text-zinc-500 rounded-full tracking-wider uppercase">
              Solo Mi Usuario: {myUsername}
            </span>
          )}
        </h4>

        {/* Date Selector Filters */}
        <div className="flex flex-wrap items-center gap-2.5 p-2 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl">
          {!isSeller && (
            <>
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wide px-1.5">Vendedor:</span>
              <select
                value={selectedSeller}
                onChange={(e) => setSelectedSeller(e.target.value)}
                className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs text-zinc-700 dark:text-zinc-200 font-bold focus:ring-1 focus:ring-blue-500 mr-2 outline-hidden"
              >
                <option value="all">-- Todos --</option>
                {uniqueSellers.map(s => (
                  <option key={s} value={s}>{s.toUpperCase()}</option>
                ))}
              </select>
            </>
          )}

          <span className="text-xs font-bold text-zinc-500 uppercase tracking-wide px-1.5">Rango:</span>
          
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-700 dark:text-zinc-200 font-semibold focus:ring-1 focus:ring-blue-500"
          />
          <span className="text-zinc-400 font-bold text-xs">a</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-700 dark:text-zinc-200 font-semibold focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* METRIC GRIDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 bg-zinc-50/50 dark:bg-zinc-900/40 transition-shadow hover:shadow-sm">
          <div className="flex gap-2.5 items-center mb-1.5">
            <span className="p-1 px-1.5 bg-zinc-200/50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wide">Ventas Brutas</span>
          </div>
          <p className="font-extrabold text-xl font-mono text-zinc-800 dark:text-zinc-200">{formatRD(grossSales)}</p>
          <span className="text-[10px] text-zinc-400">Total apuestas procesadas</span>
        </div>

        <div className="border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 bg-emerald-50/20 dark:bg-emerald-950/5 transition-shadow hover:shadow-sm">
          <div className="flex gap-2.5 items-center mb-1.5">
            <span className="p-1 px-1.5 bg-emerald-100 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <Wallet className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">Ventas Netas</span>
          </div>
          <p className="font-extrabold text-2xl font-mono text-emerald-700 dark:text-emerald-400">{formatRD(netSales)}</p>
          <span className="text-[10px] text-emerald-500 font-semibold">Monto neto en caja</span>
        </div>

        <div className="border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 bg-zinc-50/50 dark:bg-zinc-900/40 transition-shadow hover:shadow-sm">
          <div className="flex gap-2.5 items-center mb-1.5">
            <span className="p-1 px-1.5 bg-zinc-200/50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-lg">
              <FileText className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wide">Tickets Válidos</span>
          </div>
          <p className="font-extrabold text-xl font-mono text-zinc-800 dark:text-zinc-200">{activeTkts.length} <span className="text-xs font-normal">items</span></p>
          <span className="text-[10px] text-zinc-400">Cuentas válidas aprobadas</span>
        </div>

        <div className="border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 bg-red-50/20 dark:bg-red-950/5 transition-shadow hover:shadow-sm">
          <div className="flex gap-2.5 items-center mb-1.5">
            <span className="p-1 px-1.5 bg-red-100 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wide">Tickets Anulados</span>
          </div>
          <p className="font-extrabold text-xl font-mono text-red-600 dark:text-red-400">{canceledTkts.length} <span className="text-xs font-normal">items</span></p>
          <span className="text-[10px] text-red-400 font-semibold">Devoluciones: {formatRD(canceledAmount)}</span>
        </div>
      </div>

      {/* DAILY LEDGER BREAKDOWNS */}
      <h5 className="font-bold text-zinc-800 dark:text-white text-sm mb-3">Desglose Detallado Día por Día</h5>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border border-zinc-100 dark:border-zinc-805 rounded-xl overflow-hidden">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-150 dark:border-zinc-800 text-zinc-500 uppercase text-[10px] font-mono font-bold">
              <th className="p-3">Fecha del Día</th>
              <th className="p-3 text-center">Tickets Activos</th>
              <th className="p-3 text-right">Venta Activa</th>
              <th className="p-3 text-center">Tickets Anulados</th>
              <th className="p-3 text-right">Reembolsos Anulado</th>
              <th className="p-3 text-right">Neto General</th>
            </tr>
          </thead>
          <tbody>
            {sortedDays.map(day => (
              <tr key={day.date} className="border-b border-zinc-50 dark:border-zinc-800/40 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/10 font-medium">
                <td className="p-3 font-mono font-bold text-zinc-600 dark:text-zinc-400">{day.date}</td>
                <td className="p-3 text-center font-semibold text-zinc-700 dark:text-zinc-300">{day.activeCount}</td>
                <td className="p-3 text-right font-mono font-semibold">{formatRD(day.activeTotal)}</td>
                <td className="p-3 text-center">
                  {day.canceledCount > 0 ? (
                    <span className="bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 px-2 py-0.5 rounded text-xs font-bold font-mono">
                      {day.canceledCount}
                    </span>
                  ) : '0'}
                </td>
                <td className="p-3 text-right font-mono text-red-500 text-xs">
                  {day.canceledTotal > 0 ? `- ${formatRD(day.canceledTotal)}` : 'RD$ 0'}
                </td>
                <td className="p-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatRD(day.activeTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
