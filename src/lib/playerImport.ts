import Papa from 'papaparse';
import { parsePriceToCrores, parsePlayerRole } from '@/lib/utils';
import type { PlayerImportRow } from '@/types';

export interface ImportResult {
  valid: PlayerImportRow[];
  errors: { row: number; error: string }[];
}

export function parseTSV(text: string): ImportResult {
  const valid: PlayerImportRow[] = [];
  const errors: { row: number; error: string }[] = [];

  const lines = text.trim().split('\n');
  if (lines.length === 0) return { valid, errors };

  // Detect header
  const firstLine = lines[0].toLowerCase();
  const hasHeader = firstLine.includes('name') || firstLine.includes('sr') || firstLine.includes('serial');
  const dataLines = hasHeader ? lines.slice(1) : lines;

  dataLines.forEach((line, idx) => {
    const rowNum = idx + (hasHeader ? 2 : 1);
    if (!line.trim()) return;

    const cols = line.split(/\t/).map(c => c.trim());
    if (cols.length < 3) {
      errors.push({ row: rowNum, error: 'Not enough columns (minimum: name, country, role)' });
      return;
    }

    try {
      // Try to parse flexible column positions
      let serial: number | undefined;
      let name: string;
      let country: string;
      let role: string;
      let battingStyle: string | undefined;
      let bowlingStyle: string | undefined;
      let basePrice: number;

      if (cols.length >= 7) {
        // Full format: Sr | Name | Country | Role | BattingStyle | BowlingStyle | BasePrice
        serial = parseInt(cols[0]) || undefined;
        name = cols[1];
        country = cols[2];
        role = cols[3];
        battingStyle = cols[4];
        bowlingStyle = cols[5];
        basePrice = parsePriceToCrores(cols[6]);
      } else if (cols.length >= 4) {
        name = cols[0];
        country = cols[1];
        role = cols[2];
        basePrice = parsePriceToCrores(cols[3]);
        battingStyle = cols[4];
        bowlingStyle = cols[5];
      } else {
        name = cols[0];
        country = cols[1];
        role = cols[2] || 'Unknown';
        basePrice = 0.5;
      }

      if (!name || name.length < 2) {
        errors.push({ row: rowNum, error: 'Invalid player name' });
        return;
      }

      valid.push({
        serial_number: serial,
        full_name: name,
        country: country || 'Pakistan',
        role: parsePlayerRole(role),
        batting_style: battingStyle || undefined,
        bowling_style: bowlingStyle || undefined,
        base_price: basePrice || 0.5,
      });
    } catch (e) {
      errors.push({ row: rowNum, error: `Parse error: ${e}` });
    }
  });

  return { valid, errors };
}

export function parseCSV(text: string): ImportResult {
  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, '_'),
  });

  const valid: PlayerImportRow[] = [];
  const errors: { row: number; error: string }[] = [];

  result.data.forEach((row: Record<string, string>, idx) => {
    const rowNum = idx + 2;
    try {
      const name = row.full_name || row.name || row.player_name || row['player name'];
      if (!name) {
        errors.push({ row: rowNum, error: 'Missing player name' });
        return;
      }

      valid.push({
        serial_number: parseInt(row.sr_no || row.sr || row.serial || row['sr.no'] || '') || undefined,
        full_name: name.trim(),
        country: (row.country || 'Pakistan').trim(),
        role: parsePlayerRole(row.player_role || row.role || ''),
        batting_style: (row.batting_style || row.batting || '').trim() || undefined,
        bowling_style: (row.bowling_style || row.bowling || '').trim() || undefined,
        base_price: parsePriceToCrores(row.base_price || row.price || '0.5'),
      });
    } catch (e) {
      errors.push({ row: rowNum, error: `Parse error: ${e}` });
    }
  });

  return { valid, errors };
}

export function parseFileContent(content: string, filename: string): ImportResult {
  const isCSV = filename.toLowerCase().endsWith('.csv');
  if (isCSV) return parseCSV(content);
  return parseTSV(content);
}

