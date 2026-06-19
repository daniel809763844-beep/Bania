/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { LoteríaConfig, SystemConfig, UserSession } from '../types';
import { audioUtils } from '../utils/audio';
import { ShieldAlert, Save, Key, RefreshCw, Upload, Download, Trash2, Landmark, Settings, Plus } from 'lucide-react';

interface ConfiguracionProps {
  loterias: LoteríaConfig[];
  config: SystemConfig;
  activeUser: UserSession | null;
  onLogin: (user: UserSession) => void;
  onUpdateConfig: (newConfig: SystemConfig) => void;
  onUpdateLotteries: (newList: LoteríaConfig[]) => void;
  onResetSystem: () => void;
  addToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  users: UserSession[];
  onUpdateUsers: (newList: UserSession[]) => void;
}

export function Configuracion({
  loterias,
  config,
  activeUser,
  onLogin,
  onUpdateConfig,
  onUpdateLotteries,
  onResetSystem,
  addToast,
  users,
  onUpdateUsers
}: ConfiguracionProps) {
  // Gated Login Form states
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Editable configurations states
  const [bancaName, setBancaName] = useState(config.bancaName);
  const [telefono, setTelefono] = useState(config.telefono);
  const [rnc, setRnc] = useState(config.rnc);
  const [limitSimple, setLimitSimple] = useState(String(config.limitSimple));
  const [limitPale, setLimitPale] = useState(String(config.limitPale));
  const [limitTripleta, setLimitTripleta] = useState(String(config.limitTripleta ?? 50000));
  const [defaultBet, setDefaultBet] = useState(String(config.defaultBet));
  const [ticketFontSize, setTicketFontSize] = useState(String(config.ticketFontSize));
  const [ticketFooter, setTicketFooter] = useState(config.ticketFooter);

  // Editable lotteries states
  const [editableLotteries, setEditableLotteries] = useState<LoteríaConfig[]>([...loterias]);
  const [newLotName, setNewLotName] = useState('');
  const [newLotAbbreviation, setNewLotAbbreviation] = useState('');
  const [newLotClosingTime, setNewLotClosingTime] = useState('18:00');

  // User management states
  const [newUserName, setNewUserName] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'user'>('user');
  const [newUserParentId, setNewUserParentId] = useState<string>(''); // For superusers to choose parent
  const [editingUsername, setEditingUsername] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingPassword, setEditingPassword] = useState('');
  const [editingRole, setEditingRole] = useState<'superuser' | 'admin' | 'user'>('user');
  const [editingParentId, setEditingParentId] = useState('');
  const [editingActive, setEditingActive] = useState(true);

  // Filter visible users based on security role hierarchy
  const visibleUsers = users.filter(u => {
    if (!activeUser) return false;
    if (activeUser.role === 'superuser') return true;
    if (activeUser.role === 'admin') {
      return u.username === activeUser.username || u.parentId === activeUser.username;
    }
    return u.username === activeUser.username;
  });

  // Unique list of Admins to assign parent relationships when logged in as Superuser
  const onlyAdmins = users.filter(u => u.role === 'admin');

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) {
      addToast('El nombre completo no puede estar vacío', 'error');
      return;
    }
    const cleanUsername = newUserUsername.trim().toLowerCase();
    if (!cleanUsername) {
      addToast('El nombre de usuario no puede estar vacío', 'error');
      return;
    }
    if (!newUserPassword.trim()) {
      addToast('La clave o PIN no puede estar vacía', 'error');
      return;
    }

    // Check duplicate
    if (users.some(u => u.username.toLowerCase() === cleanUsername)) {
      addToast(`El usuario "${cleanUsername}" ya existe`, 'error');
      return;
    }

    // Determine role and parent
    let resolvedRole: 'superuser' | 'admin' | 'user' = 'user';
    let resolvedParentId = '';

    if (activeUser?.role === 'superuser') {
      resolvedRole = newUserRole;
      resolvedParentId = newUserRole === 'user' ? (newUserParentId || activeUser.username) : 'super';
    } else {
      // Admins can only create sellers (role: 'user')
      resolvedRole = 'user';
      resolvedParentId = activeUser?.username || 'super';
    }

    const newUser: UserSession = {
      username: cleanUsername,
      name: newUserName.trim(),
      role: resolvedRole,
      password: newUserPassword.trim(),
      isActive: true,
      parentId: resolvedParentId
    };

    const updated = [...users, newUser];
    onUpdateUsers(updated);

    setNewUserName('');
    setNewUserUsername('');
    setNewUserPassword('');
    setNewUserParentId('');
    addToast(`Usuario "${newUser.name}" registrado correctamente`, 'success');
    audioUtils.playSuccess();
  };

  const handleStartEditUser = (user: UserSession) => {
    setEditingUsername(user.username);
    setEditingName(user.name);
    setEditingPassword(user.password || '');
    setEditingRole(user.role);
    setEditingActive(user.isActive !== false);
    setEditingParentId(user.parentId || '');
  };

  const handleSaveEditUser = () => {
    if (!editingUsername) return;
    if (!editingName.trim()) {
      addToast('El nombre completo no puede estar vacío', 'error');
      return;
    }
    if (!editingPassword.trim()) {
      addToast('La contraseña no puede estar vacía', 'error');
      return;
    }

    const updated = users.map(u => {
      if (u.username === editingUsername) {
        return {
          ...u,
          name: editingName.trim(),
          password: editingPassword.trim(),
          role: editingRole,
          isActive: editingActive,
          parentId: editingParentId
        };
      }
      return u;
    });

    onUpdateUsers(updated);
    setEditingUsername(null);
    addToast('Información de usuario actualizada correctamente', 'success');
    audioUtils.playSuccess();
  };

  const handleDeleteUser = (usernameToDelete: string, name: string) => {
    if (usernameToDelete === 'super' || usernameToDelete === 'admin1') {
      addToast('Las cuentas maestras de evaluación no pueden eliminarse', 'error');
      return;
    }
    if (activeUser?.username === usernameToDelete) {
      addToast('No puede eliminar su propia sesión activa', 'error');
      return;
    }

    if (confirm(`¿Está seguro de que desea eliminar el usuario "${name}"?`)) {
      const updated = users.filter(u => u.username !== usernameToDelete);
      onUpdateUsers(updated);
      addToast(`Usuario "${name}" del POS eliminado`, 'warning');
      audioUtils.playRemove();
    }
  };

  // Sync state with props
  useEffect(() => {
    setEditableLotteries(loterias);
  }, [loterias]);

  const handleAddLottery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLotName.trim()) {
      addToast('El nombre de la lotería no puede estar vacío', 'error');
      return;
    }
    if (!newLotAbbreviation.trim()) {
      addToast('La abreviatura no puede estar vacía', 'error');
      return;
    }
    if (!newLotClosingTime.trim()) {
      addToast('La hora de cierre no puede estar vacía', 'error');
      return;
    }

    const nextIdNum = Math.max(...editableLotteries.map(l => Number(l.id) || 0), 0) + 1;
    const newLot: LoteríaConfig = {
      id: String(nextIdNum),
      name: newLotName.trim().toUpperCase(),
      abbreviation: newLotAbbreviation.trim().toUpperCase(),
      closingTime: newLotClosingTime.trim(),
      isActive: true
    };

    const newList = [...editableLotteries, newLot];
    setEditableLotteries(newList);
    onUpdateLotteries(newList);

    setNewLotName('');
    setNewLotAbbreviation('');
    setNewLotClosingTime('18:00');
    addToast(`Lotería "${newLot.name}" agregada correctamente`, 'success');
    audioUtils.playSuccess();
  };

  const handleDeleteLottery = (id: string, name: string) => {
    if (confirm(`¿Está seguro de que desea eliminar la lotería "${name}"? Todas las ventas asociadas no quedarán afectadas en el historial.`)) {
      const newList = editableLotteries.filter(l => l.id !== id);
      setEditableLotteries(newList);
      onUpdateLotteries(newList);
      addToast(`Lotería "${name}" eliminada correctamente`, 'warning');
      audioUtils.playRemove();
    }
  };

  const handleAdminAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (usernameInput.toLowerCase() === 'admin' && passwordInput === 'admin') {
      const adminSession: UserSession = {
        username: 'admin',
        name: 'Administrador Principal',
        role: 'admin'
      };
      onLogin(adminSession);
      
      // Save session in localstorage or sessionstorage
      if (rememberMe) {
        localStorage.setItem('lottery_active_session', JSON.stringify(adminSession));
      } else {
        sessionStorage.setItem('lottery_active_session', JSON.stringify(adminSession));
      }
      
      addToast('Sesión administrativa iniciada correctamente', 'success');
      audioUtils.playSuccess();
    } else {
      addToast('Credenciales incorrectas para el acceso administrativo', 'error');
      audioUtils.playError();
    }
  };

  const handleSaveConfig = () => {
    const updated: SystemConfig = {
      bancaName,
      telefono,
      rnc,
      limitSimple: Number(limitSimple) || 10000,
      limitPale: Number(limitPale) || 25000,
      limitTripleta: Number(limitTripleta) || 50000,
      defaultBet: Number(defaultBet) || 50,
      ticketFontSize: Number(ticketFontSize) || 12,
      ticketFooter
    };
    onUpdateConfig(updated);
    addToast('Parámetros de la banca guardados correctamente', 'success');
    audioUtils.playSuccess();
  };

  const handleLotteryChange = (id: string, field: keyof LoteríaConfig, val: string | boolean) => {
    setEditableLotteries(prev => 
      prev.map(l => l.id === id ? { ...l, [field]: val } : l)
    );
  };

  const handleSaveLotteries = () => {
    onUpdateLotteries(editableLotteries);
    addToast('Abreviaturas y horarios de sorteo actualizados', 'success');
    audioUtils.playSuccess();
  };

  // backup export download
  const handleExportBackup = () => {
    const backupKeys = [
      'lottery_tickets',
      'lottery_banca_config',
      'lottery_loterias',
      'lottery_last_id'
    ];
    const data: Record<string, any> = {};
    backupKeys.forEach(k => {
      const item = localStorage.getItem(k);
      if (item) {
        data[k] = JSON.parse(item);
      }
    });

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_pos_lotery_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Base de datos exportada en formato JSON correctamente', 'success');
  };

  // backup import file
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const decoded = JSON.parse(event.target?.result as string);
        if (decoded.lottery_tickets && decoded.lottery_banca_config && decoded.lottery_loterias) {
          // Commit keys to local storage
          Object.entries(decoded).forEach(([k, val]) => {
            localStorage.setItem(k, JSON.stringify(val));
          });
          addToast('Base de datos importada. Recargando el sistema...', 'success');
          audioUtils.playSuccess();
          setTimeout(() => window.location.reload(), 1500);
        } else {
          addToast('Archivo corrupto o inválido, formato incorrecto', 'error');
          audioUtils.playError();
        }
      } catch (err) {
        addToast('No se pudo procesar el archivo JSON cargado', 'error');
        audioUtils.playError();
      }
    };
    reader.readAsText(file);
  };

  const handleSystemReset = () => {
    if (confirm('¿ATENCIÓN CRÍTICA! ¿Desea resetear la base de datos completa del POS? Esto borrará definitivamente el historial de ventas y ajustes personalizados.')) {
      onResetSystem();
    }
  };

  // IF NOT ADMIN ROLE: RENDER LOCK SCREEN PORT
  if (activeUser?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-md text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-4 animate-bounce" />
          <h3 className="text-zinc-900 dark:text-white font-black text-xl mb-2">Acceso Restringido</h3>
          <p className="text-zinc-500 text-xs px-4 leading-relaxed mb-6">
            La sección de administración y ajustes de banca se encuentra encriptada y restringida. Inicie sesión con la clave máster admin para continuar.
          </p>

          <form onSubmit={handleAdminAuth} className="text-left flex flex-col gap-3">
            <div>
              <label className="block text-zinc-500 text-xs font-semibold uppercase mb-1.5">Usuario Administrativo</label>
              <input
                type="text"
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-800 dark:text-white"
                placeholder="admin"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-zinc-500 text-xs font-semibold uppercase mb-1.5">Contraseña Maestra</label>
              <input
                type="password"
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 text-sm font-semibold"
                placeholder="••••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                required
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-zinc-500 mt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
              />
              Recordar esta sesión máster
            </label>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 mt-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Key className="w-4 h-4" />
              Desbloquear Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  // IF ADMIN LOGGED IN: SHOW ADMIN CARD SECTIONS
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* BANCA ESTABLECIMIENTO DETALLES */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
          <h4 className="text-zinc-900 dark:text-white font-bold text-sm mb-4 flex items-center gap-2 uppercase tracking-wide pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <Settings className="w-4 h-4 text-blue-500" />
            Ajustes de la Banca
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-zinc-400 uppercase">Nombre Comercial</label>
              <input
                type="text"
                value={bancaName}
                onChange={(e) => setBancaName(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 px-3 py-2 rounded-xl text-sm font-semibold text-zinc-800 dark:text-white"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-zinc-400 uppercase">Teléfono de Soporte</label>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 px-3 py-2 rounded-xl text-sm font-semibold text-zinc-800 dark:text-white"
              />
            </div>

            <div className="flex flex-col gap-1 md:col-span-2">
              <label className="text-xs font-bold text-zinc-400 uppercase">RNC Fiscal</label>
              <input
                type="text"
                value={rnc}
                onChange={(e) => setRnc(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 px-3 py-2 rounded-xl text-sm font-semibold text-zinc-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 mb-4">
            <label className="text-xs font-bold text-zinc-400 uppercase">Leyenda del Ticket (Pie de Página)</label>
            <textarea
              value={ticketFooter}
              onChange={(e) => setTicketFooter(e.target.value)}
              rows={2}
              className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 px-3 py-2 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200 resize-none"
            />
          </div>

          <button
            onClick={handleSaveConfig}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Guardar Detalles de Banca
          </button>
        </div>

        {/* VALORES DE JUGADA Y LIMITACIONES */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
          <h4 className="text-zinc-900 dark:text-white font-bold text-sm mb-4 flex items-center gap-2 uppercase tracking-wide pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            Límites & Valores Máximos RD$
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-zinc-400 uppercase">Límite Global Simple</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2 text-zinc-400 text-sm font-bold">$</span>
                <input
                  type="number"
                  value={limitSimple}
                  onChange={(e) => setLimitSimple(e.target.value.replace(/\D/g, ''))}
                  className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 pl-7 pr-3 py-2 w-full rounded-xl text-sm font-bold text-zinc-800 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-zinc-400 uppercase">Límite Global Pale</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2 text-zinc-400 text-sm font-bold">$</span>
                <input
                  type="number"
                  value={limitPale}
                  onChange={(e) => setLimitPale(e.target.value.replace(/\D/g, ''))}
                  className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 pl-7 pr-3 py-2 w-full rounded-xl text-sm font-bold text-zinc-800 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-zinc-400 uppercase">Límite Global Tripleta</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2 text-zinc-400 text-sm font-bold">$</span>
                <input
                  type="number"
                  value={limitTripleta}
                  onChange={(e) => setLimitTripleta(e.target.value.replace(/\D/g, ''))}
                  className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 pl-7 pr-3 py-2 w-full rounded-xl text-sm font-bold text-zinc-800 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-zinc-400 uppercase">Apuesta Predeterminada</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2 text-zinc-400 text-sm font-bold">$</span>
                <input
                  type="number"
                  value={defaultBet}
                  onChange={(e) => setDefaultBet(e.target.value.replace(/\D/g, ''))}
                  className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 pl-7 pr-3 py-2 w-full rounded-xl text-sm font-bold text-zinc-800 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-zinc-400 uppercase">Letra Impresión (pt)</label>
              <input
                type="number"
                value={ticketFontSize}
                onChange={(e) => setTicketFontSize(e.target.value.replace(/\D/g, ''))}
                className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 px-3 py-2 rounded-xl text-sm font-bold"
              />
            </div>
          </div>

          {/* Backup Database Rigs */}
          <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4 mt-6 flex flex-col gap-2">
            <span className="text-xs font-bold text-zinc-400 uppercase mb-1">Mantenimiento Base de Datos</span>
            
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleExportBackup}
                className="bg-zinc-150 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors text-xs cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Exportar JSON
              </button>

              <label className="cursor-pointer bg-zinc-150 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors text-xs text-center">
                <Upload className="w-4 h-4" />
                Importar Backup
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>

            <button
              onClick={handleSystemReset}
              className="bg-red-50 hover:bg-red-100 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition-colors text-xs cursor-pointer mt-2"
            >
              <Trash2 className="w-4 h-4" />
              Resetear Ajustes de Fábrica
            </button>
          </div>
        </div>
      </div>

      {/* SELLER USER MANAGEMENT SECTION */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
        <h4 className="text-zinc-900 dark:text-white font-bold text-sm mb-4 flex items-center gap-2 uppercase tracking-wide pb-2 border-b border-zinc-100 dark:border-zinc-800">
          <Settings className="w-4 h-4 text-emerald-500" />
          Gestión de Usuarios y Roles ({activeUser?.role === 'superuser' ? 'Súper Plan' : 'Plan Admin'})
        </h4>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* FORM: AGREGAR NUEVO USUARIO */}
          <div className="xl:col-span-1 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 bg-zinc-50/50 dark:bg-zinc-900/50">
            <h5 className="font-extrabold text-xs text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-1.5 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <Plus className="w-4 h-4 text-emerald-500" />
              {activeUser?.role === 'superuser' ? 'Registar Admin / Vendedor' : 'Nuevo Vendedor'}
            </h5>
            <form onSubmit={handleAddUser} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase">Nombre Completo</label>
                <input
                  type="text"
                  placeholder="E.g. Juan Pérez"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white-0"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase">Usuario</label>
                  <input
                    type="text"
                    placeholder="juan"
                    value={newUserUsername}
                    onChange={(e) => setNewUserUsername(e.target.value)}
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white lowercase"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase">Clave / PIN</label>
                  <input
                    type="text"
                    placeholder="1234"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold font-mono text-zinc-800 dark:text-white"
                  />
                </div>
              </div>

              {activeUser?.role === 'superuser' && (
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase">Rol de Cuenta</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as 'admin' | 'user')}
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white"
                  >
                    <option value="user">Vendedor (Venta)</option>
                    <option value="admin">Administrador (Admin)</option>
                  </select>
                </div>
              )}

              {activeUser?.role === 'superuser' && newUserRole === 'user' && (
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase">Admin de este Vendedor</label>
                  <select
                    value={newUserParentId}
                    onChange={(e) => setNewUserParentId(e.target.value)}
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-805 dark:text-white"
                  >
                    <option value="">Seleccione Administrador...</option>
                    {onlyAdmins.map(admin => (
                      <option key={admin.username} value={admin.username}>{admin.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 mt-1 rounded-xl flex items-center justify-center gap-1 text-xs transition-colors cursor-pointer text-center"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar Cuenta
              </button>
            </form>
          </div>

          {/* TABLE: USERS LISTING */}
          <div className="xl:col-span-3 overflow-x-auto max-h-[420px] border border-zinc-100 dark:border-zinc-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-400 border-b border-zinc-150 dark:border-zinc-850 uppercase font-mono font-bold text-[10px] sticky top-0 z-10">
                  <th className="p-2.5">Nombre</th>
                  <th className="p-2.5 w-24">Usuario</th>
                  <th className="p-2.5 w-24">Contraseña</th>
                  <th className="p-2.5 w-20">Rol</th>
                  <th className="p-2.5 w-28 text-center">Administrador</th>
                  <th className="p-2.5 w-14 text-center">Activo</th>
                  <th className="p-2.5 w-20 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map(u => {
                  const isEditing = editingUsername === u.username;
                  return (
                    <tr key={u.username} className="border-b border-zinc-50 dark:border-zinc-800/60 hover:bg-zinc-100/10 transition-colors">
                      <td className="p-2">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs font-bold text-zinc-850 dark:text-white w-full"
                          />
                        ) : (
                          <div className="flex flex-col">
                            <span className="font-bold text-zinc-800 dark:text-zinc-200">{u.name}</span>
                            {u.role === 'superuser' && <span className="text-[9px] uppercase tracking-wider text-amber-500 font-bold leading-none mt-1">Súper Cuenta</span>}
                          </div>
                        )}
                      </td>
                      <td className="p-2 font-mono text-zinc-650 dark:text-zinc-400 font-bold">{u.username}</td>
                      <td className="p-2 col-span-1">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingPassword}
                            onChange={(e) => setEditingPassword(e.target.value)}
                            className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs font-semibold font-mono w-full"
                          />
                        ) : (
                          <span className="font-mono text-zinc-500 dark:text-zinc-400 font-bold bg-zinc-50 dark:bg-zinc-800/50 px-1.5 py-0.5 rounded leading-none">
                            {u.password || '123'}
                          </span>
                        )}
                      </td>
                      <td className="p-2">
                        {isEditing ? (
                          <select
                            value={editingRole}
                            onChange={(e) => setEditingRole(e.target.value as 'superuser' | 'admin' | 'user')}
                            className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-1.5 py-1 text-[11px] font-bold text-zinc-800 dark:text-white"
                            disabled={u.role === 'superuser'}
                          >
                            <option value="user">Vendedor</option>
                            <option value="admin">Administrador</option>
                            {u.role === 'superuser' && <option value="superuser">Súper</option>}
                          </select>
                        ) : (
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            u.role === 'superuser'
                              ? 'bg-amber-100 text-amber-705 dark:bg-amber-950/45 dark:text-amber-400'
                              : u.role === 'admin'
                              ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400' 
                              : 'bg-zinc-100 text-zinc-650 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}>
                            {u.role === 'superuser' ? 'Súper' : u.role === 'admin' ? 'Admin' : 'Venta'}
                          </span>
                        )}
                      </td>
                      <td className="p-2 text-center font-mono text-[10px] text-zinc-500 dark:text-zinc-400 font-bold">
                        {u.role === 'superuser' ? (
                          <span className="text-zinc-400 italic">auto_root</span>
                        ) : isEditing && activeUser?.role === 'superuser' ? (
                          <select
                            value={editingParentId}
                            onChange={(e) => setEditingParentId(e.target.value)}
                            className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-1 py-0.5 text-[10px] text-zinc-800 dark:text-white"
                          >
                            <option value="">Ninguno</option>
                            {onlyAdmins.map(admin => (
                              <option key={admin.username} value={admin.username}>{admin.username}</option>
                            ))}
                          </select>
                        ) : (
                          u.parentId ? (
                            <span className="bg-zinc-100 dark:bg-zinc-800/80 px-1.5 py-0.5 rounded text-zinc-600 dark:text-zinc-300">
                              @{u.parentId}
                            </span>
                          ) : (
                            <span className="text-zinc-405 dark:text-zinc-505 italic">@super</span>
                          )
                        )}
                      </td>
                      <td className="p-2 text-center">
                        {isEditing ? (
                          <input
                            type="checkbox"
                            checked={editingActive}
                            onChange={(e) => setEditingActive(e.target.checked)}
                            className="rounded text-blue-600 focus:ring-blue-500 border-zinc-300 dark:border-zinc-750"
                          />
                        ) : (
                          <span className={`w-2.5 h-2.5 rounded-full inline-block ${u.isActive !== false ? 'bg-emerald-500' : 'bg-red-500'}`} title={u.isActive !== false ? 'Activo' : 'Inactivo'}></span>
                        )}
                      </td>
                      <td className="p-2 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                onClick={handleSaveEditUser}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-1 rounded-lg text-[9px]"
                              >
                                Guardar
                              </button>
                              <button
                                onClick={() => setEditingUsername(null)}
                                className="bg-zinc-205 dark:bg-zinc-800 hover:bg-zinc-300 text-zinc-600 dark:text-zinc-400 font-bold px-2 py-1 rounded-lg text-[9px]"
                              >
                                X
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleStartEditUser(u)}
                                className="text-blue-600 hover:text-blue-750 hover:bg-blue-50 dark:hover:bg-blue-950/20 px-2 py-1 rounded-lg transition-colors text-[10px] font-bold"
                                title="Editar Datos"
                                disabled={u.role === 'superuser' && activeUser?.username !== u.username}
                              >
                                Editar
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u.username, u.name)}
                                className="text-red-500 hover:text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 p-1 rounded-lg transition-colors text-xs disabled:opacity-40"
                                title="Eliminar Usuario"
                                disabled={u.username === 'super' || u.username === 'admin1' || u.username === activeUser?.username}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* EDIT ABBREVIATIONS & CLOSING TIMES TAB */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-850 mb-4">
          <h4 className="text-zinc-900 dark:text-white font-bold text-sm flex items-center gap-2 uppercase tracking-wide">
            <Landmark className="w-4 h-4 text-violet-500" />
            Configurar Abreviaturas & Horas de Cierre
          </h4>
          <button
            onClick={handleSaveLotteries}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-4 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Sincronizar Loterías
          </button>
        </div>

        <p className="text-xs text-zinc-400 mb-6 select-none leading-relaxed">
          Agregue nuevos sorteos de lotería, edite sus nombres, abreviaturas comerciales para impresión y horarios de cierre diario, o elimine loterías obsoletas. Presione <strong>Sincronizar Loterías</strong> para guardar todos los cambios.
        </p>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* FORM: AGREGAR NUEVA LOTERÍA */}
          <div className="xl:col-span-1 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 bg-zinc-50/50 dark:bg-zinc-900/50">
            <h5 className="font-extrabold text-xs text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-1.5 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <Plus className="w-4 h-4 text-emerald-500" />
              Nueva Lotería
            </h5>
            <form onSubmit={handleAddLottery} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase">Nombre del Sorteo</label>
                <input
                  type="text"
                  placeholder="E.g. REAL TARDE"
                  value={newLotName}
                  onChange={(e) => setNewLotName(e.target.value)}
                  className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase">Abreviación (Máx 5)</label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="E.g. REAL"
                    value={newLotAbbreviation}
                    onChange={(e) => setNewLotAbbreviation(e.target.value)}
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-white uppercase"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase">Hora de Cierre</label>
                  <input
                    type="text"
                    placeholder="E.g. 13:00"
                    value={newLotClosingTime}
                    onChange={(e) => setNewLotClosingTime(e.target.value)}
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold font-mono text-zinc-800 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 mt-1 rounded-xl flex items-center justify-center gap-1 text-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar Sorteo
              </button>
            </form>
          </div>

          {/* TABLE: LOTERIAS LISTING */}
          <div className="xl:col-span-2 overflow-x-auto max-h-[420px] border border-zinc-100 dark:border-zinc-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-400 border-b border-zinc-150 dark:border-zinc-850 uppercase font-mono font-bold text-[10px] sticky top-0 z-10">
                  <th className="p-2.5">Sorteo de Lotería</th>
                  <th className="p-2.5 w-28">Abreviatura</th>
                  <th className="p-2.5 w-28">Cierre</th>
                  <th className="p-2.5 w-16 text-center">Activo</th>
                  <th className="p-2.5 w-16 text-center">Acción</th>
                </tr>
              </thead>
              <tbody>
                {editableLotteries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-zinc-400 font-bold font-mono">
                      No hay loterías registradas
                    </td>
                  </tr>
                ) : (
                  editableLotteries.map(lot => (
                    <tr key={lot.id} className="border-b border-zinc-50 dark:border-zinc-800/60 hover:bg-zinc-100/10 transition-colors">
                      <td className="p-2">
                        <input
                          type="text"
                          value={lot.name}
                          onChange={(e) => handleLotteryChange(lot.id, 'name', e.target.value.toUpperCase())}
                          className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs font-bold text-zinc-850 dark:text-white w-full animate-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={lot.abbreviation}
                          maxLength={5}
                          onChange={(e) => handleLotteryChange(lot.id, 'abbreviation', e.target.value.toUpperCase())}
                          className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs font-extrabold text-zinc-850 dark:text-white uppercase w-full"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={lot.closingTime}
                          placeholder="20:00"
                          onChange={(e) => handleLotteryChange(lot.id, 'closingTime', e.target.value)}
                          className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs font-semibold font-mono w-full"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={lot.isActive}
                          onChange={(e) => handleLotteryChange(lot.id, 'isActive', e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500 border-zinc-300 dark:border-zinc-750"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() => handleDeleteLottery(lot.id, lot.name)}
                          className="text-red-500 hover:text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="Eliminar Sorteo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
