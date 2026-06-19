/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Ticket, LoteríaConfig, SystemConfig, UserSession, Play } from './types';
import { seedMockDataIfEmpty, LOTERIAS_PRESET, DEFAULT_CONFIG } from './utils/dataSeeder';
import { audioUtils } from './utils/audio';
import { Vender } from './components/Vender';
import { Historial } from './components/Historial';
import { Cuadre } from './components/Cuadre';
import { Estadisticas } from './components/Estadisticas';
import { Configuracion } from './components/Configuracion';
import { Sun, Moon, Volume2, VolumeX, User, Sparkles, LogOut, Key } from 'lucide-react';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<'Vender' | 'Historial' | 'Cuadre' | 'Estadísticas' | 'Configuración'>('Vender');

  // App core persistent state
  const [loterias, setLoterias] = useState<LoteríaConfig[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activeUser, setActiveUser] = useState<UserSession | null>(null);
  const [users, setUsers] = useState<UserSession[]>([]);

  // Plays to import/copy directly into vender tab cart
  const [playsToImport, setPlaysToImport] = useState<{ plays: Play[]; timestamp: number } | null>(null);

  // User credentials login details
  const [loginUsernameInput, setLoginUsernameInput] = useState('');
  const [loginPasswordInput, setLoginPasswordInput] = useState('');
  
  // Audios and UX triggers
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');
  const [dateTime, setDateTime] = useState<string>('');
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Initialize and seed default sample data on mount
  useEffect(() => {
    // 1. Seed mockup sales, favorites and defaults
    seedMockDataIfEmpty();

    // 2. Fetch records
    const storedConfig = localStorage.getItem('lottery_banca_config');
    if (storedConfig) setConfig(JSON.parse(storedConfig));

    const storedLoterias = localStorage.getItem('lottery_loterias');
    if (storedLoterias) setLoterias(JSON.parse(storedLoterias));
    else setLoterias(LOTERIAS_PRESET);

    const storedTickets = localStorage.getItem('lottery_tickets');
    if (storedTickets) setTickets(JSON.parse(storedTickets));

    // 3. Load sound preferences
    const mutedStatus = audioUtils.getMuted();
    setIsAudioMuted(mutedStatus);

    // 4. Load themes setting
    const savedTheme = localStorage.getItem('lottery_theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setThemeMode(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }

    // 5. Load and seed users database with Super, Admin, Seller hierarchy
    const storedUsers = localStorage.getItem('lottery_users');
    let loadedUsers: UserSession[] = [];
    if (storedUsers) {
      loadedUsers = JSON.parse(storedUsers);
      // Ensure super user exists if not already present
      if (!loadedUsers.some(u => u.username === 'super' || u.role === 'superuser')) {
        loadedUsers = [
          { username: 'super', name: 'Súper Usuario POS', role: 'superuser', password: 'super', isActive: true },
          { username: 'admin1', name: 'Administrador 1', role: 'admin', password: 'admin', isActive: true, parentId: 'super' },
          { username: 'admin2', name: 'Administrador 2', role: 'admin', password: 'admin', isActive: true, parentId: 'super' },
          { username: 'vendedor1', name: 'Vendedor 1 (Admin 1)', role: 'user', password: '123', isActive: true, parentId: 'admin1' },
          { username: 'vendedor2', name: 'Vendedor 2 (Admin 1)', role: 'user', password: '123', isActive: true, parentId: 'admin1' },
          { username: 'vendedor10', name: 'Vendedor 10 (Admin 2)', role: 'user', password: '123', isActive: true, parentId: 'admin2' },
          { username: 'vendedor20', name: 'Vendedor 20 (Admin 2)', role: 'user', password: '123', isActive: true, parentId: 'admin2' }
        ];
        localStorage.setItem('lottery_users', JSON.stringify(loadedUsers));
      }
    } else {
      loadedUsers = [
        { username: 'super', name: 'Súper Usuario POS', role: 'superuser', password: 'super', isActive: true },
        { username: 'admin1', name: 'Administrador 1', role: 'admin', password: 'admin', isActive: true, parentId: 'super' },
        { username: 'admin2', name: 'Administrador 2', role: 'admin', password: 'admin', isActive: true, parentId: 'super' },
        { username: 'vendedor1', name: 'Vendedor 1 (Admin 1)', role: 'user', password: '123', isActive: true, parentId: 'admin1' },
        { username: 'vendedor2', name: 'Vendedor 2 (Admin 1)', role: 'user', password: '123', isActive: true, parentId: 'admin1' },
        { username: 'vendedor10', name: 'Vendedor 10 (Admin 2)', role: 'user', password: '123', isActive: true, parentId: 'admin2' },
        { username: 'vendedor20', name: 'Vendedor 20 (Admin 2)', role: 'user', password: '123', isActive: true, parentId: 'admin2' }
      ];
      localStorage.setItem('lottery_users', JSON.stringify(loadedUsers));
    }
    setUsers(loadedUsers);

    // 6. Check sessions (localStorage first or sessionStorage second)
    const localSession = localStorage.getItem('lottery_active_session');
    const sessionSession = sessionStorage.getItem('lottery_active_session');
    
    if (localSession) {
      const parsed = JSON.parse(localSession);
      const match = loadedUsers.find(u => u.username === parsed.username && u.isActive !== false);
      if (match) {
        setActiveUser(match);
      } else {
        setActiveUser(null);
      }
    } else if (sessionSession) {
      const parsed = JSON.parse(sessionSession);
      const match = loadedUsers.find(u => u.username === parsed.username && u.isActive !== false);
      if (match) {
        setActiveUser(match);
      } else {
        setActiveUser(null);
      }
    } else {
      // Don't auto login, show the beautiful secure lock screen profiles chooser on start
      setActiveUser(null);
    }
  }, []);

  // Sync real-time clock ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setDateTime(now.toLocaleDateString('es-DO', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Reset daily limits automatic checking (Checks transitions of Date days)
  useEffect(() => {
    let lastCheckedDay = new Date().getDate();
    const checkMidnight = setInterval(() => {
      const currentDay = new Date().getDate();
      if (currentDay !== lastCheckedDay) {
        lastCheckedDay = currentDay;
        addToast('Cambio de fecha detectado. Los límites diarios de venta se han reiniciado a 0.', 'info');
        // Daily limit reset is done naturally by writing YYYY-MM-DD to keys
        // So no wipe is required, past sales stay perfectly in history while today starts with RD$0.
      }
    }, 60000); // Check every minute
    return () => clearInterval(checkMidnight);
  }, []);

  // Toggle active sound effects
  const handleToggleMute = () => {
    const nextVal = !isAudioMuted;
    audioUtils.setMute(nextVal);
    setIsAudioMuted(nextVal);
    addToast(nextVal ? 'Audio de alertas silenciado' : 'Efectos sonoros activados', 'info');
  };

  // Switch dark light colors
  const handleToggleTheme = () => {
    const nextTheme = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(nextTheme);
    localStorage.setItem('lottery_theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    addToast(nextTheme === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado', 'info');
  };

  // Toast dynamic manager
  const addToast = (message: string, type: 'success' | 'error' | 'warning' | 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Print thermal receipt core handler
  const printThermalTicket = (ticket: Ticket) => {
    try {
      const pWindow = window.open('', '_blank', 'width=380,height=600,menubar=no,status=no,toolbar=no');
      if (!pWindow) {
        addToast('No se pudo abrir la ventana de impresión térmica. Por favor, desactive el bloqueo de popups de su navegador.', 'error');
        return;
      }

      const formattedDate = new Date(ticket.timestamp).toLocaleString('es-DO', {
        hour12: true,
        dateStyle: 'short',
        timeStyle: 'medium'
      });

      const bodyHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Imprimir Ticket ${ticket.id}</title>
          <style>
            @media print {
              body { margin: 0; padding: 10px; }
            }
            body {
              font-family: 'Courier New', Courier, monospace;
              width: 320px;
              margin: 0 auto;
              padding: 15px;
              color: #000;
              background-color: #fff;
              font-size: ${config.ticketFontSize}px;
              line-height: 1.3;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .uppercase { text-transform: uppercase; }
            .font-bold { font-weight: bold; }
            .header-info { margin-bottom: 5px; }
            .divider { border-top: 1px dashed #000; margin: 10px 0; }
            .plays-table { width: 100%; border-collapse: collapse; }
            .plays-table th, .plays-table td { padding: 4px 0; }
            .ticket-title { font-size: 1.25em; font-weight: bold; margin-bottom: 3px; }
            .footer-info { margin-top: 15px; font-size: 0.9em; text-align: center; }
            .barcode { letter-spacing: 5px; text-transform: uppercase; margin-top: 10px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="text-center">
            <div class="ticket-title uppercase">${config.bancaName}</div>
            <div class="header-info">TEL: ${config.telefono}</div>
            <div class="header-info">RNC: ${ticket.seller === 'Admin' ? config.rnc : config.rnc}</div>
            <div class="font-bold">TICKET: ${ticket.id}</div>
            <div class="header-info">FECHA: ${formattedDate}</div>
            <div class="header-info uppercase">CAJERO: ${ticket.seller}</div>
          </div>

          <div class="divider"></div>

          <table class="plays-table">
            <thead>
              <tr class="font-bold">
                <th align="left">Nº</th>
                <th align="left">EXP</th>
                <th align="right">RD$</th>
              </tr>
            </thead>
            <tbody>
              ${ticket.plays.map(p => `
                <tr>
                  <td class="font-bold" style="font-size:1.15em;">${p.number}</td>
                  <td>${p.lotteryAbbr}</td>
                  <td align="right">${p.value}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="divider"></div>

          <div class="text-right font-bold" style="font-size:1.2em;">
            TOTAL: RD$ ${ticket.total}
          </div>

          <div class="footer-info text-center">
            <div>${config.ticketFooter}</div>
            <div class="barcode">*${ticket.id}*</div>
            <div style="font-size:0.8em; margin-top: 8px;">Diseñado en pos-lottery-network</div>
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
        </html>
      `;

      pWindow.document.write(bodyHTML);
      pWindow.document.close();
    } catch (e) {
      console.warn("Printing failed:", e);
    }
  };

  // Create play transactions and store
  const handleTicketSold = (playsList: Play[]) => {
    // 1. Read last ticket ID sequence
    const lastId = Number(localStorage.getItem('lottery_last_id') || '2005');
    const nextIdNum = lastId + 1;
    const ticketId = `TKT-${nextIdNum}`;

    const todayDateStr = new Date().toISOString().split('T')[0];

    // 2. Build full ticket
    const newTicket: Ticket = {
      id: ticketId,
      timestamp: new Date().toISOString(),
      date: todayDateStr,
      plays: playsList,
      total: playsList.reduce((sum, p) => sum + p.value, 0),
      seller: activeUser?.username || 'vendedor',
      isCanceled: false
    };

    // 3. Subtract ledger limit pools permanently
    playsList.forEach(p => {
      const soldKey = `limit-sold_${todayDateStr}_${p.lotteryId}_${p.number}`;
      const currentSold = Number(localStorage.getItem(soldKey) || 0);
      localStorage.setItem(soldKey, String(currentSold + p.value));
    });

    // 4. Save and append systems state
    const updatedTickets = [newTicket, ...tickets];
    setTickets(updatedTickets);
    localStorage.setItem('lottery_tickets', JSON.stringify(updatedTickets));
    localStorage.setItem('lottery_last_id', String(nextIdNum));

    // 5. Sound feedback and Toasts
    addToast(`Ticket ${ticketId} registrado con éxito. Imprimiendo...`, 'success');
    audioUtils.playSuccess();

    // 6. Print Thermal receipt emulations
    printThermalTicket(newTicket);
  };

  // Perform soft delete cancellation of ticket
  const handleCancelTicket = (ticketId: string) => {
    const updatedTickets = tickets.map(t => {
      if (t.id === ticketId) {
        // Mark as cancelled and record date
        t.isCanceled = true;
        t.canceledAt = new Date().toISOString();

        // Release the limits we took for this ticket (if ticket belongs to TODAY)
        const todayDateStr = new Date().toISOString().split('T')[0];
        if (t.date === todayDateStr) {
          t.plays.forEach(p => {
            const soldKey = `limit-sold_${todayDateStr}_${p.lotteryId}_${p.number}`;
            const currentSold = Number(localStorage.getItem(soldKey) || 0);
            localStorage.setItem(soldKey, String(Math.max(0, currentSold - p.value)));
          });
        }
      }
      return t;
    });

    setTickets(updatedTickets);
    localStorage.setItem('lottery_tickets', JSON.stringify(updatedTickets));

    addToast(`Ticket ${ticketId} cancelado. Los límites de hoy para sus números han sido devueltos`, 'warning');
    audioUtils.playRemove();
  };

  // Clone an existing ticket's plays straight to active selling Cart
  const handleCopyTicketToCart = (plays: Play[]) => {
    setActiveTab('Vender');
    setPlaysToImport({ plays, timestamp: Date.now() });
  };

  // Handles staff authentication logging
  const handleLogin = (user: UserSession) => {
    setActiveUser(user);
    if (user.role !== 'admin') {
      setActiveTab('Vender');
    }
  };

  // Synchronize users and keep activeUser consistent
  const handleUpdateUsers = (newList: UserSession[]) => {
    setUsers(newList);
    localStorage.setItem('lottery_users', JSON.stringify(newList));
    
    // Auto-update or lock-out activeUser if they are modified/deleted/deactivated
    if (activeUser) {
      const match = newList.find(u => u.username === activeUser.username);
      if (match) {
        if (match.isActive === false) {
          addToast('Su usuario ha sido desactivado por el administrador.', 'error');
          const firstSeller = newList.find(u => u.role === 'user' && u.isActive !== false) || { username: 'vendedor', name: 'Vendedor Principal', role: 'user', isActive: true };
          setActiveUser(firstSeller);
          localStorage.removeItem('lottery_active_session');
          sessionStorage.removeItem('lottery_active_session');
          setActiveTab('Vender');
        } else {
          const updatedSes: UserSession = { ...activeUser, name: match.name, role: match.role };
          setActiveUser(updatedSes);
          if (localStorage.getItem('lottery_active_session')) {
            localStorage.setItem('lottery_active_session', JSON.stringify(updatedSes));
          }
        }
      } else if (activeUser.username !== 'admin') {
        // Active user was deleted (and they are not default admin)
        addToast('Su usuario ya no existe en el sistema.', 'error');
        const firstSeller = newList.find(u => u.role === 'user' && u.isActive !== false) || { username: 'vendedor', name: 'Vendedor Principal', role: 'user', isActive: true };
        setActiveUser(firstSeller);
        localStorage.removeItem('lottery_active_session');
        sessionStorage.removeItem('lottery_active_session');
        setActiveTab('Vender');
      }
    }
  };

  // Handle logout (locks terminal and wipes session storage)
  const handleLogout = () => {
    setActiveUser(null);
    setLoginUsernameInput('');
    setLoginPasswordInput('');
    localStorage.removeItem('lottery_active_session');
    sessionStorage.removeItem('lottery_active_session');
    addToast('Sesión de usuario activa cerrada. Terminal bloqueada.', 'info');
    audioUtils.playRemove();
    setActiveTab('Vender');
  };

  // Submits the typed credentials for standard login
  const handleLoginSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!loginUsernameInput.trim()) {
      addToast('Por favor, ingrese el usuario', 'warning');
      audioUtils.playError();
      return;
    }

    const cleanUser = loginUsernameInput.trim().toLowerCase();
    const matchedUser = users.find(u => u.username === cleanUser && u.isActive !== false);
    
    if (!matchedUser) {
      addToast('Usuario administrador o vendedor no encontrado', 'error');
      audioUtils.playError();
      return;
    }

    if (matchedUser.password === loginPasswordInput) {
      setActiveUser(matchedUser);
      localStorage.setItem('lottery_active_session', JSON.stringify(matchedUser));
      addToast(`Sesión iniciada con éxito: ${matchedUser.name}`, 'success');
      audioUtils.playSuccess();
      setLoginUsernameInput('');
      setLoginPasswordInput('');
      
      if (matchedUser.role === 'user') {
        setActiveTab('Vender');
      } else {
        setActiveTab('Cuadre'); // Admins and Superusers view the balance sheet first
      }
    } else {
      addToast('Contraseña incorrecta para este perfil', 'error');
      audioUtils.playError();
    }
  };

  // Full clean system reset
  const handleResetSystem = () => {
    localStorage.clear();
    sessionStorage.clear();
    addToast('El sistema se ha restablecido. Recargando...', 'info');
    audioUtils.playSuccess();
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  // Safe Terminal Lock Screen / Standard Credentials Form Login Gate
  if (!activeUser) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-zinc-950 text-slate-800 dark:text-zinc-150 font-sans transition-colors duration-200 flex flex-col justify-between">
        
        {/* Simple Header for Lock Screen */}
        <header className="sticky top-0 z-40 bg-slate-900 text-white h-14 shrink-0 shadow-lg flex items-center px-4">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-lg text-white select-none shadow">
                L
              </span>
              <div>
                <h1 className="text-sm font-black tracking-tight uppercase leading-none">
                  {config.bancaName} <span className="text-blue-400 font-bold">POS v2.5</span>
                </h1>
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest font-mono mt-0.5">
                  Terminal de Punto de Venta (RD)
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleToggleTheme}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                title="Alternar Tema"
              >
                {themeMode === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>
              <span className="hidden sm:inline-flex bg-slate-800 text-slate-300 px-3 py-1 rounded-full font-mono text-[10px] font-bold">
                🕒 {dateTime.replace(/ p\.\s*m\./i, ' PM').replace(/ a\.\s*m\./i, ' AM')}
              </span>
            </div>
          </div>
        </header>

        {/* Global Toast notifications */}
        <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full">
          {toasts.map(t => (
            <div
              key={t.id}
              className={`p-4 rounded-xl shadow-xl border flex items-start gap-2.5 animate-in slide-in-from-right duration-200 ${
                t.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : t.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                  : t.type === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800 text-amber-850 dark:text-amber-250'
                  : 'bg-zinc-80/90 dark:bg-zinc-90 shadow-lg border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
              }`}
            >
              <div className="flex-1 font-semibold text-xs leading-normal">{t.message}</div>
              <button
                onClick={() => setToasts(prev => prev.filter(toast => toast.id !== t.id))}
                className="text-zinc-400 hover:text-zinc-500 font-bold"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {/* Beautiful Username/Password Login Form Card */}
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500"></div>

            <div className="animate-in fade-in duration-200 text-center relative z-10">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/40 text-blue-650 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100 dark:border-blue-900/60 shadow-inner">
                <User className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white uppercase tracking-tight">Acceso al Sistema</h3>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mb-6 mt-1 font-medium pb-2 border-b border-zinc-100 dark:border-zinc-800/80">
                Ingrese su usuario y contraseña para desbloquear su sesión de venta o administración
              </p>

              <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4 text-left">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-username" className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Usuario
                  </label>
                  <div className="relative">
                    <input
                      id="login-username"
                      type="text"
                      placeholder="E.g. admin1"
                      value={loginUsernameInput}
                      onChange={(e) => setLoginUsernameInput(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl pl-3 pr-3 py-3 text-xs font-bold text-zinc-850 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 lowercase transition-all"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-password" className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Contraseña / PIN
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPasswordInput}
                      onChange={(e) => setLoginPasswordInput(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl pl-3 pr-3 py-3 text-xs font-bold font-mono tracking-widest text-zinc-850 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition-all cursor-pointer flex items-center justify-center border-0 shadow-md active:scale-95 uppercase tracking-wide mt-2"
                >
                  Entrar al Terminal
                </button>
              </form>

              {/* Friendly hints of default credentials for immediate evaluation */}
              <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800/85 text-left bg-zinc-50/50 dark:bg-zinc-950/40 p-3 rounded-xl border border-zinc-150/40 dark:border-zinc-850">
                <span className="text-[9px] uppercase font-bold text-zinc-400 dark:text-zinc-500 block mb-1">Cuentas Listas para Evaluación:</span>
                <div className="flex flex-col gap-1 font-mono text-[10px] text-zinc-500 dark:text-zinc-400 leading-tight">
                  <div>• <span className="font-bold text-zinc-700 dark:text-zinc-300">Súper Usuario:</span> super / super</div>
                  <div>• <span className="font-bold text-zinc-700 dark:text-zinc-300">Admin 1:</span> admin1 / admin <span className="text-[9px] text-zinc-400">(Vendedores: vendedor1, vendedor2)</span></div>
                  <div>• <span className="font-bold text-zinc-700 dark:text-zinc-300">Admin 2:</span> admin2 / admin <span className="text-[9px] text-zinc-400">(Vendedores: vendedor10, vendedor20)</span></div>
                  <div className="text-[9px] text-zinc-400 mt-1 italic">Clave de vendedores es &quot;123&quot;</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Locked Footer */}
        <footer className="py-6 text-center border-t border-zinc-200/40 dark:border-zinc-800/40 text-zinc-400 text-[11px] font-medium">
          <p>© 2026 {config.bancaName}. Todos los derechos reservados.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 font-sans transition-colors duration-200">
      
      {/* GLOBAL TOAST BANNER OVERLAY CONTAINER */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`p-4 rounded-xl shadow-xl border flex items-start gap-2.5 animate-in slide-in-from-right duration-200 ${
              t.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : t.type === 'error'
                ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                : t.type === 'warning'
                ? 'bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800 text-amber-850 dark:text-amber-250'
                : 'bg-zinc-80 dark:bg-zinc-90 shadow-lg border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-205'
            }`}
          >
            <div className="flex-1 font-semibold text-xs leading-normal">{t.message}</div>
            <button
              onClick={() => setToasts(prev => prev.filter(toast => toast.id !== t.id))}
              className="text-zinc-400 hover:text-zinc-500 font-bold"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* TOP HEAD REGISTRY BAR NAVBAR */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white h-14 shrink-0 shadow-lg flex items-center">
        <div className="max-w-7xl mx-auto w-full px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-lg text-white select-none shadow">
              L
            </span>
            <div>
              <h1 className="text-sm md:text-base font-black tracking-tight uppercase leading-none">
                {config.bancaName} <span className="text-blue-400 font-bold">POS v2.4</span>
              </h1>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest font-mono mt-0.5">
                Terminal de Punto de Venta (RD)
              </p>
            </div>
          </div>

          {/* REAL TIME dynamic clock & server badge & togglers */}
          <div className="flex items-center gap-4">
            {/* Server Online active badge */}
            <div className="hidden sm:flex items-center gap-2 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold">Online</span>
            </div>

            {/* Clock */}
            <span className="hidden md:inline-flex bg-slate-800 text-slate-300 px-3 py-1 rounded-full font-mono text-[11px] font-bold">
              🕒 {dateTime.replace(/ p\.\s*m\./i, ' PM').replace(/ a\.\s*m\./i, ' AM')}
            </span>

            {/* Sound controls */}
            <button
              onClick={handleToggleMute}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title={isAudioMuted ? 'Activar Sonido' : 'Silenciar Sonido'}
            >
              {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Theme picker */}
            <button
              onClick={handleToggleTheme}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title="Alternar Tema"
            >
              {themeMode === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Active User session details - Unified Switcher */}
            <div className="relative group">
              <button 
                onClick={() => setActiveUser(null)}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer border border-slate-750 shadow-sm"
                title="Cerrar sesión / Bloquear terminal"
              >
                <User className="w-3.5 h-3.5 text-blue-400" />
                <span className="max-w-[100px] truncate">{activeUser?.name || 'Vendedor'}</span>
                <span className="text-[9px] uppercase font-bold text-blue-400">
                  ({activeUser?.role === 'admin' ? 'Admin' : 'Venta'})
                </span>
              </button>
              
              <div className="absolute right-0 top-full mt-1.5 hidden group-hover:flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-1 w-44 text-zinc-800 dark:text-zinc-200 z-50">
                <button
                  onClick={() => setActiveUser(null)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold hover:bg-zinc-150 dark:hover:bg-zinc-800 rounded-lg transition-colors text-left cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5 text-blue-500" />
                  Cambiar de Perfil
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-650 hover:bg-red-50 dark:hover:bg-red-950/25 rounded-lg transition-colors text-left border-t border-zinc-100 dark:border-zinc-800/80 mt-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-red-500" />
                  Cerrar Perfil 🔒
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* HORIZONTAL BORDERED TABS NAVIGATION BAR */}
      <div className="bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 flex h-12 shrink-0 items-end overflow-x-auto">
        <div className="max-w-7xl mx-auto w-full px-4 flex gap-2 h-full items-end">
          {(['Vender', 'Historial', 'Cuadre', 'Estadísticas', 'Configuración'] as const).map(tab => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  audioUtils.playBeep(920, 0.05);
                }}
                className={`px-4 md:px-6 py-3 h-full flex items-center text-xs md:text-sm font-bold border-b-2 uppercase tracking-wider transition-all select-none cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-450'
                    : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN CONTAINER AREA */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* CONDITIONAL RENDER AREA FOR ACTIVE DISPLAY PAGES */}
        <div className="animate-in fade-in duration-200">
          {activeTab === 'Vender' && (
            <Vender
              loterias={loterias}
              config={config}
              onTicketSold={handleTicketSold}
              activeUser={activeUser}
              addToast={addToast}
              playsToImport={playsToImport}
              onClearImport={() => setPlaysToImport(null)}
            />
          )}

          {activeTab === 'Historial' && (
            <Historial
              tickets={tickets}
              onCancelTicket={handleCancelTicket}
              onCopyTicketToCart={handleCopyTicketToCart}
              onReprintTicket={printThermalTicket}
              addToast={addToast}
              activeUser={activeUser}
              users={users}
            />
          )}

          {activeTab === 'Cuadre' && (
            <Cuadre tickets={tickets} activeUser={activeUser} users={users} />
          )}

          {activeTab === 'Estadísticas' && (
            <Estadisticas tickets={tickets} activeUser={activeUser} users={users} />
          )}

          {activeTab === 'Configuración' && (
            <Configuracion
              loterias={loterias}
              config={config}
              activeUser={activeUser}
              onLogin={handleLogin}
              onUpdateConfig={(newConf) => {
                setConfig(newConf);
                localStorage.setItem('lottery_banca_config', JSON.stringify(newConf));
              }}
              onUpdateLotteries={(newList) => {
                setLoterias(newList);
                localStorage.setItem('lottery_loterias', JSON.stringify(newList));
              }}
              onResetSystem={handleResetSystem}
              addToast={addToast}
              users={users}
              onUpdateUsers={handleUpdateUsers}
            />
          )}
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 py-8 text-center border-t border-zinc-200/50 dark:border-zinc-800/50 text-zinc-400 text-xs mt-12 mb-6">
        <p>© 2026 {config.bancaName}. Todos los derechos reservados.</p>
        <p className="mt-1 font-mono text-[10px] uppercase font-bold text-zinc-500">
          Terminal ID: #{config.rnc.replace(/-/g, '') || '0199'} — v2.4.0 (Offline Mode)
        </p>
      </footer>
    </div>
  );
}
