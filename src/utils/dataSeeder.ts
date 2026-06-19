/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Ticket, LoteríaConfig, SystemConfig } from '../types';

export const DEFAULT_ABBREVIATIONS: Record<string, string> = {
  'GANA MÁS': 'G+',
  'NACIONAL NOCHE': 'NCN',
  'LEIDSA': 'LEID',
  'REAL': 'REAL',
  'LOTEKA': 'LOTK',
  'CHANCE REAL': 'CHRL',
  'NEW YORK TARDE': 'NYT',
  'NEW YORK NOCHE': 'NYN',
  'FLORIDA TARDE': 'FLT',
  'FLORIDA NOCHE': 'FLN',
  'PRIMERA DÍA': 'P1D',
  'PRIMERA NOCHE': 'P1N',
  'LA SUERTE TARDE': 'LST',
  'LA SUERTE NOCHE': 'LSN',
  'LOTO REAL': 'LTR',
  'QUINIELA PALE': 'QP',
  'KING LOTTERY TARDE': 'KLT',
  'KING LOTTERY NOCHE': 'KLN'
};

export const DEFAULT_CLOSING_TIMES: Record<string, string> = {
  'GANA MÁS': '15:00',
  'NACIONAL NOCHE': '20:50',
  'LEIDSA': '20:50',
  'REAL': '13:00',
  'LOTEKA': '19:50',
  'CHANCE REAL': '13:00',
  'NEW YORK TARDE': '14:30',
  'NEW YORK NOCHE': '22:30',
  'FLORIDA TARDE': '14:30',
  'FLORIDA NOCHE': '21:40',
  'PRIMERA DÍA': '12:00',
  'PRIMERA NOCHE': '20:00',
  'LA SUERTE TARDE': '12:30',
  'LA SUERTE NOCHE': '18:00',
  'LOTO REAL': '13:00',
  'QUINIELA PALE': '20:50',
  'KING LOTTERY TARDE': '12:30',
  'KING LOTTERY NOCHE': '19:30'
};

export const LOTERIAS: LoteríaConfig[] = [
  { id: '1', name: 'GANA MÁS', abbreviation: 'G+', closingTime: '15:00', isActive: true },
  { id: '2', name: 'NACIONAL NOCHE', abbreviation: 'NCN', closingTime: '20:50', isActive: true },
  { id: '3', name: 'LEIDSA', abbreviation: 'LEID', closingTime: '20:50', isActive: true },
  { id: '4', name: 'REAL', abbreviation: 'REAL', closingTime: '13:00', isActive: true },
  { id: '5', name: 'LOTEKA', abbreviation: 'LOTK', closingTime: '19:50', isActive: true },
  { id: '6', name: 'CHANCE REAL', abbreviation: 'CHRL', closingTime: '13:00', isActive: true },
  { id: '7', name: 'NEW YORK TARDE', abbreviation: 'NYT', closingTime: '14:30', isActive: true },
  { id: '8', name: 'NEW YORK NOCHE', abbreviation: 'NYN', closingTime: '22:30', isActive: true },
  { id: '9', name: 'FLORIDA TARDE', abbreviation: 'FLT', closingTime: '14:30', isActive: true },
  { id: '10', name: 'FLORIDA NOCHE', abbreviation: 'FLN', closingTime: '21:40', isActive: true },
  { id: '11', name: 'PRIMERA DÍA', abbreviation: 'P1D', closingTime: '12:00', isActive: true },
  { id: '12', name: 'PRIMERA NOCHE', abbreviation: 'P1N', closingTime: '20:00', isActive: true },
  { id: '13', name: 'LA SUERTE TARDE', abbreviation: 'LST', closingTime: '12:30', isActive: true },
  { id: '14', name: 'LA SUERTE NOCHE', abbreviation: 'LSN', closingTime: '18:00', isActive: true },
  { id: '15', name: 'LOTO REAL', abbreviation: 'LTR', closingTime: '13:00', isActive: true },
  { id: '16', name: 'QUINIELA PALE', abbreviation: 'QP', closingTime: '20:50', isActive: true },
  { id: '17', name: 'KING LOTTERY TARDE', abbreviation: 'KLT', closingTime: '12:30', isActive: true },
  { id: '18', name: 'KING LOTTERY NOCHE', abbreviation: 'KLN', closingTime: '19:30', isActive: true }
];

