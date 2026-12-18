import type { WidgetId, WidgetSize } from '../types';

export const SUB_ROW = 56;
export const GAP = 12;
export const MIN_W = 2;
export const MIN_H = 2;
export const TILE_H = 104;
export const ROW_GAP = 12;
export const APP_SIZE = { w: 1, h: 2 };

export const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const colsFor = (w: number) => (w >= 600 ? 6 : 4);
export const widgetCellsFor = (w: number) => (w >= 840 ? 6 : w >= 600 ? 4 : 2);

export interface Item {
  key: string;
  kind: 'w' | 'a';
  id: string;
  w: number;
  h: number;
}

export interface Placed extends Item {
  col: number;
  row: number;
}

function findSpot(occ: boolean[][], cols: number, rows: number, w: number, h: number) {
  for (let r = 0; r <= rows - h; r++) {
    for (let c = 0; c <= cols - w; c++) {
      let free = true;
      for (let y = r; y < r + h && free; y++) {
        for (let x = c; x < c + w; x++) {
          if (occ[y][x]) {
            free = false;
            break;
          }
        }
      }
      if (free) return { col: c, row: r };
    }
  }
  return null;
}

export function packItems(items: Item[], cols: number, rows: number): Placed[][] {
  const pages: Placed[][] = [];
  let occ: boolean[][] = [];
  const newPage = () => {
    pages.push([]);
    occ = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  };
  newPage();
  for (const item of items) {
    const minW = item.kind === 'a' ? 1 : MIN_W;
    const minH = item.kind === 'a' ? 1 : MIN_H;
    const w = clampN(item.w, minW, cols);
    const h = clampN(item.h, Math.min(minH, rows), rows);
    let spot = findSpot(occ, cols, rows, w, h);
    if (!spot) {
      newPage();
      spot = findSpot(occ, cols, rows, w, h) ?? { col: 0, row: 0 };
    }
    for (let y = spot.row; y < spot.row + h; y++) for (let x = spot.col; x < spot.col + w; x++) occ[y][x] = true;
    pages[pages.length - 1].push({ ...item, w, h, col: spot.col, row: spot.row });
  }
  return pages;
}

export const widgetKey = (id: WidgetId) => `w:${id}`;
export const appKey = (id: string) => `a:${id}`;
export type { WidgetSize };
