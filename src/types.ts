/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PlayType = 'Simple' | 'Pale' | 'Tripleta';

export interface LoteríaConfig {
  id: string;
  name: string;
  abbreviation: string;
  closingTime: string; // "HH:MM"
  isActive: boolean;
}

export interface Play {
  id: string;
  number: string; // e.g. "05" or "12-89" or "01-11-22"
  lotteryId: string;
  lotteryName: string;
  lotteryAbbr: string;
  value: number;
  type: PlayType;
}

export interface Ticket {
  id: string; // Ticket sequential ID e.g. "TKT-1001"
  timestamp: string; // ISO strong string
  date: string; // YYYY-MM-DD
  plays: Play[];
  total: number;
  seller: string;
  isCanceled: boolean;
  canceledAt?: string;
}

export interface SystemConfig {
  bancaName: string;
  telefono: string;
  rnc: string;
  limitSimple: number;
  limitPale: number;
  limitTripleta?: number;
  defaultBet: number;
  ticketFontSize: number;
  ticketFooter: string;
}

export interface UserSession {
  username: string;
  name: string;
  role: 'superuser' | 'admin' | 'user';
  password?: string;
  isActive?: boolean;
  parentId?: string; // Links sellers ('user') to their managing 'admin', and admins to 'superuser' (optional)
}