export const LOTERIAS_PRESET = LOTERIAS;

export const DEFAULT_CONFIG: SystemConfig = {
  bancaName: "Banca Nacional Soluciones POS",
  telefono: "809-555-0199",
  rnc: "1-31-55566-2",
  limitSimple: 10000,
  limitPale: 25000,
  limitTripleta: 50000,
  defaultBet: 50,
  ticketFontSize: 12,
  ticketFooter: "¡GRACIAS POR SU PREFERENCIA! VERIFIQUE SU TICKET."
};

function formatDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function seedMockDataIfEmpty() {
  const existingTickets = localStorage.getItem('lottery_tickets');
  if (existingTickets && JSON.parse(existingTickets).length > 0) {
    return;
  }

  // Seed default setup
  if (!localStorage.getItem('lottery_banca_config')) {
    localStorage.setItem('lottery_banca_config', JSON.stringify(DEFAULT_CONFIG));
  }
  if (!localStorage.getItem('lottery_loterias')) {
    localStorage.setItem('lottery_loterias', JSON.stringify(LOTERIAS_PRESET));
  }

  // Create mock tickets spanning 15 days
  const mockTickets: Ticket[] = [];
  let tktSeq = 2005;

  const mockNumbersSimple = ["05", "12", "77", "99", "25", "44", "00", "80", "13", "30", "55"];
  const mockNumbersPale = ["05-77", "12-99", "00-44", "13-80", "25-30", "77-13", "12-25"];
  const mockSellers = ["Vendedor POS", "Admin"];

  // Seed sales for the last 15 days
  for (let i = 14; i >= 0; i--) {
    const currentDateStr = formatDateOffset(i);
    // Number of tickets per day (more on weekends/today, less on other days)
    const ticketsTodayCount = i === 0 ? 8 : (4 + Math.floor(Math.random() * 6));

    for (let t = 0; t < ticketsTodayCount; t++) {
      tktSeq++;
      // Create 1 to 4 plays in this ticket
      const playCount = 1 + Math.floor(Math.random() * 3);
      const plays = [];
      let ticketTotal = 0;

      for (let p = 0; p < playCount; p++) {
        const isPale = Math.random() > 0.4;
        const playNum = isPale 
          ? mockNumbersPale[Math.floor(Math.random() * mockNumbersPale.length)]
          : mockNumbersSimple[Math.floor(Math.random() * mockNumbersSimple.length)];
        
        const lot = LOTERIAS_PRESET[Math.floor(Math.random() * LOTERIAS_PRESET.length)];
        const val = (2 + Math.floor(Math.random() * 4)) * 25; // 50, 75, 100, 120, 150

        plays.push({
          id: `${tktSeq}-${p}`,
          number: playNum,
          lotteryId: lot.id,
          lotteryName: lot.name,
          lotteryAbbr: lot.abbreviation,
          value: val,
          type: (isPale ? 'Pale' : 'Simple') as any
        });
        ticketTotal += val;

        // Also track this sold amount in limit storage for today (if it's today i == 0)
        if (i === 0) {
          const limitKey = `limit-sold_${currentDateStr}_${lot.id}_${playNum}`;
          const currentSold = Number(localStorage.getItem(limitKey) || 0);
          localStorage.setItem(limitKey, String(currentSold + val));
        }
      }

      // 8% chance of being soft deleted / canceled (for testing cancellation filters)
      const isCanceled = i !== 0 && Math.random() < 0.08;

      mockTickets.push({
        id: `TKT-${tktSeq}`,
        timestamp: `${currentDateStr}T${10 + Math.floor(Math.random() * 8)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`,
        date: currentDateStr,
        plays,
        total: ticketTotal,
        seller: mockSellers[Math.floor(Math.random() * mockSellers.length)],
        isCanceled,
        canceledAt: isCanceled ? `${currentDateStr}T19:00:00` : undefined
      });
    }
  }

  // Save to localStorage
  localStorage.setItem('lottery_tickets', JSON.stringify(mockTickets));
  localStorage.setItem('lottery_last_id', String(tktSeq));
}
