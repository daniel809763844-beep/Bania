/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Ticket, Play, UserSession } from '../types';
import { audioUtils } from '../utils/audio';
import { Search, Printer, Copy, Trash2, ChevronDown, ChevronUp, Calendar, Filter } from 'lucide-react';

interface HistorialProps {
  tickets: Ticket[];
  onCancelTicket: (ticketId: string) => void;
  onCopyTicketToCart: (plays: Play[]) => void;
  onReprintTicket: (ticket: Ticket) => void;
  addToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  activeUser: UserSession | null;
  users: UserSession[];
}

export function Historial({ tickets, onCancelTicket, onCopyTicketToCart, onReprintTicket, addToast, activeUser, users }: HistorialProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLottery, setFilterLottery] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Scope tickets based on who is logged in
  const scopedTickets = tickets.filter(t => {
    if (!activeUser) return false;
    
    // Super user sees all tickets
    if (activeUser.role === 'superuser') return true;
    
    // Admin sees only their own or their sub-sellers' tickets
    if (activeUser.role === 'admin') {
      if (t.seller === activeUser.username) return true;
      const sellerProfile = users.find(u => u.username === t.seller);
      return sellerProfile && sellerProfile.parentId === activeUser.username;
    }
    
    // Vendor (user) sees only their own tickets
    return t.seller === activeUser.username;
  });

  // Track expanded tickets list
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);

  // Track selected ticket IDs for repeating multiple tickets
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const activeIds = filteredTickets.filter(t => !t.isCanceled).map(t => t.id);
      setSelectedTicketIds(activeIds);
    } else {
      setSelectedTicketIds([]);
    }
  };

  const handleCopySelected = () => {
    const activeSelected = scopedTickets.filter(t => selectedTicketIds.includes(t.id) && !t.isCanceled);
    if (activeSelected.length === 0) {
      addToast('No hay tickets activos seleccionados para repetir', 'warning');
      audioUtils.playError();
      return;
    }

    const allPlays: Play[] = [];
    activeSelected.forEach(tkt => {
      tkt.plays.forEach(p => {
        allPlays.push({
          ...p,
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`
        });
      });
    });

    onCopyTicketToCart(allPlays);
    setSelectedTicketIds([]);
  };

  // Search filter execution matching scopedTickets instead of raw tickets list
  const filteredTickets = scopedTickets.filter(tkt => {
    // 1. Text Search matching ticket ID, seller, or played number
    const matchesQuery = searchQuery === '' || 
      tkt.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tkt.seller.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tkt.plays.some(p => p.number.includes(searchQuery) || p.lotteryName.toLowerCase().includes(searchQuery.toLowerCase()));

    // 2. Lottery identifier match
    const matchesLottery = filterLottery === '' ||
      tkt.plays.some(p => p.lotteryId === filterLottery);

    // 3. Simple specific date match
    const matchesDate = filterDate === '' || tkt.date === filterDate;

    return matchesQuery && matchesLottery && matchesDate;
  });

  const toggleExpand = (id: string) => {
    setExpandedTicketId(prev => (prev === id ? null : id));
  };

  const handleCopy = (tkt: Ticket) => {
    if (tkt.isCanceled) {
      addToast('No puede copiar las jugadas de un ticket cancelado', 'warning');
      audioUtils.playError();
      return;
    }
    // Deep clone plays to strip original specific IDs so they don't clash
    const duplicatedPlays = tkt.plays.map(p => ({
      ...p,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`
    }));
    onCopyTicketToCart(duplicatedPlays);
    addToast(`Cargadas ${duplicatedPlays.length} jugadas de ${tkt.id} al registro de ventas`, 'success');
  };

  const handleCancelClick = (ticketId: string) => {
    if (confirm(`¿Está seguro de que desea cancelar el ticket ${ticketId}? Esta acción es irreversible y anulará el total vendido para los cuadres.`)) {
      onCancelTicket(ticketId);
    }
  };

  const formatRD = (amount: number) => {
    return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', minimumFractionDigits: 0 }).format(amount);
  };

  // Get distinct lotteries list in history to populate filters
  const uniqueLotteries = Array.from(
    new Map(tickets.flatMap(t => t.plays).map(p => [p.lotteryId, p.lotteryName])).entries()
  );

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
      <h4 className="text-zinc-900 dark:text-white font-bold text-lg mb-4 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-violet-600"></span>
        Historial de Tickets Emitidos
      </h4>

      {/* FILTER SEARCH RIG */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6 p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200/50 dark:border-zinc-800/80">
        <div className="md:col-span-6 relative">
          <span className="absolute left-3 top-3 text-zinc-400">
            <Search className="w-5 h-5" />
          </span>
          <input
            type="text"
            placeholder="Buscar ID ticket, Nº jugado, lotería o cajero..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-zinc-805 border border-zinc-200 dark:border-zinc-750 pl-10 pr-4 py-2 text-sm rounded-xl text-zinc-700 dark:text-zinc-200 focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        <div className="md:col-span-3 relative">
          <span className="absolute left-3 top-3 text-zinc-400">
            <Filter className="w-4 h-4" />
          </span>
          <select
            value={filterLottery}
            onChange={(e) => setFilterLottery(e.target.value)}
            className="w-full bg-white dark:bg-zinc-805 border border-zinc-200 dark:border-zinc-750 pl-9 pr-3 py-2 text-sm rounded-xl text-zinc-700 dark:text-zinc-200 focus:ring-2 focus:ring-blue-500 font-medium appearance-none"
          >
            <option value="">Todos los sorteos</option>
            {uniqueLotteries.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 relative">
          <span className="absolute left-3 top-3 text-zinc-400">
            <Calendar className="w-4 h-4" />
          </span>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="w-full bg-white dark:bg-zinc-805 border border-zinc-200 dark:border-zinc-750 pl-9 pr-3 py-2 text-sm rounded-xl text-zinc-700 dark:text-zinc-200 focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>
      </div>

      {/* TICKETS GRID/TABLE */}
      {filteredTickets.length === 0 ? (
        <div className="text-center py-12 text-zinc-400 dark:text-zinc-500 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">
          <p className="font-semibold text-base mb-1">No se encontraron tickets</p>
          <p className="text-xs">Pruebe limpiando o reajustando los filtros del buscador.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* SELECTION ACTIONS TOOLBAR */}
          <div className="flex flex-wrap items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/60 dark:border-zinc-800 rounded-xl gap-3 text-xs">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-zinc-700 dark:text-zinc-350 select-none">
                <input
                  type="checkbox"
                  checked={filteredTickets.filter(t => !t.isCanceled).length > 0 && filteredTickets.filter(t => !t.isCanceled).every(t => selectedTicketIds.includes(t.id))}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-zinc-300 dark:border-zinc-750 cursor-pointer"
                />
                Seleccionar todos los activos ({filteredTickets.filter(t => !t.isCanceled).length})
              </label>
              
              {selectedTicketIds.length > 0 && (
                <span className="font-mono bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-extrabold px-2 py-0.5 rounded text-[10px] uppercase">
                  {selectedTicketIds.length} Seleccionados
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {selectedTicketIds.length > 0 && (
                <>
                  <button
                    onClick={handleCopySelected}
                    className="bg-emerald-600 hover:bg-emerald-700 font-bold text-white py-1.5 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all text-xs shadow-xs"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Repetir Seleccionados ({selectedTicketIds.length})
                  </button>
                  <button
                    onClick={() => setSelectedTicketIds([])}
                    className="bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-350 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold py-1.5 px-3 rounded-lg cursor-pointer transition-colors text-xs"
                  >
                    Limpiar
                  </button>
                </>
              )}
            </div>
          </div>

          {filteredTickets.map(tkt => {
            const isExpanded = expandedTicketId === tkt.id;
            return (
              <div
                key={tkt.id}
                className={`border rounded-2xl transition-all overflow-hidden ${
                  tkt.isCanceled
                    ? 'border-red-100 bg-red-50/20 dark:border-red-950/20 dark:bg-red-950/5'
                    : isExpanded
                    ? 'border-blue-200 dark:border-blue-900 shadow-md bg-zinc-50/30'
                    : 'border-zinc-100 dark:border-zinc-800/80 hover:border-zinc-200 dark:hover:border-zinc-700 hover:shadow-sm bg-white dark:bg-zinc-900/50'
                }`}
              >
                {/* Header row summaries */}
                <div
                  onClick={() => toggleExpand(tkt.id)}
                  className="flex flex-wrap items-center justify-between p-4 cursor-pointer gap-3"
                >
                  <div className="flex items-center gap-3">
                    {!tkt.isCanceled && (
                      <div onClick={(e) => e.stopPropagation()} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedTicketIds.includes(tkt.id)}
                          onChange={(e) => {
                            const isChecked = e.target.checked;
                            setSelectedTicketIds(prev => 
                              isChecked ? [...prev, tkt.id] : prev.filter(id => id !== tkt.id)
                            );
                          }}
                          className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-zinc-300 dark:border-zinc-700 cursor-pointer"
                        />
                      </div>
                    )}
                    <span className="font-bold text-zinc-800 dark:text-white font-mono text-base">{tkt.id}</span>
                    <span className="text-xs text-zinc-500 font-mono">
                      {new Date(tkt.timestamp).toLocaleString('es-DO', { hour12: true, dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                    <span className={`text-[10px] font-black tracking-wide uppercase px-2 py-0.5 rounded-full ${
                      tkt.isCanceled
                        ? 'bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400'
                        : 'bg-emerald-105 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                    }`}>
                      {tkt.isCanceled ? 'Cancelado' : 'Activo'}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-zinc-400 font-medium">Total Ticket</p>
                      <p className="font-black text-lg font-mono text-zinc-900 dark:text-white">{formatRD(tkt.total)}</p>
                    </div>
                    <div>
                      {isExpanded ? <ChevronUp className="w-5 h-5 text-zinc-400" /> : <ChevronDown className="w-5 h-5 text-zinc-400" />}
                    </div>
                  </div>
                </div>

                {/* Expanded details segment view */}
                {isExpanded && (
                  <div className="border-t border-zinc-100 dark:border-zinc-800/80 p-4 bg-zinc-50/60 dark:bg-zinc-900/40">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Plays details */}
                      <div>
                        <h5 className="font-bold text-zinc-700 dark:text-zinc-300 text-xs uppercase tracking-wider mb-2.5">Detalle de Sorteos</h5>
                        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 overflow-hidden">
                          <table className="w-full text-xs text-left">
                            <thead>
                              <tr className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-400 border-b border-zinc-150 dark:border-zinc-800 uppercase font-mono font-bold text-[10px]">
                                <th className="p-2">Jugada</th>
                                <th className="p-2">Lotería</th>
                                <th className="p-2 text-right">Monto</th>
                              </tr>
                            </thead>
                            <tbody>
                              {tkt.plays.map(p => (
                                <tr key={p.id} className="border-b border-zinc-50 dark:border-zinc-800/40 text-zinc-800 dark:text-zinc-200">
                                  <td className="p-2 font-black font-mono text-base text-blue-600 dark:text-blue-400">{p.number}</td>
                                  <td className="p-2">
                                    <span className="font-bold">{p.lotteryAbbr}</span>
                                    <span className="ms-1.5 text-zinc-400">({p.lotteryName})</span>
                                  </td>
                                  <td className="p-2 text-right font-bold font-mono">{formatRD(p.value)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Cashier logs and individual ticket actions */}
                      <div className="flex flex-col justify-between">
                        <div>
                          <h5 className="font-bold text-zinc-700 dark:text-zinc-300 text-xs uppercase tracking-wider mb-2">Metadata</h5>
                          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 p-3 text-xs text-zinc-600 dark:text-zinc-400 flex flex-col gap-2">
                            <div className="flex justify-between">
                              <span>Registrado por:</span>
                              <span className="font-bold text-zinc-800 dark:text-zinc-200">{tkt.seller}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Sorteos Apostados:</span>
                              <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                {Array.from(new Set(tkt.plays.map(p => p.lotteryAbbr))).join(', ')}
                              </span>
                            </div>
                            {tkt.isCanceled && (
                              <div className="flex justify-between text-red-500">
                                <span>Cancelado el:</span>
                                <span className="font-bold font-mono">
                                  {new Date(tkt.canceledAt || '').toLocaleString('es-DO', { hour12: true })}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Control buttons */}
                        <div className="flex gap-2 mt-4 md:mt-2">
                          <button
                            onClick={() => onReprintTicket(tkt)}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors text-xs cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                            Reimprimir
                          </button>
                          
                          <button
                            onClick={() => handleCopy(tkt)}
                            className="flex-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors text-xs cursor-pointer"
                          >
                            <Copy className="w-4 h-4" />
                            Repetir Jugada
                          </button>

                          {!tkt.isCanceled && (
                            <button
                              onClick={() => handleCancelClick(tkt.id)}
                              className="flex-shrink-0 bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors text-xs cursor-pointer"
                              title="Anular Ticket"
                            >
                              <Trash2 className="w-4 h-4" />
                              Anular
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
