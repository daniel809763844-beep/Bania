/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Ticket } from '../types';
import { TrendingUp, Award, Calendar, DollarSign } from 'lucide-react';

interface DashboardProps {
  tickets: Ticket[];
  className?: string;
}

export function Dashboard({ tickets, className = '' }: DashboardProps) {
  // Helpers to check dates
  const todayStr = new Date().toISOString().split('T')[0];

  // Current date boundary details
  const today = new Date();
  
  // Weekly boundary
  const startOfWeek = new Date();
  startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday
  const startOfWeekStr = startOfWeek.toISOString().split('T')[0];

  // Monthly boundary
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth(); // 0-indexed
  const startOfMonthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`;

  // Filter active tickets (exclude canceled)
  const activeTickets = tickets.filter(t => !t.isCanceled);

  // Sales aggregates
  const todayTickets = activeTickets.filter(t => t.date === todayStr);
  const salesToday = todayTickets.reduce((sum, t) => sum + t.total, 0);

  const weeklyTickets = activeTickets.filter(t => t.date >= startOfWeekStr);
  const salesWeekly = weeklyTickets.reduce((sum, t) => sum + t.total, 0);

  const monthlyTickets = activeTickets.filter(t => t.date >= startOfMonthStr);
  const salesMonthly = monthlyTickets.reduce((sum, t) => sum + t.total, 0);

  // Benchmarks goals
  const GOAL_TODAY = 5000;
  const GOAL_TICKETS = 30;
  const GOAL_WEEKLY = 25000;
  const GOAL_MONTHLY = 100000;

  // Percentages capped at 100
  const pctToday = Math.min((salesToday / GOAL_TODAY) * 100, 100);
  const pctTickets = Math.min((todayTickets.length / GOAL_TICKETS) * 100, 100);
  const pctWeekly = Math.min((salesWeekly / GOAL_WEEKLY) * 100, 100);
  const pctMonthly = Math.min((salesMonthly / GOAL_MONTHLY) * 100, 100);

  const formatRD = (amount: number) => {
    return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', minimumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 ${className}`}>
      {/* CARD 1: Ventas de Hoy */}
      <div className="bg-gradient-to-br from-indigo-600 to-blue-600 rounded-xl p-4 text-white shadow-md select-none transition-all hover:scale-[1.01]">
        <div className="text-[10px] uppercase font-bold opacity-80 mb-1 tracking-wider flex justify-between">
          <span>Ventas de Hoy</span>
          <span className="font-mono text-[9px] bg-white/10 px-1.5 py-0.5 rounded">META {pctToday.toFixed(0)}%</span>
        </div>
        <div className="text-2xl font-black">{formatRD(salesToday)}</div>
        <div className="mt-3 w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
          <div className="bg-white h-full transition-all duration-500" style={{ width: `${pctToday}%` }}></div>
        </div>
      </div>

      {/* CARD 2: Tickets de Hoy */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-600 rounded-xl p-4 text-white shadow-md select-none transition-all hover:scale-[1.01]">
        <div className="text-[10px] uppercase font-bold opacity-80 mb-1 tracking-wider flex justify-between">
          <span>Tickets Emitidos</span>
          <span className="font-mono text-[9px] bg-white/10 px-1.5 py-0.5 rounded">META {pctTickets.toFixed(0)}%</span>
        </div>
        <div className="text-2xl font-black">{todayTickets.length} <span className="text-xs font-normal opacity-75">TKTs</span></div>
        <div className="mt-3 w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
          <div className="bg-white h-full transition-all duration-500" style={{ width: `${pctTickets}%` }}></div>
        </div>
      </div>

      {/* CARD 3: Ventas de la Semana */}
      <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-4 text-white shadow-md select-none transition-all hover:scale-[1.01]">
        <div className="text-[10px] uppercase font-bold opacity-80 mb-1 tracking-wider flex justify-between">
          <span>Ventas Semanales</span>
          <span className="font-mono text-[9px] bg-white/10 px-1.5 py-0.5 rounded">META {pctWeekly.toFixed(0)}%</span>
        </div>
        <div className="text-2xl font-black">{formatRD(salesWeekly)}</div>
        <div className="mt-3 w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
          <div className="bg-white h-full transition-all duration-500" style={{ width: `${pctWeekly}%` }}></div>
        </div>
      </div>

      {/* CARD 4: Ventas del Mes */}
      <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl p-4 text-white shadow-md select-none transition-all hover:scale-[1.01]">
        <div className="text-[10px] uppercase font-bold opacity-80 mb-1 tracking-wider flex justify-between">
          <span>Ventas Mensuales</span>
          <span className="font-mono text-[9px] bg-white/10 px-1.5 py-0.5 rounded">META {pctMonthly.toFixed(0)}%</span>
        </div>
        <div className="text-2xl font-black">{formatRD(salesMonthly)}</div>
        <div className="mt-3 w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
          <div className="bg-white h-full transition-all duration-500" style={{ width: `${pctMonthly}%` }}></div>
        </div>
      </div>
    </div>
  );
}
