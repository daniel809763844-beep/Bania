/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { LoteríaConfig, Play, PlayType, SystemConfig } from '../types';
import { audioUtils } from '../utils/audio';
import { Plus, Trash2, Printer, Save, FolderOpen, RotateCcw, AlertTriangle, CheckCircle, HelpCircle, Keyboard, Coins } from 'lucide-react';

interface VenderProps {
  loterias: LoteríaConfig[];
  config: SystemConfig;
  onTicketSold: (plays: Play[]) => void;
  activeUser: { name: string; role: string } | null;
  addToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  playsToImport: { plays: Play[]; timestamp: number } | null;
  onClearImport: () => void;
}

// Global variable to persist across unmount/remount (e.g. tab switches)
let globalLastProcessedTimestamp: number | null = null;

export function Vender({ loterias, config, onTicketSold, activeUser, addToast, playsToImport, onClearImport }: VenderProps) {
  // Input fields
  const [num1, setNum1] = useState('');
  const [betValue, setBetValue] = useState(String(config.defaultBet));
  
  // Detect touch screens / mobile devices to suppress on-screen phone keyboard popups
  const isMobile = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  
  // Multiple lottery choices
  const [selectedLotIds, setSelectedLotIds] = useState<string[]>([]);
  const [isLotDropdownOpen, setIsLotDropdownOpen] = useState(false);
  
  // Registration listings (Cart)
  const [cart, setCart] = useState<Play[]>(() => {
    const saved = localStorage.getItem('lottery_selling_cart');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });
  
  // Virtual Keyboard Active Field Target
  const [activeField, setActiveField] = useState<'jugada' | 'monto'>('jugada');
  
  // Focus elements
  const num1Ref = useRef<HTMLInputElement>(null);
  const betRef = useRef<HTMLInputElement>(null);

  // Long press timer refs for backspace/clear
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressActiveRef = useRef<boolean>(false);

  const handleBackspacePressStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    isLongPressActiveRef.current = false;
    longPressTimeoutRef.current = setTimeout(() => {
      isLongPressActiveRef.current = true;
      setNum1('');
      setBetValue('');
      setActiveField('jugada');
      num1Ref.current?.focus();
      addToast('Campos vaciados completamente', 'info');
      audioUtils.playBeep(330, 0.08);
    }, 600); // 600ms hold
  };

  const handleBackspacePressEnd = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    if (!isLongPressActiveRef.current) {
      // Normal click: delete character
      audioUtils.playBeep(440, 0.04);
      if (activeField === 'jugada') {
        setNum1(prev => prev.slice(0, -1));
      } else {
        setBetValue(prev => prev.slice(0, -1));
      }
    }
    isLongPressActiveRef.current = false;
  };

  // Parse raw input number in real time to deduce standard value & type
  const getParsedNumberInfo = (value: string) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length === 0) {
      return { isValid: false, number: '', type: 'Simple' as PlayType, display: '' };
    }
    if (clean.length === 1) {
      const num = clean.padStart(2, '0');
      return { isValid: true, number: num, type: 'Simple' as PlayType, display: `${num} (Simple)` };
    }
    if (clean.length === 2) {
      return { isValid: true, number: clean, type: 'Simple' as PlayType, display: `${clean} (Simple)` };
    }
    if (clean.length === 3) {
      const n1 = '0' + clean[0];
      const n2 = clean.substring(1);
      const parsedNum = `${n1}-${n2}`;
      return { isValid: true, number: parsedNum, type: 'Pale' as PlayType, display: `${parsedNum} (Palé)` };
    }
    if (clean.length === 4) {
      const n1 = clean.substring(0, 2);
      const n2 = clean.substring(2);
      const parsedNum = `${n1}-${n2}`;
      return { isValid: true, number: parsedNum, type: 'Pale' as PlayType, display: `${parsedNum} (Palé)` };
    }
    if (clean.length === 5) {
      const n1 = '0' + clean[0];
      const n2 = clean.substring(1, 3);
      const n3 = clean.substring(3);
      const parsedNum = `${n1}-${n2}-${n3}`;
      return { isValid: true, number: parsedNum, type: 'Tripleta' as PlayType, display: `${parsedNum} (Tripleta)` };
    }
    if (clean.length === 6) {
      const n1 = clean.substring(0, 2);
      const n2 = clean.substring(2, 4);
      const n3 = clean.substring(4);
      const parsedNum = `${n1}-${n2}-${n3}`;
      return { isValid: true, number: parsedNum, type: 'Tripleta' as PlayType, display: `${parsedNum} (Tripleta)` };
    }
    return { isValid: false, number: '', type: 'Simple' as PlayType, display: '' };
  };

  const playType = getParsedNumberInfo(num1).type;

  const getCurrentPlayType = () => {
    return getParsedNumberInfo(num1).type;
  };

  // Auto focus input on mount
  useEffect(() => {
    num1Ref.current?.focus();
  }, []);

  // Update default bet when config changes
  useEffect(() => {
    setBetValue(String(config.defaultBet));
  }, [config.defaultBet]);

  // Handle number input (digits only up to 6 digits)
  const handleNum1Change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setNum1(val);
    if (val.length === 6) {
      betRef.current?.focus();
    }
  };

  const handleNum1KeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const info = getParsedNumberInfo(num1);
      if (info.isValid) {
        betRef.current?.focus();
      } else {
        addToast('Ingrese un número (1-2 dígitos), palé (3-4 dígitos) o tripleta (5-6 dígitos) válido', 'error');
        audioUtils.playError();
      }
    }
  };

  const handleBetKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddPlay();
    }
  };

  // Auto-save selling cart to localStorage to persist across tab switches
  useEffect(() => {
    localStorage.setItem('lottery_selling_cart', JSON.stringify(cart));
  }, [cart]);

  // Check if a lottery's time has closed
  const isLotteryClosed = (lot: LoteríaConfig): boolean => {
    const [cHours, cMinutes] = lot.closingTime.split(':').map(Number);
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();

    if (currentHours > cHours) return true;
    if (currentHours === cHours) return currentMinutes >= cMinutes;
    return false;
  };

  // Listen for imported plays to APPEND them directly to the active selling Cart
  useEffect(() => {
    if (playsToImport && playsToImport.timestamp !== globalLastProcessedTimestamp) {
      globalLastProcessedTimestamp = playsToImport.timestamp;
      const loadedPlays: Play[] = [];
      let hadExpired = false;

      for (const p of playsToImport.plays) {
        const lot = loterias.find(l => l.id === p.lotteryId);
        if (lot && !isLotteryClosed(lot)) {
          // Generate a new id to avoid duplicate key issues in React lists
          const newPlay: Play = {
            ...p,
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`
          };
          loadedPlays.push(newPlay);
        } else {
          hadExpired = true;
        }
      }

      if (loadedPlays.length > 0) {
        setCart(prevCart => {
          const updated = [...prevCart, ...loadedPlays];
          localStorage.setItem('lottery_selling_cart', JSON.stringify(updated));
          return updated;
        });
        addToast(`Se agregaron ${loadedPlays.length} jugadas al ticket actual.`, 'success');
        audioUtils.playSuccess();
        if (hadExpired) {
          addToast('Se omitieron algunas jugadas de loterías que ya cerraron hoy.', 'warning');
        }
      } else {
        addToast('No se cargaron jugadas (todas las loterías de las jugadas ya cerraron por hoy).', 'error');
        audioUtils.playError();
      }
      onClearImport();
    }
  }, [playsToImport, loterias]);

  // Get cumulative limit stats for a number in a lottery today
  const getLotteryLimitStats = (lotId: string, number: string): { limit: number; sold: number; left: number; percent: number } => {
    if (!number) return { limit: 0, sold: 0, left: 0, percent: 0 };
    const todayStr = new Date().toISOString().split('T')[0];
    const currentType = getCurrentPlayType();
    const maxLimit = currentType === 'Simple'
      ? config.limitSimple
      : currentType === 'Pale'
      ? config.limitPale
      : (config.limitTripleta ?? 50000);
    
    const soldKey = `limit-sold_${todayStr}_${lotId}_${number}`;
    const soldVal = Number(localStorage.getItem(soldKey) || 0);
    const leftVal = Math.max(0, maxLimit - soldVal);
    const percent = Math.min((soldVal / maxLimit) * 100, 100);

    return {
      limit: maxLimit,
      sold: soldVal,
      left: leftVal,
      percent
    };
  };

  // Calculate limits display info for current input number across selected lotteries
  const getCurrentNumber = () => {
    const info = getParsedNumberInfo(num1);
    return info.number;
  };

  const getCombinedLimitsDisplay = () => {
    const num = getCurrentNumber();
    if (!num) return null;

    const currentType = getCurrentPlayType();
    const requiredLength = currentType === 'Simple' ? 2 : currentType === 'Pale' ? 5 : 8;
    if (num.length < requiredLength) return null;

    if (selectedLotIds.length === 0) {
      return { status: 'none', text: 'Seleccione loterías para ver disponibilidad de límites' };
    }

    let highestPercent = 0;
    let minLeft = Infinity;
    const details = [];

    for (const id of selectedLotIds) {
      const lot = loterias.find(l => l.id === id);
      if (!lot) continue;
      const stats = getLotteryLimitStats(id, num);
      highestPercent = Math.max(highestPercent, stats.percent);
      minLeft = Math.min(minLeft, stats.left);
      details.push({ name: lot.name, abbr: lot.abbreviation, ...stats });
    }

    if (minLeft === 0) {
      return { status: 'exceeded', text: `Límite Excedido en loterías seleccionadas.`, details };
    } else if (highestPercent >= 70) {
      return { status: 'warning', text: `Cerca del Límite (menos de 30% disponible). Restan RD$ ${minLeft}`, details };
    } else {
      return { status: 'available', text: `Disponible. El menor saldo disponible es RD$ ${minLeft}`, details };
    }
  };

  // Add play(s) to current cart
  const handleAddPlay = () => {
    const info = getParsedNumberInfo(num1);
    const val = Number(betValue);

    // Validations
    if (!info.isValid) {
      audioUtils.playError();
      addToast('Ingrese un número (1-2 dígitos), palé (3-4 dígitos) o tripleta (5-6 dígitos) válido', 'error');
      num1Ref.current?.focus();
      return;
    }

    const num = info.number;
    const currentType = info.type;

    if (!val || val <= 0) {
      audioUtils.playError();
      addToast('Ingrese un monto de jugada válido mayor a RD$ 0', 'error');
      betRef.current?.focus();
      return;
    }

    if (selectedLotIds.length === 0) {
      audioUtils.playError();
      addToast('Debe seleccionar al menos una lotería para apostar', 'error');
      setIsLotDropdownOpen(true);
      return;
    }

    // Safety checks for closed lotteries and limits for each selected lottery
    const validPlays: Play[] = [];
    let hasClosedError = false;
    let hasLimitError = false;

    // Use currentType to check limit for each lottery
    const maxLimit = currentType === 'Simple'
      ? config.limitSimple
      : currentType === 'Pale'
      ? config.limitPale
      : (config.limitTripleta ?? 50000);

    for (const lotId of selectedLotIds) {
      const lot = loterias.find(l => l.id === lotId);
      if (!lot) continue;

      // 1. Check time closing
      if (isLotteryClosed(lot)) {
        hasClosedError = true;
        addToast(`La lotería ${lot.name} ya cerró sus sorteos hoy`, 'error');
        continue;
      }

      // 2. Check limits availability
      // Get cumulative limit stats using currentType
      const soldKey = `limit-sold_${new Date().toISOString().split('T')[0]}_${lotId}_${num}`;
      const soldVal = Number(localStorage.getItem(soldKey) || 0);
      
      // Include what's already placed in local active cart for this exact number and lottery
      const cartPendingAmount = cart
        .filter(p => p.number === num && p.lotteryId === lotId)
        .reduce((sum, p) => sum + p.value, 0);

      const totalProposedAmount = soldVal + cartPendingAmount + val;

      if (totalProposedAmount > maxLimit) {
        hasLimitError = true;
        const availableAmount = Math.max(0, maxLimit - (soldVal + cartPendingAmount));
        addToast(`Límite superado en ${lot.name}. Disponible: RD$ ${availableAmount}`, 'error');
        continue;
      }

      validPlays.push({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        number: num,
        lotteryId: lotId,
        lotteryName: lot.name,
        lotteryAbbr: lot.abbreviation,
        value: val,
        type: currentType
      });
    }

    if (validPlays.length > 0) {
      setCart(prev => [...prev, ...validPlays]);
      audioUtils.playAdd();
      addToast(`Agregado: ${num} en ${validPlays.length} lotería(s)`, 'success');
      
      // Cleanup number input
      setNum1('');
      num1Ref.current?.focus();
    } else {
      audioUtils.playError();
    }
  };

  // Virtual keyboard press actions
  const handleVirtualKeyPress = (key: string) => {
    audioUtils.playBeep(440, 0.05);
    if (key === 'BACK') {
      if (activeField === 'jugada') {
        setNum1(prev => prev.slice(0, -1));
      } else {
        setBetValue(prev => prev.slice(0, -1));
      }
    } else if (key === 'CLEAR') {
      if (activeField === 'jugada') {
        setNum1('');
      } else {
        setBetValue('');
      }
    } else if (key === 'ADD') {
      handleAddPlay();
    } else {
      // It's a digit 0-9
      if (activeField === 'jugada') {
        const val = (num1 + key).replace(/\D/g, '').slice(0, 6);
        setNum1(val);
        if (val.length === 6) {
          setActiveField('monto');
          betRef.current?.focus();
        }
      } else {
        const val = (betValue + key).replace(/\D/g, '');
        setBetValue(val);
      }
    }
  };

  const handleAddPresetValue = (value: number) => {
    audioUtils.playBeep(520, 0.06);
    setActiveField('monto');
    setBetValue(prev => {
      const current = Number(prev) || 0;
      return String(current + value);
    });
    betRef.current?.focus();
  };

  // Toggle lottery selection inside custom checkdropdown
  const toggleLot = (lotId: string) => {
    const lot = loterias.find(l => l.id === lotId);
    if (lot && isLotteryClosed(lot)) {
      addToast(`La lotería ${lot.name} está cerrada y no se puede seleccionar.`, 'warning');
      return;
    }
    setSelectedLotIds(prev => 
      prev.includes(lotId) ? prev.filter(id => id !== lotId) : [...prev, lotId]
    );
  };

  // Clear all selected lotteries
  const handleClearLotteries = () => {
    setSelectedLotIds([]);
  };

  // Select all active open lotteries
  const handleSelectAllLots = () => {
    const openLots = loterias.filter(l => !isLotteryClosed(l)).map(l => l.id);
    setSelectedLotIds(openLots);
    addToast('Seleccionadas todas las loterías abiertas', 'info');
  };

  // Delete item from Cartesian List
  const handleRemoveItem = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
    audioUtils.playRemove();
  };

  // Clear current cart completely
  const handleClearCart = () => {
    setCart([]);
    audioUtils.playRemove();
    addToast('Lista de ticket vaciada', 'info');
  };

  // Save draft
  const handleSaveDraft = () => {
    if (cart.length === 0) {
      addToast('No hay jugadas en el carrito para guardar borrador', 'warning');
      return;
    }
    localStorage.setItem('lottery_draft_cart', JSON.stringify(cart));
    addToast('Borrador guardado correctamente', 'success');
    audioUtils.playSuccess();
  };

  // Load draft
  const handleLoadDraft = () => {
    const draft = localStorage.getItem('lottery_draft_cart');
    if (!draft) {
      addToast('No existen borradores guardados', 'info');
      return;
    }
    const parsedDraft = JSON.parse(draft) as Play[];
    // Verify times/limits upon loading
    const loadedCart: Play[] = [];
    let hadExpired = false;

    for (const p of parsedDraft) {
      const lot = loterias.find(l => l.id === p.lotteryId);
      if (lot && !isLotteryClosed(lot)) {
        loadedCart.push(p);
      } else {
        hadExpired = true;
      }
    }

    if (loadedCart.length > 0) {
      setCart(loadedCart);
      addToast('Borrador cargado correctamente', 'success');
      audioUtils.playSuccess();
      if (hadExpired) {
        addToast('Se omitieron jugadas de loterías cerradas hoy.', 'warning');
      }
    } else {
      addToast('Las jugadas del borrador corresponden a loterías ya cerradas.', 'error');
    }
  };

  // Complete transactions and mock receipt trigger print
  const handleCheckout = () => {
    if (cart.length === 0) {
      addToast('El ticket de venta está vacío', 'warning');
      return;
    }

    // Sell ticket trigger parent
    onTicketSold(cart);
    
    // Clear cart and triggers sounds
    setCart([]);
    setNum1('');
  };

  // Hotkeys setups
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Alt + N / Alt+n to add details
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleAddPlay();
      }
      // Alt + S / Alt+s to checkout
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleCheckout();
      }
      // F1 to select/focus Jugada
      if (e.key === 'F1') {
        e.preventDefault();
        setActiveField('jugada');
        num1Ref.current?.focus();
      }
      // F2 to select/focus Monto
      if (e.key === 'F2') {
        e.preventDefault();
        setActiveField('monto');
        betRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [num1, betValue, selectedLotIds, cart, playType]);

  const limitsDisplay = getCombinedLimitsDisplay();
  const cartTotal = cart.reduce((sum, p) => sum + p.value, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* COLUMN LEFT: Formulario de Jugada (5 cols) */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xl flex flex-col gap-5">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-zinc-800">
            <h4 className="text-slate-800 dark:text-white font-bold text-sm uppercase tracking-wide flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              Registrar Jugada
            </h4>
            <span className="text-[10px] font-bold text-slate-400">POS CONSOLE</span>
          </div>

          {/* Input Loterías Check dropdown */}
          <div className="relative" id="lottery-picker-container">
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-[11px] uppercase font-bold text-slate-400 dark:text-zinc-550">
                Selección de Sorteos
              </label>
              <button
                type="button"
                onClick={() => setIsLotDropdownOpen(!isLotDropdownOpen)}
                className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer uppercase font-mono bg-transparent border-0 font-bold"
              >
                {isLotDropdownOpen ? 'Cerrar Panel ×' : 'Editar Panel ✎'}
              </button>
            </div>
            
            <button
              type="button"
              onClick={() => setIsLotDropdownOpen(!isLotDropdownOpen)}
              className="w-full flex items-center justify-between bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-xs font-bold text-slate-700 dark:text-zinc-200 hover:border-slate-300 dark:hover:border-zinc-600 transition-colors cursor-pointer text-left"
            >
              <span className="truncate">
                {selectedLotIds.length === 0
                  ? 'Seleccionar Loterías...'
                  : `${selectedLotIds.length} sorteo(s) seleccionado(s)`}
              </span>
              <span className="text-slate-400">▼</span>
            </button>

            {/* Custom Drawer/Dropdown list */}
            {isLotDropdownOpen && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-805 rounded-xl shadow-2xl p-4 max-h-72 overflow-y-auto">
                <div className="flex gap-2 mb-3 pb-2 border-b border-slate-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={handleSelectAllLots}
                    className="flex-1 bg-slate-105 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-white text-xs py-1.5 rounded-lg transition-colors font-bold cursor-pointer border-0"
                  >
                    Abiertas
                  </button>
                  <button
                    type="button"
                    onClick={handleClearLotteries}
                    className="flex-1 bg-red-50 dark:bg-red-955/20 hover:bg-red-100 dark:hover:bg-red-900 text-red-650 dark:text-red-400 text-xs py-1.5 rounded-lg transition-colors font-bold cursor-pointer border-0"
                  >
                    Limpiar
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsLotDropdownOpen(false)}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded-lg transition-colors font-bold cursor-pointer border-0"
                  >
                    Listo
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  {loterias.map(lot => {
                    const closed = isLotteryClosed(lot);
                    return (
                      <label
                        key={lot.id}
                        className={`flex items-center gap-2.5 p-2 rounded-xl text-xs transition-colors cursor-pointer ${
                          closed 
                            ? 'opacity-40 line-through text-slate-400 dark:text-zinc-650 bg-slate-50 dark:bg-zinc-900/50 cursor-not-allowed'
                            : 'hover:bg-slate-50 dark:hover:bg-zinc-855 text-slate-750 dark:text-zinc-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedLotIds.includes(lot.id)}
                          onChange={() => toggleLot(lot.id)}
                          disabled={closed}
                          className="rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-zinc-700"
                        />
                        <div className="flex flex-1 justify-between items-center">
                          <span className="font-bold">{lot.name}</span>
                          <span className="text-[10px] bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded font-mono text-slate-500 font-bold">
                            {closed ? `Cerró ${lot.closingTime}` : lot.closingTime}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Render Chips beneath */}
          {selectedLotIds.length > 0 && (
            <div id="selected-lottery-chips" className="animate-fade-in">
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] uppercase font-bold text-slate-400 dark:text-zinc-500">Sorteos Seleccionados</label>
                <button 
                  type="button"
                  onClick={handleClearLotteries} 
                  className="text-[10px] text-red-500 hover:underline bg-transparent border-0 cursor-pointer"
                >
                  Remover todos
                </button>
              </div>
              <div className="flex flex-wrap gap-1 p-2 bg-slate-100 dark:bg-zinc-800/40 rounded-xl">
                {selectedLotIds.map(id => {
                  const lot = loterias.find(l => l.id === id);
                  if (!lot) return null;
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-205/60 dark:border-zinc-700 shadow-sm"
                    >
                      <span className="text-blue-600 dark:text-blue-400 font-bold">{lot.abbreviation}</span>
                      <button
                        type="button"
                        onClick={() => toggleLot(id)}
                        className="hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-955/40 dark:hover:text-red-400 rounded-full w-4 h-4 flex items-center justify-center transition-colors text-slate-400 text-[10px] font-black border-0 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Fully invisible inputs to capture physical keyboard events & focus smoothly */}
          <input
            ref={num1Ref}
            type="text"
            pattern="\d*"
            value={num1}
            onChange={handleNum1Change}
            onKeyDown={handleNum1KeyDown}
            onFocus={() => setActiveField('jugada')}
            className="absolute w-[1px] h-[1px] opacity-0 pointer-events-none overflow-hidden"
            maxLength={6}
            inputMode="none"
            readOnly={isMobile}
          />
          <input
            ref={betRef}
            type="text"
            pattern="\d*"
            value={betValue}
            onChange={(e) => setBetValue(e.target.value.replace(/\D/g, ''))}
            onKeyDown={handleBetKeyDown}
            onFocus={() => setActiveField('monto')}
            className="absolute w-[1px] h-[1px] opacity-0 pointer-events-none overflow-hidden"
            inputMode="none"
            readOnly={isMobile}
          />

          {/* Active Field Switcher Tab Group */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-zinc-800 p-1.5 rounded-xl border border-slate-300 dark:border-zinc-700">
            <button
              type="button"
              onClick={() => {
                setActiveField('jugada');
                num1Ref.current?.focus();
              }}
              className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-lg transition-all cursor-pointer border-2 select-none ${
                activeField === 'jugada'
                  ? 'bg-amber-200 border-amber-500 shadow-md font-extrabold !text-black'
                  : 'bg-white border-transparent !text-black font-semibold text-xs hover:bg-slate-50'
              }`}
            >
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono mb-0.5 !text-black">JUGADA (F1)</span>
              <span className="text-lg font-black tracking-widest leading-none font-mono !text-black">
                {num1 || '——'}
              </span>
              {num1 && (
                <span className="text-[9px] font-black mt-1 bg-black/10 !text-black px-1.5 py-0.5 rounded leading-none">
                  {getParsedNumberInfo(num1).display.split(' ').slice(1).join(' ') || 'Simple'}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveField('monto');
                betRef.current?.focus();
              }}
              className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-lg transition-all cursor-pointer border-2 select-none ${
                activeField === 'monto'
                  ? 'bg-amber-200 border-amber-500 shadow-md font-extrabold !text-black'
                  : 'bg-white border-transparent !text-black font-semibold text-xs hover:bg-slate-50'
              }`}
            >
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono mb-0.5 !text-black">MONTO (F2)</span>
              <span className="text-lg font-black tracking-widest leading-none font-mono !text-black">
                {betValue ? `RD$ ${betValue}` : 'Por Defecto'}
              </span>
              <span className="text-[9px] font-black mt-1 bg-black/10 !text-black px-1.5 py-0.5 rounded leading-none">
                RD$ {config.defaultBet} original
              </span>
            </button>
          </div>

          {/* Dynamic Available Limits Alert Screen */}
          {limitsDisplay && (
            <div className={`p-3 rounded-xl text-xs border transition-colors duration-250 ${
              limitsDisplay.status === 'exceeded'
                ? 'bg-red-55/10 dark:bg-red-950/10 border-red-200 text-red-650 dark:text-red-400 animate-pulse'
                : limitsDisplay.status === 'warning'
                ? 'bg-amber-50 dark:bg-amber-950/10 border-amber-200 text-amber-700 dark:text-amber-400'
                : 'bg-emerald-50 dark:bg-emerald-950/10 border-emerald-200 text-emerald-700 dark:text-emerald-400'
            }`}>
              <div className="flex gap-2 items-start">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">{limitsDisplay.text}</p>
                  
                  {/* Detailed specific ledger item checks */}
                  {limitsDisplay.details && limitsDisplay.details.length > 0 && (
                    <div className="mt-2 text-[10px] grid grid-cols-2 gap-1.5 border-t border-black/5 dark:border-white/5 pt-1.5 font-mono">
                      {limitsDisplay.details.map(det => (
                        <div key={det.name} className="flex justify-between border-b border-black/5 dark:border-white/5 pb-0.5">
                          <span className="font-semibold text-zinc-500">{det.abbr}:</span>
                          <span>Disp: RD$ {det.left}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* NumPad Grid (4x3) */}
          <div className="grid grid-cols-3 gap-2 border-t border-dashed border-zinc-200 dark:border-zinc-800 pt-3">
            {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleVirtualKeyPress(digit)}
                className="bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/40 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-700/60 text-zinc-800 dark:text-zinc-250 py-3 text-lg font-black rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 flex items-center justify-center font-mono select-none"
              >
                {digit}
              </button>
            ))}

            {/* Backspace Button - Position Left Bottom, clicks back space, hold to Clear All inputs */}
            <button
              type="button"
              onMouseDown={handleBackspacePressStart}
              onMouseUp={handleBackspacePressEnd}
              onMouseLeave={() => {
                if (longPressTimeoutRef.current) {
                  clearTimeout(longPressTimeoutRef.current);
                  longPressTimeoutRef.current = null;
                }
              }}
              onTouchStart={handleBackspacePressStart}
              onTouchEnd={handleBackspacePressEnd}
              className="bg-amber-50 hover:bg-amber-100 text-amber-600 dark:bg-amber-955/20 dark:hover:bg-amber-950 border border-amber-200 dark:border-amber-900/45 py-3 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 flex flex-col items-center justify-center select-none bg-transparent"
              title="Borrar carácter (Mantener presionado para limpiar todo)"
            >
              <span className="text-lg font-bold">⌫</span>
              <span className="text-[8px] font-black uppercase text-amber-500/85 tracking-tighter leading-none -mt-1 font-sans">Borrar</span>
            </button>

            {/* Zero Button */}
            <button
              type="button"
              onClick={() => handleVirtualKeyPress('0')}
              className="bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/40 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-700/60 text-zinc-800 dark:text-zinc-250 py-3 text-lg font-black rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 flex items-center justify-center font-mono select-none"
            >
              0
            </button>

            {/* Enter / Ingresar Jugada Button - Position Right Bottom */}
            <button
              type="button"
              onClick={handleAddPlay}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold border border-emerald-520 py-3 rounded-xl transition-all cursor-pointer shadow-md active:scale-95 flex flex-col items-center justify-center select-none"
              title="Ingresar Jugada"
            >
              <span className="text-xs font-black tracking-widest font-sans">✓ ENTER</span>
              <span className="text-[8px] font-bold opacity-85 uppercase mt-0.5 font-sans">Ingresar</span>
            </button>
          </div>

          {/* Quick Keys Legend Footer */}
          <div className="flex justify-between items-center bg-slate-50 dark:bg-zinc-950/25 p-2.5 rounded-xl text-[10px] text-zinc-500 font-bold border border-slate-100 mt-1 dark:border-zinc-800/40 font-sans">
            <span className="flex items-center gap-1">⌨️ [F1] Jugada</span>
            <span className="flex items-center gap-1">💵 [F2] Monto</span>
            <span className="flex items-center gap-1">➕ [Alt+N] Agregar</span>
          </div>
        </div>
      </div>

      {/* COLUMN RIGHT: Cart / Plays table (7 cols) */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm flex-1 flex flex-col min-h-[420px]">
          <div className="flex justify-between items-center mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <h4 className="text-zinc-900 dark:text-white font-bold text-lg flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Ticket Actual
            </h4>
            <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 font-bold px-3 py-1.5 rounded-xl text-sm font-mono border border-emerald-200">
              Cajero: {activeUser?.name || 'Vendedor'}
            </span>
          </div>

          {/* plays lists table */}
          {cart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-400 dark:text-zinc-500">
              <Plus className="w-12 h-12 stroke-[1] mb-2 text-zinc-300 animate-bounce" />
              <p className="font-medium">No hay jugadas en el ticket todavía.</p>
              <p className="text-xs max-w-sm mt-1">Ingrese números, elija sorteos y presione agregar o use atajos del teclado para registrar apuestas.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="flex-1 overflow-x-auto min-h-[220px]">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-zinc-100 dark:border-zinc-800 text-zinc-400 uppercase text-xs font-bold font-mono">
                      <th className="py-2.5 px-2">Nº</th>
                      <th className="py-2.5 px-2">Sorteo</th>
                      <th className="py-2.5 px-2">Tipo</th>
                      <th className="py-2.5 px-2 text-right">Monto</th>
                      <th className="py-2.5 px-2 text-center w-12"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item) => (
                      <tr key={item.id} className="border-b border-zinc-50 dark:border-zinc-800/60 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 font-medium">
                        <td className="py-2 px-2 font-mono text-base font-bold text-blue-600 dark:text-blue-400">{item.number}</td>
                        <td className="py-2 px-2">
                          <span className="bg-zinc-100 dark:bg-zinc-850 px-2 py-0.5 rounded-md font-bold text-xs text-zinc-700 dark:text-zinc-300">
                            {item.lotteryAbbr}
                          </span>
                          <span className="ms-1.5 text-xs text-zinc-500">{item.lotteryName}</span>
                        </td>
                        <td className="py-2 px-2 text-xs">
                          <span className={`px-2 py-0.5 rounded-md ${
                            item.type === 'Simple' 
                              ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400' 
                              : item.type === 'Pale'
                              ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400'
                              : 'bg-purple-50 text-purple-600 dark:bg-purple-950/20 dark:text-purple-400'
                          }`}>
                            {item.type}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-zinc-900 dark:text-white font-mono">
                          RD$ {item.value}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            onClick={() => handleRemoveItem(item.id)}
                            className="text-zinc-400 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Rolling summary and total */}
              <div className="bg-slate-900 dark:bg-zinc-950 text-white rounded-2xl p-4 mt-4 flex flex-col gap-3 shadow-inner">
                <div className="flex justify-between items-center border-b border-white/10 pb-2">
                  <span className="text-zinc-400 font-extrabold uppercase tracking-wide text-[11px] font-mono">Total Apuestas</span>
                  <span className="text-3xl font-black font-mono text-emerald-450 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">
                    RD$ {cartTotal}
                  </span>
                </div>

                {/* Bottom Trigger controls */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
                  <button
                    onClick={handleCheckout}
                    className="col-span-2 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-slate-950 font-black py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-all cursor-pointer text-sm"
                  >
                    <Printer className="w-5 h-5 text-slate-950" />
                    IMPRIMIR TICKET <span className="text-[10px] opacity-70 font-mono">[Alt+S]</span>
                  </button>

                  <button
                    onClick={handleSaveDraft}
                    className="bg-white/10 hover:bg-white/15 active:bg-white/20 text-white font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer border border-white/5"
                    title="Guardar Borrador"
                  >
                    <Save className="w-4 h-4 text-emerald-450" />
                    Borrador
                  </button>

                  <button
                    onClick={handleLoadDraft}
                    className="bg-white/10 hover:bg-white/15 active:bg-white/20 text-white font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer border border-white/5"
                    title="Cargar Borrador"
                  >
                    <FolderOpen className="w-4 h-4 text-blue-400" />
                    Cargar
                  </button>

                  <button
                    onClick={handleClearCart}
                    className="col-span-2 lg:col-span-4 bg-red-500/10 hover:bg-red-500/25 text-red-400 hover:text-red-300 py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer mt-1 border border-red-500/20"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Limpiar Todo el Ticket
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