// Default PSL 11 player list
export const DEFAULT_PSL_PLAYERS: PlayerImportRow[] = [
  // Batsmen
  { serial_number: 1, full_name: 'Babar Azam', country: 'Pakistan', role: 'Batsman', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 10 },
  { serial_number: 2, full_name: 'Mohammad Rizwan', country: 'Pakistan', role: 'Wicket-Keeper', batting_style: 'Right-Hand Bat', bowling_style: '-', base_price: 8 },
  { serial_number: 3, full_name: 'Fakhar Zaman', country: 'Pakistan', role: 'Batsman', batting_style: 'Left-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 7 },
  { serial_number: 4, full_name: 'Abdullah Shafique', country: 'Pakistan', role: 'Batsman', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 5 },
  { serial_number: 5, full_name: 'Imam-ul-Haq', country: 'Pakistan', role: 'Batsman', batting_style: 'Left-Hand Bat', bowling_style: '-', base_price: 5 },
  { serial_number: 6, full_name: 'Saim Ayub', country: 'Pakistan', role: 'Batsman', batting_style: 'Left-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 4 },
  { serial_number: 7, full_name: 'Salman Agha', country: 'Pakistan', role: 'All-Rounder', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 5 },
  { serial_number: 8, full_name: 'Iftikhar Ahmed', country: 'Pakistan', role: 'All-Rounder', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 4 },
  { serial_number: 9, full_name: 'Asif Ali', country: 'Pakistan', role: 'Batsman', batting_style: 'Right-Hand Bat', bowling_style: '-', base_price: 3 },
  { serial_number: 10, full_name: 'Khushdil Shah', country: 'Pakistan', role: 'All-Rounder', batting_style: 'Left-Hand Bat', bowling_style: 'Left-Arm Orthodox', base_price: 3 },
  // Bowlers
  { serial_number: 11, full_name: 'Shaheen Shah Afridi', country: 'Pakistan', role: 'Bowler', batting_style: 'Left-Hand Bat', bowling_style: 'Left-Arm Fast', base_price: 10 },
  { serial_number: 12, full_name: 'Haris Rauf', country: 'Pakistan', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Fast', base_price: 8 },
  { serial_number: 13, full_name: 'Naseem Shah', country: 'Pakistan', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Fast', base_price: 7 },
  { serial_number: 14, full_name: 'Mohammad Amir', country: 'Pakistan', role: 'Bowler', batting_style: 'Left-Hand Bat', bowling_style: 'Left-Arm Fast', base_price: 6 },
  { serial_number: 15, full_name: 'Wahab Riaz', country: 'Pakistan', role: 'Bowler', batting_style: 'Left-Hand Bat', bowling_style: 'Left-Arm Fast', base_price: 4 },
  { serial_number: 16, full_name: 'Usman Qadir', country: 'Pakistan', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Leg Break', base_price: 3 },
  { serial_number: 17, full_name: 'Abrar Ahmed', country: 'Pakistan', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Leg Break', base_price: 3 },
  { serial_number: 18, full_name: 'Mohammad Nawaz', country: 'Pakistan', role: 'All-Rounder', batting_style: 'Left-Hand Bat', bowling_style: 'Left-Arm Orthodox', base_price: 5 },
  { serial_number: 19, full_name: 'Shadab Khan', country: 'Pakistan', role: 'All-Rounder', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Leg Break', base_price: 7 },
  { serial_number: 20, full_name: 'Imad Wasim', country: 'Pakistan', role: 'All-Rounder', batting_style: 'Left-Hand Bat', bowling_style: 'Left-Arm Orthodox', base_price: 6 },
  // Overseas
  { serial_number: 21, full_name: 'David Warner', country: 'Australia', role: 'Batsman', batting_style: 'Left-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 8 },
  { serial_number: 22, full_name: 'Jos Buttler', country: 'England', role: 'Wicket-Keeper', batting_style: 'Right-Hand Bat', bowling_style: '-', base_price: 9 },
  { serial_number: 23, full_name: 'Rashid Khan', country: 'Afghanistan', role: 'All-Rounder', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Leg Break', base_price: 10 },
  { serial_number: 24, full_name: 'Liam Livingstone', country: 'England', role: 'All-Rounder', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Leg Break', base_price: 7 },
  { serial_number: 25, full_name: 'Sam Billings', country: 'England', role: 'Wicket-Keeper', batting_style: 'Right-Hand Bat', bowling_style: '-', base_price: 5 },
  { serial_number: 26, full_name: 'Rovman Powell', country: 'West Indies', role: 'Batsman', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Medium', base_price: 5 },
  { serial_number: 27, full_name: 'Andre Russell', country: 'West Indies', role: 'All-Rounder', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Fast-Medium', base_price: 9 },
  { serial_number: 28, full_name: 'Colin Munro', country: 'New Zealand', role: 'Batsman', batting_style: 'Left-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 4 },
  { serial_number: 29, full_name: 'Tom Kohler-Cadmore', country: 'England', role: 'Wicket-Keeper', batting_style: 'Right-Hand Bat', bowling_style: '-', base_price: 3 },
  { serial_number: 30, full_name: 'Ben Duckett', country: 'England', role: 'Batsman', batting_style: 'Left-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 4 },
  { serial_number: 31, full_name: 'Kieron Pollard', country: 'West Indies', role: 'All-Rounder', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Medium', base_price: 6 },
  { serial_number: 32, full_name: 'Rilee Rossouw', country: 'South Africa', role: 'Batsman', batting_style: 'Left-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 5 },
  { serial_number: 33, full_name: 'Tristan Stubbs', country: 'South Africa', role: 'Batsman', batting_style: 'Right-Hand Bat', bowling_style: '-', base_price: 4 },
  { serial_number: 34, full_name: 'Tabraiz Shamsi', country: 'South Africa', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Left-Arm Wrist Spin', base_price: 5 },
  { serial_number: 35, full_name: 'Mujeeb Ur Rahman', country: 'Afghanistan', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 6 },
  { serial_number: 36, full_name: 'Tim Southee', country: 'New Zealand', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Medium', base_price: 5 },
  { serial_number: 37, full_name: 'Mitchell McClenaghan', country: 'New Zealand', role: 'Bowler', batting_style: 'Right-Hand Bat', bowling_style: 'Left-Arm Fast', base_price: 3 },
  { serial_number: 38, full_name: 'Alex Hales', country: 'England', role: 'Batsman', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Medium', base_price: 6 },
  { serial_number: 39, full_name: 'Martin Guptill', country: 'New Zealand', role: 'Batsman', batting_style: 'Right-Hand Bat', bowling_style: 'Right-Arm Off Break', base_price: 4 },
  { serial_number: 40, full_name: 'Azam Khan', country: 'Pakistan', role: 'Wicket-Keeper', batting_style: 'Right-Hand Bat', bowling_style: '-', base_price: 5 },
];
